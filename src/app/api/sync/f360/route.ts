import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { listarPessoas, listarCentrosDeCusto, listarContasBancarias } from "@/lib/f360";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const start = Date.now();
  let totalPessoas = 0;
  let totalCentros = 0;
  let totalContas = 0;
  const erros: string[] = [];

  // Sincronizar Pessoas (todas as páginas)
  try {
    let pagina = 1;
    while (true) {
      const { Pessoas, TotalDeRegistros } = await listarPessoas(pagina, 200);
      if (Pessoas.length === 0) break;
      for (const p of Pessoas) {
        await db.pessoa.upsert({
          where: { id: String(p.Id) },
          create: {
            id: String(p.Id),
            nome: p.Nome ?? "",
            cpfCnpj: p.CpfCnpj ?? null,
            tipo: p.Tipo ?? "Pessoa",
            definicao: p.Definicao ?? "",
            email: p.Email ?? null,
            telefone: p.Telefone ?? null,
            syncAt: new Date(),
          },
          update: {
            nome: p.Nome ?? "",
            cpfCnpj: p.CpfCnpj ?? null,
            tipo: p.Tipo ?? "Pessoa",
            definicao: p.Definicao ?? "",
            email: p.Email ?? null,
            telefone: p.Telefone ?? null,
            syncAt: new Date(),
          },
        });
        totalPessoas++;
      }
      if (totalPessoas >= TotalDeRegistros || Pessoas.length < 200) break;
      pagina++;
    }
  } catch (e) {
    erros.push(`Pessoas: ${String(e)}`);
  }

  // Sincronizar Centros de Custo
  try {
    const centros = await listarCentrosDeCusto();
    for (const c of centros) {
      await db.centroDeCusto.upsert({
        where: { id: String(c.Id) },
        create: { id: String(c.Id), nome: c.Nome ?? "", ativo: c.Ativo ?? true, syncAt: new Date() },
        update: { nome: c.Nome ?? "", ativo: c.Ativo ?? true, syncAt: new Date() },
      });
      totalCentros++;
    }
  } catch (e) {
    erros.push(`CentroDeCusto: ${String(e)}`);
  }

  // Sincronizar Contas Bancárias
  try {
    const contas = await listarContasBancarias();
    for (const c of contas) {
      await db.contaBancaria.upsert({
        where: { id: String(c.Id) },
        create: {
          id: String(c.Id),
          nome: c.Nome ?? "",
          banco: c.Banco ?? null,
          agencia: c.Agencia ?? null,
          conta: c.Conta ?? null,
          saldo: c.Saldo ?? null,
          syncAt: new Date(),
        },
        update: {
          nome: c.Nome ?? "",
          banco: c.Banco ?? null,
          agencia: c.Agencia ?? null,
          conta: c.Conta ?? null,
          saldo: c.Saldo ?? null,
          syncAt: new Date(),
        },
      });
      totalContas++;
    }
  } catch (e) {
    erros.push(`ContaBancaria: ${String(e)}`);
  }

  await logAudit({
    userId: session.sub,
    userEmail: session.email,
    acao: "sync_f360",
    detalhes: `${totalPessoas} pessoas, ${totalCentros} centros, ${totalContas} contas`,
  });

  return NextResponse.json({
    ok: true,
    pessoas: totalPessoas,
    centros: totalCentros,
    contas: totalContas,
    duracaoMs: Date.now() - start,
    erros: erros.length > 0 ? erros : undefined,
  });
}

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const [totalPessoas, totalCentros, totalContas, totalTitulos, ultimoTitulo, ultimaPessoa] =
    await Promise.all([
      db.pessoa.count(),
      db.centroDeCusto.count(),
      db.contaBancaria.count(),
      db.titulo.count(),
      db.titulo.findFirst({ orderBy: { webhookAt: "desc" }, select: { webhookAt: true } }),
      db.pessoa.findFirst({ orderBy: { syncAt: "desc" }, select: { syncAt: true } }),
    ]);

  return NextResponse.json({
    totalPessoas,
    totalCentros,
    totalContas,
    totalTitulos,
    ultimoWebhook: ultimoTitulo?.webhookAt ?? null,
    ultimaSync: ultimaPessoa?.syncAt ?? null,
  });
}
