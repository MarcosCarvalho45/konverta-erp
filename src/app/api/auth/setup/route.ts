import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  // Só permite criar se não existir nenhum usuário
  const count = await db.user.count();
  if (count > 0) {
    return NextResponse.json(
      { error: "Já existem usuários cadastrados. Use a página de administração." },
      { status: 409 }
    );
  }

  const body = await req.json() as unknown;
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { email, name, password } = parsed.data;
  const hash = await bcrypt.hash(password, 10);

  const user = await db.user.create({
    data: { email, name, password: hash, role: "admin" },
  });

  return NextResponse.json({
    ok: true,
    message: `Admin criado: ${user.email}. Acesse /login para entrar.`,
  });
}
