import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

async function requireAdmin(req: NextRequest) {
  const session = await getSession(req);
  if (!session || session.role !== "admin") {
    return { session: null, error: NextResponse.json({ error: "Acesso negado" }, { status: 403 }) };
  }
  return { session, error: null };
}

// GET — lista usuários (sem password)
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  const users = await db.user.findMany({
    select: { id: true, email: true, name: true, role: true, ativo: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ users });
}

const createSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(6),
  role: z.enum(["admin", "user"]).default("user"),
});

// POST — cria usuário
export async function POST(req: NextRequest) {
  const { session: adminSession, error } = await requireAdmin(req);
  if (error) return error;

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { email, name, password, role } = parsed.data;

  const exists = await db.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "E-mail já cadastrado" }, { status: 409 });
  }

  const hash = await bcrypt.hash(password, 10);
  const user = await db.user.create({
    data: { email, name, password: hash, role },
    select: { id: true, email: true, name: true, role: true, ativo: true, createdAt: true },
  });

  await logAudit({
    userId: adminSession!.sub,
    userEmail: adminSession!.email,
    acao: "criar_usuario",
    entidade: "User",
    entidadeId: user.id,
    detalhes: `${email} (${role})`,
  });

  return NextResponse.json({ ok: true, user }, { status: 201 });
}

const patchSchema = z.object({
  id: z.string(),
  role: z.enum(["admin", "user"]).optional(),
  ativo: z.boolean().optional(),
});

// PATCH — altera role ou ativo
export async function PATCH(req: NextRequest) {
  const { session, error } = await requireAdmin(req);
  if (error) return error;

  const body = await req.json() as unknown;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { id, role, ativo } = parsed.data;

  // Não permite desativar ou rebaixar o próprio usuário
  if (id === session!.sub && (ativo === false || role === "user")) {
    return NextResponse.json({ error: "Você não pode se desativar ou rebaixar" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id },
    data: { ...(role !== undefined ? { role } : {}), ...(ativo !== undefined ? { ativo } : {}) },
    select: { id: true, email: true, name: true, role: true, ativo: true, createdAt: true },
  });

  const detalhes = [
    role !== undefined ? `role: ${role}` : null,
    ativo !== undefined ? `ativo: ${ativo}` : null,
  ].filter(Boolean).join(", ");

  await logAudit({
    userId: session!.sub,
    userEmail: session!.email,
    acao: "alterar_usuario",
    entidade: "User",
    entidadeId: id,
    detalhes,
  });

  return NextResponse.json({ ok: true, user: updated });
}
