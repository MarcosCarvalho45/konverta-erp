import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const querySchema = z.object({
  horizonte: z.coerce.number().int().min(7).max(365).default(30),
  agrupamento: z.enum(["semanal", "mensal"]).default("semanal"),
});

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function isoDate(d: Date) {
  return d.toISOString().split("T")[0];
}

function weekLabel(start: Date, end: Date) {
  const fmt = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  return `${fmt(start)} – ${fmt(end)}`;
}

function monthLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "short", year: "numeric" });
}

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { horizonte, agrupamento } = parsed.data;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dataInicio = isoDate(today);
  const dataFim = isoDate(addDays(today, horizonte));

  // Buscar todos os títulos pendentes/vencidos no horizonte
  const titulos = await db.titulo.findMany({
    where: {
      dataVencimento: { gte: dataInicio, lte: dataFim },
      status: { in: ["Pendente", "pendente", "Vencido", "vencido", "Em atraso"] },
    },
    select: { tipo: true, valor: true, dataVencimento: true, status: true, descricao: true },
  });

  // Saldo atual (pagos no mês corrente)
  const mesAtual = isoDate(today).substring(0, 7);
  const [recPagas, despPagas] = await Promise.all([
    db.titulo.aggregate({
      _sum: { valor: true },
      where: { tipo: "Receita", status: { in: ["Pago", "pago"] }, dataVencimento: { startsWith: mesAtual } },
    }),
    db.titulo.aggregate({
      _sum: { valor: true },
      where: { tipo: "Despesa", status: { in: ["Pago", "pago"] }, dataVencimento: { startsWith: mesAtual } },
    }),
  ]);
  const saldoAtual = (recPagas._sum.valor ?? 0) - (despPagas._sum.valor ?? 0);

  // Gerar períodos
  type Periodo = { label: string; inicio: string; fim: string; receitas: number; despesas: number; saldo: number; saldoAcumulado: number };
  const periodos: Periodo[] = [];

  if (agrupamento === "semanal") {
    let cursor = new Date(today);
    while (isoDate(cursor) <= dataFim) {
      const inicio = new Date(cursor);
      const fim = addDays(cursor, 6);
      const fimStr = isoDate(fim) > dataFim ? dataFim : isoDate(fim);
      periodos.push({
        label: weekLabel(inicio, new Date(fimStr)),
        inicio: isoDate(inicio),
        fim: fimStr,
        receitas: 0,
        despesas: 0,
        saldo: 0,
        saldoAcumulado: 0,
      });
      cursor = addDays(cursor, 7);
    }
  } else {
    // mensal
    const meses = new Set(titulos.map((t) => t.dataVencimento.substring(0, 7)));
    // garantir todos os meses do horizonte
    let cursor = new Date(today.getFullYear(), today.getMonth(), 1);
    while (isoDate(cursor) <= dataFim) {
      const y = cursor.getFullYear();
      const m = cursor.getMonth() + 1;
      const key = `${y}-${String(m).padStart(2, "0")}`;
      meses.add(key);
      cursor = new Date(y, m, 1);
    }
    for (const ym of [...meses].sort()) {
      const [y, mo] = ym.split("-").map(Number);
      const inicio = `${ym}-01`;
      const lastDay = new Date(y, mo, 0).getDate();
      const fim = `${ym}-${String(lastDay).padStart(2, "0")}`;
      periodos.push({
        label: monthLabel(y, mo),
        inicio,
        fim,
        receitas: 0,
        despesas: 0,
        saldo: 0,
        saldoAcumulado: 0,
      });
    }
  }

  // Distribuir títulos nos períodos
  for (const t of titulos) {
    const p = periodos.find((p) => t.dataVencimento >= p.inicio && t.dataVencimento <= p.fim);
    if (!p) continue;
    if (t.tipo === "Receita") p.receitas += t.valor;
    else p.despesas += t.valor;
  }

  // Calcular saldo e saldo acumulado
  let acumulado = saldoAtual;
  for (const p of periodos) {
    p.saldo = p.receitas - p.despesas;
    acumulado += p.saldo;
    p.saldoAcumulado = acumulado;
  }

  const totalReceitas = periodos.reduce((s, p) => s + p.receitas, 0);
  const totalDespesas = periodos.reduce((s, p) => s + p.despesas, 0);

  return NextResponse.json({
    periodos,
    totais: {
      receitas: totalReceitas,
      despesas: totalDespesas,
      saldoProjetado: totalReceitas - totalDespesas,
    },
    saldoAtual,
  });
}
