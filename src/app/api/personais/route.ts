import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const schema = z.object({
  nome: z.string().min(1),
  cpf: z.string().optional(),
  especialidade: z.string().optional(),
  telefone: z.string().optional(),
  email: z.string().optional(),
  ativo: z.boolean().optional(),
  observacao: z.string().optional(),
});

const patchSchema = schema.partial().extend({ id: z.string() });

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const busca = req.nextUrl.searchParams.get("busca") ?? "";
  const apenasAtivos = req.nextUrl.searchParams.get("ativos") === "true";

  const personais = await db.personal.findMany({
    where: {
      ...(apenasAtivos ? { ativo: true } : {}),
      ...(busca ? { OR: [{ nome: { contains: busca } }, { especialidade: { contains: busca } }] } : {}),
    },
    orderBy: { nome: "asc" },
  });

  return NextResponse.json({ items: personais, total: personais.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const personal = await db.personal.create({ data: parsed.data });
  return NextResponse.json({ ok: true, personal }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const personal = await db.personal.update({ where: { id }, data });
  return NextResponse.json({ ok: true, personal });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.personal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
