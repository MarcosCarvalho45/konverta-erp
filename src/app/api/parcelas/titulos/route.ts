import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const querySchema = z.object({
  tipo: z.enum(["Despesa", "Receita", ""]).optional(),
  status: z.enum(["Pago", "Pendente", "Vencido", "Cancelado", ""]).optional(),
  dataInicio: z.string().optional(),
  dataFim: z.string().optional(),
  pagina: z.coerce.number().int().positive().default(1),
  itensPorPagina: z.coerce.number().int().positive().max(200).default(50),
});

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { tipo, status, dataInicio, dataFim, pagina, itensPorPagina } = parsed.data;

  // Busca do banco local (dados recebidos via webhook F360)
  const where: Record<string, unknown> = {};
  if (tipo) where.tipo = tipo;
  if (status) where.status = status;
  if (dataInicio || dataFim) {
    where.dataVencimento = {
      ...(dataInicio ? { gte: dataInicio } : {}),
      ...(dataFim ? { lte: dataFim } : {}),
    };
  }

  const [total, rows] = await Promise.all([
    db.titulo.count({ where }),
    db.titulo.findMany({
      where,
      orderBy: { dataVencimento: "desc" },
      skip: (pagina - 1) * itensPorPagina,
      take: itensPorPagina,
    }),
  ]);

  const items = rows.map((t) => ({
    id: t.id,
    tipo: t.tipo,
    descricao: t.descricao,
    fornecedor: t.nomePessoa ?? "—",
    planoContas: t.planoDeContas ?? "—",
    empresa: t.empresa ?? "—",
    dataVencimento: t.dataVencimento,
    valor: t.valor,
    status: t.status,
  }));

  return NextResponse.json({ items, total, fonte: "webhook_local" });
}
