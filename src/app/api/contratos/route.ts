import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  pessoaNome: z.string().min(1),
  pessoaDoc: z.string().optional(),
  descricao: z.string().min(1),
  valorMensal: z.number().min(0).optional(),
  dataInicio: z.string().min(1),
  dataFim: z.string().optional(),
  alertaDias: z.number().int().min(1).max(365).default(30),
  observacao: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  status: z.enum(["Ativo", "Encerrado", "Em renovação"]).optional(),
  dataFim: z.string().optional(),
  alertaDias: z.number().int().min(1).max(365).optional(),
  observacao: z.string().optional(),
});

async function nextNumero(): Promise<string> {
  const count = await db.contrato.count();
  return `CT-${String(count + 1).padStart(4, "0")}`;
}

export async function GET() {
  const hoje = new Date().toISOString().split("T")[0];

  const contratos = await db.contrato.findMany({
    orderBy: { createdAt: "desc" },
  });

  // Calcular dias restantes e alertas
  const items = contratos.map((c) => {
    let diasRestantes: number | null = null;
    let emAlerta = false;
    if (c.dataFim) {
      const diff = Math.ceil((new Date(c.dataFim).getTime() - new Date(hoje).getTime()) / (1000 * 60 * 60 * 24));
      diasRestantes = diff;
      emAlerta = diff >= 0 && diff <= c.alertaDias && c.status === "Ativo";
    }
    return { ...c, diasRestantes, emAlerta };
  });

  const emAlerta = items.filter((c) => c.emAlerta).length;
  return NextResponse.json({ items, total: items.length, emAlerta });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { pessoaNome, pessoaDoc, descricao, valorMensal, dataInicio, dataFim, alertaDias, observacao } = parsed.data;
  const numero = await nextNumero();
  const contrato = await db.contrato.create({
    data: {
      numero,
      pessoaNome,
      pessoaDoc: pessoaDoc ?? null,
      descricao,
      valorMensal: valorMensal ?? null,
      dataInicio,
      dataFim: dataFim ?? null,
      alertaDias,
      observacao: observacao ?? null,
      criadoPor: session?.name ?? session?.email ?? "Sistema",
    },
  });
  if (session) {
    await logAudit({
      userId: session.sub,
      userEmail: session.email,
      acao: "criar_contrato",
      entidade: "Contrato",
      entidadeId: contrato.id,
      detalhes: `${numero} — ${pessoaNome}`,
    });
  }
  return NextResponse.json({ ok: true, contrato }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, ...data } = parsed.data;
  const contrato = await db.contrato.update({ where: { id }, data });
  if (session && data.status) {
    await logAudit({
      userId: session.sub,
      userEmail: session.email,
      acao: "alterar_contrato",
      entidade: "Contrato",
      entidadeId: id,
      detalhes: `status: ${data.status}`,
    });
  }
  return NextResponse.json({ ok: true, contrato });
}
