import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const createSchema = z.object({
  personalId: z.string().min(1),
  personalNome: z.string().min(1),
  clienteNome: z.string().min(1),
  data: z.string().min(1),
  horario: z.string().min(1),
  duracao: z.number().int().positive().default(60),
  observacao: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  status: z.enum(["Agendado", "Realizado", "Cancelado"]).optional(),
  observacao: z.string().optional(),
  horario: z.string().optional(),
  data: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const personalId = req.nextUrl.searchParams.get("personalId") ?? "";
  const data = req.nextUrl.searchParams.get("data") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "";

  const agendamentos = await db.agendaPersonal.findMany({
    where: {
      ...(personalId ? { personalId } : {}),
      ...(data ? { data } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: [{ data: "asc" }, { horario: "asc" }],
  });

  return NextResponse.json({ items: agendamentos, total: agendamentos.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const agendamento = await db.agendaPersonal.create({ data: parsed.data });
  return NextResponse.json({ ok: true, agendamento }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const agendamento = await db.agendaPersonal.update({ where: { id }, data });
  return NextResponse.json({ ok: true, agendamento });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await db.agendaPersonal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
