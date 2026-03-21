import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const createSchema = z.object({
  acao: z.string(),
  entidade: z.string().optional(),
  entidadeId: z.string().optional(),
  detalhes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const limite = Number(req.nextUrl.searchParams.get("limite") ?? "100");
  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(limite, 500),
  });
  return NextResponse.json({ logs, total: logs.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json() as unknown;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const log = await db.auditLog.create({
    data: {
      userId: session.sub,
      userEmail: session.email,
      acao: parsed.data.acao,
      entidade: parsed.data.entidade ?? null,
      entidadeId: parsed.data.entidadeId ?? null,
      detalhes: parsed.data.detalhes ?? null,
    },
  });
  return NextResponse.json({ ok: true, log });
}
