import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const querySchema = z.object({
  ano: z.coerce.number().int().default(new Date().getFullYear()),
  mes: z.coerce.number().int().min(1).max(12).default(new Date().getMonth() + 1),
});

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { ano, mes } = parsed.data;
  const prefix = `${ano}-${String(mes).padStart(2, "0")}`;

  const titulos = await db.titulo.findMany({
    where: { dataVencimento: { startsWith: prefix } },
    select: { id: true, tipo: true, descricao: true, nomePessoa: true, valor: true, dataVencimento: true, status: true },
    orderBy: { dataVencimento: "asc" },
  });

  // Agrupar por dia
  const porDia: Record<string, typeof titulos> = {};
  for (const t of titulos) {
    const dia = t.dataVencimento; // YYYY-MM-DD
    if (!porDia[dia]) porDia[dia] = [];
    porDia[dia].push(t);
  }

  // Totais por dia
  const dias = Object.entries(porDia).map(([data, items]) => ({
    data,
    receitas: items.filter((t) => t.tipo === "Receita").reduce((s, t) => s + t.valor, 0),
    despesas: items.filter((t) => t.tipo === "Despesa").reduce((s, t) => s + t.valor, 0),
    vencidos: items.filter((t) => t.status === "Vencido" || t.status === "vencido").length,
    total: items.length,
    items,
  }));

  return NextResponse.json({ ano, mes, dias });
}
