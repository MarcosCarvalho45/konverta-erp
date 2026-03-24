import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const addSchema = z.object({
  categoria: z.enum(["Vendedor", "Cliente"]),
  nome: z.string().min(1),
  doc: z.string().optional(),
  pontos: z.number().int(),
  motivo: z.string().optional(),
  mes: z.number().int().min(1).max(12),
  ano: z.number().int().min(2020),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const now = new Date();
  const mes = Number(req.nextUrl.searchParams.get("mes") ?? now.getMonth() + 1);
  const ano = Number(req.nextUrl.searchParams.get("ano") ?? now.getFullYear());
  const categoria = req.nextUrl.searchParams.get("categoria") ?? "";

  const pontos = await db.gamificacaoPonto.findMany({
    where: {
      mes,
      ano,
      ...(categoria ? { categoria } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  // Agrupa por nome para ranking
  const rankingMap = new Map<string, { nome: string; doc?: string | null; categoria: string; total: number; historico: typeof pontos }>();
  for (const p of pontos) {
    const key = `${p.categoria}:${p.nome}`;
    const existing = rankingMap.get(key);
    if (existing) {
      existing.total += p.pontos;
      existing.historico.push(p);
    } else {
      rankingMap.set(key, { nome: p.nome, doc: p.doc, categoria: p.categoria, total: p.pontos, historico: [p] });
    }
  }

  const ranking = Array.from(rankingMap.values()).sort((a, b) => b.total - a.total);
  return NextResponse.json({ ranking, pontos, mes, ano });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const ponto = await db.gamificacaoPonto.create({ data: parsed.data });
  return NextResponse.json({ ok: true, ponto }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.gamificacaoPonto.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
