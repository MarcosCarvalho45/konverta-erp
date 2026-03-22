import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const patchSchema = z.object({
  id: z.string(),
  observacao: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const tipo = req.nextUrl.searchParams.get("tipo") ?? "";
  const definicao = req.nextUrl.searchParams.get("definicao") ?? "";
  const busca = req.nextUrl.searchParams.get("busca") ?? "";

  const pessoas = await db.pessoa.findMany({
    where: {
      ...(tipo ? { tipo: { contains: tipo } } : {}),
      ...(definicao ? { definicao: { contains: definicao } } : {}),
      ...(busca ? {
        OR: [
          { nome: { contains: busca } },
          { cpfCnpj: { contains: busca } },
          { email: { contains: busca } },
        ],
      } : {}),
    },
    orderBy: { nome: "asc" },
  });

  // Contagem de anotações por pessoa
  const ids = pessoas.map((p) => p.id);
  const counts = await db.pessoaAnotacao.groupBy({
    by: ["pessoaId"],
    where: { pessoaId: { in: ids } },
    _count: { id: true },
  });
  const countMap = Object.fromEntries(counts.map((c) => [c.pessoaId, c._count.id]));

  const items = pessoas.map((p) => ({ ...p, totalAnotacoes: countMap[p.id] ?? 0 }));

  return NextResponse.json({ items, total: items.length });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, observacao } = parsed.data;
  const pessoa = await db.pessoa.update({
    where: { id },
    data: { observacao },
  });
  return NextResponse.json({ ok: true, pessoa });
}
