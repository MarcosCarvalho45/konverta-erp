import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const bodySchema = z.object({
  tipo: z.string().min(1),
  dataInicio: z.string().min(1),
  dataFim: z.string().min(1),
});

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const escape = (v: string | number | null) => {
    const s = String(v ?? "");
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [headers, ...rows].map((r) => r.map(escape).join(",")).join("\r\n");
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { tipo, dataInicio, dataFim } = parsed.data;

  const titulos = await db.titulo.findMany({
    where: {
      dataVencimento: { gte: dataInicio, lte: dataFim },
      ...(tipo === "conciliacao_cartoes" ? { tipoTitulo: { contains: "cartao" } } : {}),
    },
    orderBy: { dataVencimento: "asc" },
  });

  let csv: string;

  if (tipo === "contabil") {
    csv = toCsv(
      ["Data Vencimento", "Tipo", "Descrição", "Pessoa", "Plano de Contas", "Empresa", "Valor", "Status"],
      titulos.map((t) => [
        t.dataVencimento,
        t.tipo,
        t.descricao,
        t.nomePessoa ?? "",
        t.planoDeContas ?? "",
        t.empresa ?? "",
        t.valor,
        t.status,
      ])
    );
  } else {
    // transferencias — todos os títulos do período
    csv = toCsv(
      ["Data Vencimento", "Tipo", "Descrição", "Pessoa", "Valor", "Status", "Data Pagamento"],
      titulos.map((t) => [
        t.dataVencimento,
        t.tipo,
        t.descricao,
        t.nomePessoa ?? "",
        t.valor,
        t.status,
        t.dataPagamento ?? "",
      ])
    );
  }

  const base64 = Buffer.from("\uFEFF" + csv, "utf-8").toString("base64");
  const arquivoUrl = `data:text/csv;charset=utf-8;base64,${base64}`;
  const nomeArquivo = `relatorio_${tipo}_${dataInicio}_${dataFim}.csv`;

  return NextResponse.json({
    relatorioId: crypto.randomUUID(),
    arquivoUrl,
    nomeArquivo,
    status: "pronto",
    total: titulos.length,
  });
}
