import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const patchSchema = z.object({
  id: z.string(),
  observacao: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const tipo = req.nextUrl.searchParams.get("tipo") ?? "";
  const busca = req.nextUrl.searchParams.get("busca") ?? "";

  const pessoas = await db.pessoa.findMany({
    where: {
      ...(tipo ? { tipo: { contains: tipo } } : {}),
      ...(busca ? { nome: { contains: busca } } : {}),
    },
    orderBy: { nome: "asc" },
  });

  return NextResponse.json({ items: pessoas, total: pessoas.length });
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
