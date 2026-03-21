import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type TituloPayload = {
  Id?: string; id?: string;
  Tipo?: string; tipo?: string;
  TipoTitulo?: string; tipoTitulo?: string;
  Descricao?: string; descricao?: string;
  NomePessoa?: string; nomePessoa?: string;
  Empresa?: string; empresa?: string;
  PlanoDeContas?: string; planoDeContas?: string;
  CentroDeCusto?: string; centroDeCusto?: string;
  Valor?: number; valor?: number;
  DataVencimento?: string; dataVencimento?: string;
  DataEmissao?: string; dataEmissao?: string;
  DataPagamento?: string | null; dataPagamento?: string | null;
  NumeroDocumento?: string; numeroDocumento?: string;
  Observacao?: string; observacao?: string;
  Status?: string; status?: string;
};

function normalizeStatus(raw: string | undefined | null): string {
  if (!raw) return "Pendente";
  const s = raw.trim().toLowerCase();
  if (s === "pago" || s === "paga") return "Pago";
  if (s === "pendente") return "Pendente";
  if (s === "vencido" || s === "vencida" || s === "em atraso") return "Vencido";
  if (s === "cancelado" || s === "cancelada") return "Cancelado";
  // Preservar valor original capitalizado para variações desconhecidas
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function normalize(raw: TituloPayload) {
  return {
    id: String(raw.Id ?? raw.id ?? ""),
    tipo: raw.Tipo ?? raw.tipo ?? "Despesa",
    tipoTitulo: raw.TipoTitulo ?? raw.tipoTitulo ?? null,
    descricao: raw.Descricao ?? raw.descricao ?? "(sem descrição)",
    nomePessoa: raw.NomePessoa ?? raw.nomePessoa ?? null,
    empresa: raw.Empresa ?? raw.empresa ?? null,
    planoDeContas: raw.PlanoDeContas ?? raw.planoDeContas ?? null,
    centroDeCusto: raw.CentroDeCusto ?? raw.centroDeCusto ?? null,
    valor: Number(raw.Valor ?? raw.valor ?? 0),
    dataVencimento: String(raw.DataVencimento ?? raw.dataVencimento ?? ""),
    dataEmissao: raw.DataEmissao ?? raw.dataEmissao ?? null,
    dataPagamento: raw.DataPagamento ?? raw.dataPagamento ?? null,
    numeroDocumento: raw.NumeroDocumento ?? raw.numeroDocumento ?? null,
    observacao: raw.Observacao ?? raw.observacao ?? null,
    status: normalizeStatus(raw.Status ?? raw.status),
  };
}

export async function POST(req: NextRequest) {
  // Validação de secret — se WEBHOOK_F360_SECRET estiver configurado, exige o valor
  // F360 pode enviar via URL: .../titulos?secret=xxx  ou header X-Webhook-Secret
  const expectedSecret = process.env.WEBHOOK_F360_SECRET;
  if (expectedSecret) {
    const provided =
      req.headers.get("x-webhook-secret") ??
      req.nextUrl.searchParams.get("secret");
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
  }

  try {
    const body = await req.json() as
      | TituloPayload
      | TituloPayload[]
      | { Titulos?: TituloPayload[]; titulos?: TituloPayload[]; Result?: TituloPayload[] };

    let items: TituloPayload[] = [];
    if (Array.isArray(body)) {
      items = body;
    } else if ("Titulos" in body && Array.isArray(body.Titulos)) {
      items = body.Titulos;
    } else if ("titulos" in body && Array.isArray(body.titulos)) {
      items = body.titulos;
    } else if ("Result" in body && Array.isArray(body.Result)) {
      items = body.Result;
    } else {
      items = [body as TituloPayload];
    }

    let upserted = 0;
    for (const raw of items) {
      const t = normalize(raw);
      if (!t.id) continue;
      await db.titulo.upsert({
        where: { id: t.id },
        create: { ...t, rawJson: JSON.stringify(raw) },
        update: { ...t, rawJson: JSON.stringify(raw) },
      });
      upserted++;
    }

    return NextResponse.json({ ok: true, upserted });
  } catch (err) {
    console.error("[webhook/f360/titulos]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// Retorna os títulos armazenados (útil para debug)
export async function GET() {
  const titulos = await db.titulo.findMany({
    orderBy: { dataVencimento: "desc" },
    take: 100,
  });
  return NextResponse.json({ total: titulos.length, titulos });
}
