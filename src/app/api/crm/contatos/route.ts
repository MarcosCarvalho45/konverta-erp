import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const schema = z.object({
  empresaId: z.string().optional(),
  empresaNome: z.string().optional(),
  nome: z.string().min(1),
  cargo: z.string().optional(),
  email: z.string().optional(),
  telefone: z.string().optional(),
  cpf: z.string().optional(),
  observacao: z.string().optional(),
});

const patchSchema = schema.partial().extend({ id: z.string() });

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const busca = req.nextUrl.searchParams.get("busca") ?? "";
  const empresaId = req.nextUrl.searchParams.get("empresaId") ?? "";

  const contatos = await db.contatoCrm.findMany({
    where: {
      ...(empresaId ? { empresaId } : {}),
      ...(busca ? {
        OR: [
          { nome: { contains: busca } },
          { email: { contains: busca } },
          { empresaNome: { contains: busca } },
        ],
      } : {}),
    },
    orderBy: { nome: "asc" },
  });

  return NextResponse.json({ items: contatos, total: contatos.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const contato = await db.contatoCrm.create({ data: parsed.data });
  return NextResponse.json({ ok: true, contato }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const contato = await db.contatoCrm.update({ where: { id }, data });
  return NextResponse.json({ ok: true, contato });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.contatoCrm.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
