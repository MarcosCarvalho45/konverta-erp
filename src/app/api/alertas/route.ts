import { NextResponse } from "next/server";
import { db } from "@/lib/db";

function isoToday() {
  return new Date().toISOString().split("T")[0];
}

function isoFuture(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export async function GET() {
  const hoje = isoToday();
  const em7dias = isoFuture(7);

  const [vencidos, vencendoHoje, vencendoBreve] = await Promise.all([
    db.titulo.findMany({
      where: {
        status: { in: ["Vencido", "vencido", "Em atraso"] },
        dataPagamento: null,
      },
      orderBy: { dataVencimento: "asc" },
      take: 100,
    }),
    db.titulo.findMany({
      where: {
        dataVencimento: hoje,
        status: { in: ["Pendente", "pendente"] },
      },
      orderBy: { valor: "desc" },
    }),
    db.titulo.findMany({
      where: {
        dataVencimento: { gt: hoje, lte: em7dias },
        status: { in: ["Pendente", "pendente"] },
      },
      orderBy: { dataVencimento: "asc" },
    }),
  ]);

  const mapTitulo = (t: typeof vencidos[0]) => ({
    id: t.id,
    tipo: t.tipo,
    descricao: t.descricao,
    fornecedor: t.nomePessoa ?? "—",
    empresa: t.empresa ?? "—",
    valor: t.valor,
    dataVencimento: t.dataVencimento,
    status: t.status,
  });

  return NextResponse.json({
    vencidos: vencidos.map(mapTitulo),
    vencendoHoje: vencendoHoje.map(mapTitulo),
    vencendoBreve: vencendoBreve.map(mapTitulo),
    total: vencidos.length + vencendoHoje.length + vencendoBreve.length,
  });
}
