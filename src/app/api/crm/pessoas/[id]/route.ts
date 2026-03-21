import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const anotacaoSchema = z.object({
  texto: z.string().min(1).max(1000),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const anotacoes = await db.pessoaAnotacao.findMany({
    where: { pessoaId: id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ anotacoes });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = anotacaoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const anotacao = await db.pessoaAnotacao.create({
    data: {
      pessoaId: id,
      texto: parsed.data.texto,
      autor: session?.name ?? session?.email ?? "Sistema",
    },
  });
  return NextResponse.json({ ok: true, anotacao });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(req.url);
  const anotacaoId = url.searchParams.get("anotacaoId");
  if (!anotacaoId) {
    return NextResponse.json({ error: "anotacaoId obrigatório" }, { status: 400 });
  }
  await db.pessoaAnotacao.deleteMany({ where: { id: anotacaoId, pessoaId: id } });
  return NextResponse.json({ ok: true });
}
