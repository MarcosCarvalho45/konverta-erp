import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const upsertSchema = z.object({
  tipo: z.enum(["Receita", "Despesa"]),
  valor: z.number().positive(),
  mes: z.number().int().min(1).max(12),
  ano: z.number().int().min(2020).max(2100),
  descricao: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const ano = Number(req.nextUrl.searchParams.get("ano") ?? new Date().getFullYear());
  const mes = Number(req.nextUrl.searchParams.get("mes") ?? new Date().getMonth() + 1);

  const metas = await db.meta.findMany({ where: { ano, mes } });

  // Totais reais do mês
  const prefix = `${ano}-${String(mes).padStart(2, "0")}`;
  const [rec, desp] = await Promise.all([
    db.titulo.aggregate({ _sum: { valor: true }, where: { tipo: "Receita", dataVencimento: { startsWith: prefix } } }),
    db.titulo.aggregate({ _sum: { valor: true }, where: { tipo: "Despesa", dataVencimento: { startsWith: prefix } } }),
  ]);

  const metaReceita = metas.find((m) => m.tipo === "Receita");
  const metaDespesa = metas.find((m) => m.tipo === "Despesa");
  const realReceita = rec._sum.valor ?? 0;
  const realDespesa = desp._sum.valor ?? 0;

  return NextResponse.json({
    metas,
    realReceita,
    realDespesa,
    progressoReceita: metaReceita ? Math.min(100, Math.round((realReceita / metaReceita.valor) * 100)) : null,
    progressoDespesa: metaDespesa ? Math.min(100, Math.round((realDespesa / metaDespesa.valor) * 100)) : null,
    metaReceita: metaReceita?.valor ?? null,
    metaDespesa: metaDespesa?.valor ?? null,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json() as unknown;
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { tipo, valor, mes, ano, descricao } = parsed.data;
  const meta = await db.meta.upsert({
    where: { tipo_mes_ano: { tipo, mes, ano } },
    create: { tipo, valor, mes, ano, descricao: descricao ?? null },
    update: { valor, descricao: descricao ?? null },
  });
  return NextResponse.json({ ok: true, meta });
}
