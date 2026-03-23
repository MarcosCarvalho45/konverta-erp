import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const ESTAGIOS = ["Lead", "Qualificado", "Proposta", "Negociação", "Ganho", "Perdido"] as const;

const createSchema = z.object({
  empresaId: z.string().min(1),
  empresaNome: z.string().min(1),
  contatoId: z.string().min(1),
  contatoNome: z.string().min(1),
  titulo: z.string().min(1),
  produto: z.string().optional(),
  valor: z.number().optional(),
  responsavel: z.string().min(1),
  status: z.enum(ESTAGIOS).default("Lead"),
  dataFechamentoPrevista: z.string().optional(),
  observacao: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  status: z.enum(ESTAGIOS).optional(),
  titulo: z.string().optional(),
  produto: z.string().optional(),
  valor: z.number().optional(),
  responsavel: z.string().optional(),
  dataFechamentoPrevista: z.string().optional(),
  observacao: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const status = req.nextUrl.searchParams.get("status") ?? "";
  const responsavel = req.nextUrl.searchParams.get("responsavel") ?? "";
  const empresaId = req.nextUrl.searchParams.get("empresaId") ?? "";

  const negocios = await db.negocio.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(responsavel ? { responsavel: { contains: responsavel } } : {}),
      ...(empresaId ? { empresaId } : {}),
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ items: negocios, total: negocios.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const negocio = await db.negocio.create({ data: parsed.data });
  return NextResponse.json({ ok: true, negocio }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const negocio = await db.negocio.update({ where: { id }, data });

  return NextResponse.json({ ok: true, negocio });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.negocio.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
