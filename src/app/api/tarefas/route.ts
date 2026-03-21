import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  titulo: z.string().min(1),
  descricao: z.string().optional(),
  prioridade: z.enum(["Baixa", "Normal", "Alta", "Urgente"]).default("Normal"),
  responsavelId: z.string().optional(),
  prazo: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  titulo: z.string().optional(),
  descricao: z.string().optional(),
  status: z.enum(["Pendente", "Em andamento", "Concluída", "Cancelada"]).optional(),
  prioridade: z.enum(["Baixa", "Normal", "Alta", "Urgente"]).optional(),
  responsavelId: z.string().optional(),
  prazo: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status") ?? "";
  const prioridade = req.nextUrl.searchParams.get("prioridade") ?? "";
  const minhas = req.nextUrl.searchParams.get("minhas") === "1";
  const session = await getSession(req);

  const tarefas = await db.tarefa.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(prioridade ? { prioridade } : {}),
      ...(minhas && session ? { responsavelId: session.sub } : {}),
    },
    orderBy: [{ status: "asc" }, { prazo: "asc" }, { createdAt: "desc" }],
  });

  // Enriquecer com nome do responsável
  const userIds = [...new Set(tarefas.map((t) => t.responsavelId).filter(Boolean))] as string[];
  const users = userIds.length > 0
    ? await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
    : [];
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const items = tarefas.map((t) => ({
    ...t,
    responsavelNome: t.responsavelId ? (userMap[t.responsavelId] ?? "—") : null,
  }));

  return NextResponse.json({ items, total: items.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const tarefa = await db.tarefa.create({
    data: {
      ...parsed.data,
      descricao: parsed.data.descricao ?? null,
      responsavelId: parsed.data.responsavelId ?? null,
      prazo: parsed.data.prazo ?? null,
      criadoPorId: session.sub,
    },
  });
  await logAudit({
    userId: session.sub,
    userEmail: session.email,
    acao: "criar_tarefa",
    entidade: "Tarefa",
    entidadeId: tarefa.id,
    detalhes: tarefa.titulo,
  });
  return NextResponse.json({ ok: true, tarefa }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, ...data } = parsed.data;
  const tarefa = await db.tarefa.update({ where: { id }, data });
  if (session && data.status) {
    await logAudit({
      userId: session.sub,
      userEmail: session.email,
      acao: "alterar_tarefa",
      entidade: "Tarefa",
      entidadeId: id,
      detalhes: `status: ${data.status}`,
    });
  }
  return NextResponse.json({ ok: true, tarefa });
}
