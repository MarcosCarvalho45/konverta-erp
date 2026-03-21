import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { listarPessoas, listarCentrosDeCusto, listarContasBancarias } from "@/lib/f360";

export async function GET() {
  try {
    // Buscar dados do F360 usando o token cacheado (55 min) de f360.ts
    const [pessoasResult, centros, contas] = await Promise.allSettled([
      listarPessoas(1, 50),
      listarCentrosDeCusto(),
      listarContasBancarias(),
    ]);

    const pessoas = pessoasResult.status === "fulfilled" ? pessoasResult.value.Pessoas : [];
    const centrosDeCusto = centros.status === "fulfilled" ? centros.value : [];
    const contasBancarias = contas.status === "fulfilled" ? contas.value : [];

    // Métricas do banco local (títulos recebidos via webhook)
    let totalReceitas = 0;
    let totalDespesas = 0;
    let parcelasVencidas: object[] = [];
    let totalTitulos = 0;
    let ultimoWebhook: string | null = null;
    let aviso: string | null = null;

    try {
      const mesAtual = new Date().toISOString().substring(0, 7);
      const [rec, desp, venc, total, ultimoTitulo] = await Promise.all([
        db.titulo.aggregate({
          _sum: { valor: true },
          where: { tipo: "Receita", dataVencimento: { startsWith: mesAtual } },
        }),
        db.titulo.aggregate({
          _sum: { valor: true },
          where: { tipo: "Despesa", dataVencimento: { startsWith: mesAtual } },
        }),
        db.titulo.findMany({
          where: { status: { in: ["Vencido", "vencido", "Em atraso"] }, dataPagamento: null },
          orderBy: { dataVencimento: "asc" },
          take: 20,
        }),
        db.titulo.count(),
        db.titulo.findFirst({ orderBy: { webhookAt: "desc" }, select: { webhookAt: true } }),
      ]);

      totalReceitas = rec._sum.valor ?? 0;
      totalDespesas = desp._sum.valor ?? 0;
      totalTitulos = total;
      ultimoWebhook = ultimoTitulo?.webhookAt?.toISOString() ?? null;

      parcelasVencidas = venc.map((t) => ({
        id: t.id,
        tipo: t.tipo,
        descricao: t.descricao,
        fornecedor: t.nomePessoa ?? "—",
        dataVencimento: t.dataVencimento,
        valor: t.valor,
        status: t.status,
      }));

      if (total === 0) {
        aviso = "Nenhum título recebido via webhook ainda. Configure o webhook F360 para enviar dados financeiros a este sistema.";
      }
    } catch (dbErr) {
      console.error("[dashboard] DB error:", dbErr);
      aviso = "Dados financeiros indisponíveis — erro no banco local.";
    }

    return NextResponse.json({
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
      qtdVencidas: parcelasVencidas.length,
      parcelasVencidas,
      pessoas,
      centrosDeCusto,
      contasBancarias,
      totalTitulos,
      ultimoWebhook,
      aviso,
    });
  } catch (err) {
    console.error("[dashboard]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
