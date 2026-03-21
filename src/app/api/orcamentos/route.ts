import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const itemSchema = z.object({
  descricao: z.string().min(1),
  quantidade: z.number().positive(),
  valorUnitario: z.number().min(0),
});

const createSchema = z.object({
  clienteNome: z.string().min(1),
  clienteDoc: z.string().optional(),
  descricao: z.string().min(1),
  itens: z.array(itemSchema).min(1),
  validoAte: z.string().optional(),
  observacao: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  status: z.enum(["Rascunho", "Enviado", "Aprovado", "Recusado"]).optional(),
  clienteNome: z.string().optional(),
  descricao: z.string().optional(),
  observacao: z.string().optional(),
});

async function nextNumero(): Promise<string> {
  const count = await db.orcamento.count();
  return `ORC-${String(count + 1).padStart(4, "0")}`;
}

export async function GET(req: NextRequest) {
  try {
    const status = req.nextUrl.searchParams.get("status") ?? "";
    const orcamentos = await db.orcamento.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items: orcamentos, total: orcamentos.length });
  } catch (err) {
    console.error("[GET /api/orcamentos]", err);
    return NextResponse.json({ error: "Erro ao buscar orçamentos", items: [], total: 0 }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { clienteNome, clienteDoc, descricao, itens, validoAte, observacao } = parsed.data;
  const valorTotal = itens.reduce((s, i) => s + i.quantidade * i.valorUnitario, 0);
  const numero = await nextNumero();
  const orcamento = await db.orcamento.create({
    data: {
      numero,
      clienteNome,
      clienteDoc: clienteDoc ?? null,
      descricao,
      itens: JSON.stringify(itens),
      valorTotal,
      validoAte: validoAte ?? null,
      observacao: observacao ?? null,
      criadoPor: session?.name ?? session?.email ?? "Sistema",
    },
  });
  if (session) {
    await logAudit({
      userId: session.sub,
      userEmail: session.email,
      acao: "criar_orcamento",
      entidade: "Orcamento",
      entidadeId: orcamento.id,
      detalhes: `${numero} — ${clienteNome}`,
    });
  }
  return NextResponse.json({ ok: true, orcamento }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, ...data } = parsed.data;
  const orcamento = await db.orcamento.update({ where: { id }, data });
  if (session && data.status) {
    await logAudit({
      userId: session.sub,
      userEmail: session.email,
      acao: "alterar_orcamento",
      entidade: "Orcamento",
      entidadeId: id,
      detalhes: `status: ${data.status}`,
    });
  }
  return NextResponse.json({ ok: true, orcamento });
}
