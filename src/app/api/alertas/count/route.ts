import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const hoje = new Date().toISOString().split("T")[0];
  const em7dias = new Date();
  em7dias.setDate(em7dias.getDate() + 7);
  const em7diasStr = em7dias.toISOString().split("T")[0];

  const [vencidos, vencendoHoje, vencendoBreve] = await Promise.all([
    db.titulo.count({
      where: { status: { in: ["Vencido", "vencido", "Em atraso"] }, dataPagamento: null },
    }),
    db.titulo.count({
      where: { dataVencimento: hoje, status: { in: ["Pendente", "pendente"] } },
    }),
    db.titulo.count({
      where: { dataVencimento: { gt: hoje, lte: em7diasStr }, status: { in: ["Pendente", "pendente"] } },
    }),
  ]);

  return NextResponse.json({ total: vencidos + vencendoHoje + vencendoBreve, vencidos });
}
