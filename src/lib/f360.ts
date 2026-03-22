import { db } from "./db";

const BASE_URL = process.env.F360_BASE_URL ?? "https://financas.f360.com.br";

async function getValidToken(): Promise<string> {
  const cached = await db.f360Token.findUnique({ where: { id: "singleton" } });
  if (cached && cached.expiresAt > new Date(Date.now() + 60_000)) {
    return cached.jwt;
  }

  const apiToken = process.env.F360_API_TOKEN;
  if (!apiToken) throw new Error("F360_API_TOKEN não configurado");

  // A chave é usada para obter um JWT via login
  const res = await fetch(`${BASE_URL}/PublicLoginAPI/DoLogin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: apiToken }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`F360 login falhou ${res.status}: ${body}`);
  }

  const data = await res.json() as { Token: string };
  const jwt = data.Token;

  // JWT expira em ~1h, cachear por 55 min
  await db.f360Token.upsert({
    where: { id: "singleton" },
    update: { jwt, expiresAt: new Date(Date.now() + 55 * 60 * 1000) },
    create: {
      id: "singleton",
      jwt,
      expiresAt: new Date(Date.now() + 55 * 60 * 1000),
    },
  });

  return jwt;
}

async function f360Fetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getValidToken();
  const start = Date.now();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000);

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    signal: controller.signal,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  clearTimeout(timeoutId);

  const duration = Date.now() - start;

  if (!res.ok) {
    const error = await res.text().catch(() => "");
    await db.apiLog.create({
      data: {
        sistema: "f360",
        endpoint,
        method: options.method ?? "GET",
        statusCode: res.status,
        duration,
        error: error.slice(0, 500),
      },
    });
    // Se a resposta for HTML (erro genérico do servidor F360), simplifica a mensagem
    const msg = error.trimStart().startsWith("<!") || error.trimStart().startsWith("<html")
      ? `Endpoint não disponível no plano F360 atual (HTTP ${res.status})`
      : `F360 ${res.status}: ${error.slice(0, 200)}`;
    throw new Error(msg);
  }

  await db.apiLog.create({
    data: {
      sistema: "f360",
      endpoint,
      method: options.method ?? "GET",
      statusCode: res.status,
      duration,
    },
  });

  return res.json() as Promise<T>;
}

export type ParcelaTitulo = {
  id: string;
  tipo: string;
  descricao: string;
  fornecedor: string;
  planoContas: string;
  empresa: string;
  dataVencimento: string;
  valor: number;
  status: string;
  observacao?: string;
};

export type ParcelaCartao = {
  id: string;
  bandeira: string;
  estabelecimento: string;
  dataVenda: string;
  dataPrevista: string;
  valorBruto: number;
  taxaPercentual: number;
  valorLiquido: number;
  status: string;
};

export type NotaFiscal = {
  id: string;
  numero: string;
  tipo: string;
  emitente: string;
  dataEmissao: string;
  valorTotal: number;
  status: string;
};

export async function listarParcelasTitulos(params: {
  tipo?: string;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  pagina?: number;
  itensPorPagina?: number;
}): Promise<{ items: ParcelaTitulo[]; total: number }> {
  const query = new URLSearchParams();
  if (params.tipo) query.set("tipo", params.tipo);
  if (params.status) query.set("status", params.status);
  if (params.dataInicio) query.set("dataInicio", params.dataInicio);
  if (params.dataFim) query.set("dataFim", params.dataFim);
  query.set("pagina", String(params.pagina ?? 1));
  query.set("itensPorPagina", String(params.itensPorPagina ?? 50));

  return f360Fetch(
    `/ParcelasDeTituloPublicAPI/ListarParcelasDeTitulos?${query}`
  );
}

export async function listarParcelasCartoes(params: {
  dataInicio?: string;
  dataFim?: string;
  pagina?: number;
}): Promise<{ items: ParcelaCartao[]; total: number }> {
  const query = new URLSearchParams();
  if (params.dataInicio) query.set("dataInicio", params.dataInicio);
  if (params.dataFim) query.set("dataFim", params.dataFim);
  query.set("pagina", String(params.pagina ?? 1));

  return f360Fetch(
    `/ParcelasDeCartoesPublicAPI/ListarParcelasDeCartoes?${query}`
  );
}

export async function listarNotas(params: {
  dataInicio?: string;
  dataFim?: string;
  tipo?: string;
  pagina?: number;
}): Promise<{ items: NotaFiscal[]; total: number }> {
  const query = new URLSearchParams();
  if (params.dataInicio) query.set("dataInicio", params.dataInicio);
  if (params.dataFim) query.set("dataFim", params.dataFim);
  if (params.tipo) query.set("tipo", params.tipo);
  query.set("pagina", String(params.pagina ?? 1));

  return f360Fetch(`/NFPublicAPI/ListarNotas?${query}`);
}

export async function gerarRelatorio(payload: {
  tipo: string;
  dataInicio: string;
  dataFim: string;
  empresaIds?: string[];
}): Promise<{ relatorioId: string }> {
  return f360Fetch("/PublicRelatorioAPI/GerarRelatorio", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type PessoaF360 = {
  Id: string;
  Nome: string;
  CpfCnpj?: string;
  Tipo?: string;
  Definicao?: string;
  Email?: string;
  Telefone?: string;
};

export type CentroDeCustoF360 = {
  Id: string;
  Nome: string;
  Ativo?: boolean;
};

export type ContaBancariaF360 = {
  Id: string;
  Nome: string;
  Banco?: string;
  Agencia?: string;
  Conta?: string;
  Saldo?: number;
};

export async function listarPessoas(pagina = 1, itensPorPagina = 200): Promise<{ Pessoas: PessoaF360[]; TotalDeRegistros: number }> {
  const r = await f360Fetch<{ Result?: { Pessoas?: PessoaF360[]; TotalDeRegistros?: number } }>(
    `/PessoasPublicAPI/ListarPessoas?pagina=${pagina}&itensPorPagina=${itensPorPagina}`
  );
  return {
    Pessoas: r.Result?.Pessoas ?? [],
    TotalDeRegistros: r.Result?.TotalDeRegistros ?? 0,
  };
}

export async function listarCentrosDeCusto(): Promise<CentroDeCustoF360[]> {
  const r = await f360Fetch<{ Result?: CentroDeCustoF360[] | null }>(
    `/CentroDeCustoPublicAPI/ListarCentrosDeCusto`
  );
  return r.Result ?? [];
}

export async function listarContasBancarias(): Promise<ContaBancariaF360[]> {
  const r = await f360Fetch<{ Result?: ContaBancariaF360[] | null }>(
    `/ContaBancariaPublicAPI/ListarContasBancarias`
  );
  return r.Result ?? [];
}
