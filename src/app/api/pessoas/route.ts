import { NextRequest, NextResponse } from "next/server";

const BASE_URL = process.env.F360_BASE_URL ?? "https://financas.f360.com.br";

async function getJwt(): Promise<string> {
  const apiToken = process.env.F360_API_TOKEN;
  if (!apiToken) throw new Error("F360_API_TOKEN não configurado");

  const res = await fetch(`${BASE_URL}/PublicLoginAPI/DoLogin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: apiToken }),
  });

  if (!res.ok) throw new Error(`Login F360 falhou: ${res.status}`);
  const data = await res.json() as { Token: string };
  return data.Token;
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const pagina = params.get("pagina") ?? "1";
  const itensPorPagina = params.get("itensPorPagina") ?? "50";

  try {
    const jwt = await getJwt();
    const query = new URLSearchParams({ pagina, itensPorPagina });
    const r = await fetch(`${BASE_URL}/PessoasPublicAPI/ListarPessoas?${query}`, {
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
    });

    if (!r.ok) {
      return NextResponse.json({ error: `F360 ${r.status}` }, { status: r.status });
    }

    const data = await r.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erro ao buscar pessoas" }, { status: 500 });
  }
}
