import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const schema = z.object({
  nome: z.string().min(1),
  cnpj: z.string().optional(),
  segmento: z.string().optional(),
  site: z.string().optional(),
  telefone: z.string().optional(),
  email: z.string().optional(),
  endereco: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
  observacao: z.string().optional(),
});

const patchSchema = schema.partial().extend({ id: z.string() });

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const busca = req.nextUrl.searchParams.get("busca") ?? "";
  const segmento = req.nextUrl.searchParams.get("segmento") ?? "";

  const empresas = await db.empresaCrm.findMany({
    where: {
      ...(busca ? { OR: [{ nome: { contains: busca } }, { cnpj: { contains: busca } }] } : {}),
      ...(segmento ? { segmento: { contains: segmento } } : {}),
    },
    orderBy: { nome: "asc" },
  });

  // Contagem de contatos e negócios por empresa
  const ids = empresas.map((e) => e.id);
  const [contatos, negocios] = await Promise.all([
    db.contatoCrm.groupBy({ by: ["empresaId"], where: { empresaId: { in: ids } }, _count: { id: true } }),
    db.negocio.groupBy({ by: ["empresaId"], where: { empresaId: { in: ids } }, _count: { id: true } }),
  ]);
  const contatosMap = Object.fromEntries(contatos.map((c) => [c.empresaId, c._count.id]));
  const negociosMap = Object.fromEntries(negocios.map((n) => [n.empresaId, n._count.id]));

  const items = empresas.map((e) => ({
    ...e,
    totalContatos: contatosMap[e.id] ?? 0,
    totalNegocios: negociosMap[e.id] ?? 0,
  }));

  return NextResponse.json({ items, total: items.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const empresa = await db.empresaCrm.create({ data: parsed.data });
  return NextResponse.json({ ok: true, empresa }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const empresa = await db.empresaCrm.update({ where: { id }, data });
  return NextResponse.json({ ok: true, empresa });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.empresaCrm.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
