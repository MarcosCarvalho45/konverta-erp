import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const createSchema = z.object({
  clienteNome: z.string().min(1),
  clienteDoc: z.string().optional(),
  tipo: z.enum(["Visita", "Avaliação", "Consulta", "Treino", "Retorno", "Outro"]).default("Visita"),
  atendente: z.string().optional(),
  observacao: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const data = req.nextUrl.searchParams.get("data") ?? "";
  const busca = req.nextUrl.searchParams.get("busca") ?? "";

  const entradas = await db.entradaCliente.findMany({
    where: {
      ...(data ? { createdAt: { gte: new Date(`${data}T00:00:00`), lte: new Date(`${data}T23:59:59`) } } : {}),
      ...(busca ? { OR: [{ clienteNome: { contains: busca } }, { clienteDoc: { contains: busca } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const hoje = new Date().toISOString().split("T")[0];
  const totalHoje = await db.entradaCliente.count({
    where: { createdAt: { gte: new Date(`${hoje}T00:00:00`), lte: new Date(`${hoje}T23:59:59`) } },
  });

  return NextResponse.json({ items: entradas, total: entradas.length, totalHoje });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const entrada = await db.entradaCliente.create({ data: parsed.data });
  return NextResponse.json({ ok: true, entrada }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.entradaCliente.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
