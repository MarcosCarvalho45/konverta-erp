import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import fs from "fs";
import path from "path";

export async function GET() {
  const apiToken = process.env.F360_API_TOKEN;
  const tokenSalvo = Boolean(apiToken);

  // Verifica se o JWT ainda está válido no banco
  let jwtValido = false;
  try {
    const cached = await db.f360Token.findUnique({ where: { id: "singleton" } });
    jwtValido = Boolean(cached && cached.expiresAt > new Date());
  } catch {
    // banco indisponível — ignora
  }

  // Retorna versão mascarada do token (não expõe o valor real)
  const tokenMascarado = apiToken
    ? apiToken.substring(0, 8) + "-****-****-****-" + apiToken.slice(-4)
    : null;

  return NextResponse.json({ tokenSalvo, tokenMascarado, jwtValido });
}

const BASE_URL = process.env.F360_BASE_URL ?? "https://financas.f360.com.br";

export async function POST(req: NextRequest) {
  try {
    const { f360Token } = await req.json() as { f360Token: string };

    if (!f360Token?.trim()) {
      return NextResponse.json({ error: "Token não informado" }, { status: 400 });
    }

    const token = f360Token.trim();

    // 1. Testa o token fazendo login no F360
    const loginRes = await fetch(`${BASE_URL}/PublicLoginAPI/DoLogin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    if (!loginRes.ok) {
      return NextResponse.json(
        { error: `Token inválido — F360 retornou ${loginRes.status}` },
        { status: 400 }
      );
    }

    const { Token: jwt } = await loginRes.json() as { Token: string };

    // 2. Salva o JWT no banco (cache de sessão F360)
    await db.f360Token.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        jwt,
        expiresAt: new Date(Date.now() + 55 * 60 * 1000),
      },
      update: {
        jwt,
        expiresAt: new Date(Date.now() + 55 * 60 * 1000),
      },
    });

    // 3. Persiste o API token no .env.local para sobreviver a reinicializações
    const envPath = path.join(process.cwd(), ".env.local");
    let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";

    if (envContent.includes("F360_API_TOKEN=")) {
      envContent = envContent.replace(/^F360_API_TOKEN=.*/m, `F360_API_TOKEN=${token}`);
    } else {
      envContent += `\nF360_API_TOKEN=${token}\n`;
    }

    fs.writeFileSync(envPath, envContent);

    return NextResponse.json({
      ok: true,
      message: "Token validado e salvo com sucesso. JWT armazenado no banco.",
    });
  } catch (err) {
    console.error("[config/token]", err);
    return NextResponse.json({ error: "Erro interno ao salvar token" }, { status: 500 });
  }
}
