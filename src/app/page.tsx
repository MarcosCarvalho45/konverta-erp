"use client";

import { useEffect, useState } from "react";
import {
  TrendingDown,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Users,
  Layers,
  Info,
  Landmark,
} from "lucide-react";
import { KpiCard } from "@/components/KpiCard";
import { DataTable, Column } from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { fmt } from "@/lib/utils";
import { Target } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pessoa = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CentroDeCusto = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ContaBancaria = Record<string, any>;

type ParcelaVencida = {
  id: string;
  tipo: string;
  descricao: string;
  fornecedor: string;
  dataVencimento: string;
  valor: number;
  status: string;
};

type MetasData = {
  realReceita: number;
  realDespesa: number;
  metaReceita: number | null;
  metaDespesa: number | null;
  progressoReceita: number | null;
  progressoDespesa: number | null;
};

type DashboardData = {
  totalDespesas: number;
  totalReceitas: number;
  saldo: number;
  qtdVencidas: number;
  parcelasVencidas: ParcelaVencida[];
  pessoas: Pessoa[];
  centrosDeCusto: CentroDeCusto[];
  contasBancarias: ContaBancaria[];
  totalTitulos?: number;
  aviso?: string | null;
};

const pessoasCols: Column<Pessoa>[] = [
  { key: "Nome", label: "Nome / Razão Social", render: (r) => r.RazaoSocial || r.Nome || "—" },
  { key: "CpfCnpj", label: "CPF / CNPJ", render: (r) => r.CpfCnpj || "—" },
  { key: "Definicao", label: "Categoria", render: (r) => (
    <span className="text-xs font-medium" style={{ color: r.Definicao === "Cliente" ? "#34d399" : r.Definicao === "Fornecedor" ? "#60a5fa" : "#94a3b8" }}>
      {r.Definicao || "—"}
    </span>
  )},
  { key: "Tipo", label: "Tipo", render: (r) => <span className="text-xs text-slate-400">{r.Tipo || "—"}</span> },
  { key: "Email", label: "E-mail", render: (r) => r.Email || "—" },
  { key: "Telefone", label: "Telefone", render: (r) => r.Telefone || "—" },
];

const centrosCols: Column<CentroDeCusto>[] = [
  { key: "CentroDeCustoId", label: "ID", render: (r) => <span className="text-xs font-mono text-slate-500">{String(r.CentroDeCustoId || "—").slice(0, 8)}…</span> },
  { key: "Nome", label: "Nome", render: (r) => r.Nome || "—" },
];

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metas, setMetas] = useState<MetasData | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => {
        if (!r.ok) throw new Error("Erro ao carregar dados");
        return r.json();
      })
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));

    const now = new Date();
    fetch(`/api/metas?ano=${now.getFullYear()}&mes=${now.getMonth() + 1}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d: MetasData | null) => { if (d) setMetas(d); })
      .catch(() => null);
  }, []);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Dashboard"
        description="Visão geral do sistema F360"
      />

      {error && (
        <div className="mb-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-amber-400" style={{ backgroundColor: "rgba(120,53,15,0.2)", border: "1px solid rgba(146,64,14,0.5)" }}>
          <AlertTriangle size={16} className="shrink-0" />
          <span>{error} — Verifique o token F360 nas Configurações.</span>
        </div>
      )}

      {data?.aviso && (
        <div className="mb-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm" style={{ color: "#f26522", backgroundColor: "rgba(242,101,34,0.08)", border: "1px solid rgba(242,101,34,0.25)" }}>
          <Info size={16} className="shrink-0" />
          <span>{data.aviso}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Total Receitas"
          valor={loading ? "..." : fmt(data?.totalReceitas ?? 0)}
          icon={TrendingUp}
          accent="green"
          descricao="Mês atual"
        />
        <KpiCard
          label="Total Despesas"
          valor={loading ? "..." : fmt(data?.totalDespesas ?? 0)}
          icon={TrendingDown}
          accent="red"
          descricao="Mês atual"
        />
        <KpiCard
          label="Saldo Projetado"
          valor={loading ? "..." : fmt(data?.saldo ?? 0)}
          icon={Wallet}
          accent={data && data.saldo < 0 ? "red" : "blue"}
          descricao="Receitas - Despesas"
        />
        <KpiCard
          label="Pessoas Cadastradas"
          valor={loading ? "..." : String(data?.pessoas?.length ?? 0)}
          icon={Users}
          accent="purple"
          descricao="Clientes e fornecedores"
        />
      </div>

      {/* Metas do Mês */}
      {metas && (metas.metaReceita || metas.metaDespesa) && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Target size={16} className="text-slate-400" />
            <h2 className="text-base font-semibold text-slate-200">Metas do Mês</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {metas.metaReceita && (
              <div className="rounded-xl border border-slate-700/60 p-4" style={{ backgroundColor: "var(--bg-card)" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">Meta de Receita</span>
                  <span className="text-xs font-semibold text-emerald-400">{metas.progressoReceita ?? 0}%</span>
                </div>
                <div className="w-full rounded-full h-2 mb-2" style={{ backgroundColor: "var(--border)" }}>
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(metas.progressoReceita ?? 0, 100)}%`, backgroundColor: "#34d399" }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{fmt(metas.realReceita)} realizado</span>
                  <span>Meta: {fmt(metas.metaReceita)}</span>
                </div>
              </div>
            )}
            {metas.metaDespesa && (
              <div className="rounded-xl border border-slate-700/60 p-4" style={{ backgroundColor: "var(--bg-card)" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">Meta de Despesa</span>
                  <span className={`text-xs font-semibold ${(metas.progressoDespesa ?? 0) >= 100 ? "text-red-400" : "text-amber-400"}`}>{metas.progressoDespesa ?? 0}%</span>
                </div>
                <div className="w-full rounded-full h-2 mb-2" style={{ backgroundColor: "var(--border)" }}>
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(metas.progressoDespesa ?? 0, 100)}%`, backgroundColor: (metas.progressoDespesa ?? 0) >= 100 ? "#f87171" : "#fb923c" }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{fmt(metas.realDespesa)} realizado</span>
                  <span>Limite: {fmt(metas.metaDespesa)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contas Bancárias */}
      {(data?.contasBancarias?.length ?? 0) > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Landmark size={16} className="text-slate-400" />
            <h2 className="text-base font-semibold text-slate-200">Contas Bancárias</h2>
            <span className="text-xs text-slate-500 ml-1">({data!.contasBancarias.length} contas)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {data!.contasBancarias.map((c: ContaBancaria) => (
              <div key={c.Id} className="rounded-xl border border-slate-700/60 p-4 flex items-start gap-3" style={{ backgroundColor: "var(--bg-card)" }}>
                <div className="p-2 rounded-lg shrink-0" style={{ background: "linear-gradient(135deg, #7a2f08 0%, #f26522 100%)" }}>
                  <Landmark size={16} className="text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200 truncate">{c.Nome}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{c.TipoDeConta}</p>
                  {c.NumeroBanco && (
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">
                      Banco {c.NumeroBanco} · Ag {c.Agencia}-{c.DigitoAgencia} · CC {c.Conta}-{c.DigitoConta}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pessoas */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <Users size={16} className="text-slate-400" />
          <h2 className="text-base font-semibold text-slate-200">
            Pessoas — Clientes e Fornecedores
          </h2>
          {!loading && data?.pessoas && (
            <span className="text-xs text-slate-500 ml-1">({data.pessoas.length} registros)</span>
          )}
        </div>
        <DataTable
          columns={pessoasCols}
          data={data?.pessoas ?? []}
          loading={loading}
          rowKey={(r) => String(r.Id ?? r.id ?? Math.random())}
          emptyMessage="Nenhuma pessoa encontrada no F360."
        />
      </div>

      {/* Centros de Custo */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Layers size={16} className="text-slate-400" />
          <h2 className="text-base font-semibold text-slate-200">
            Centros de Custo
          </h2>
          {!loading && data?.centrosDeCusto && (
            <span className="text-xs text-slate-500 ml-1">({data.centrosDeCusto.length} registros)</span>
          )}
        </div>
        <DataTable
          columns={centrosCols}
          data={data?.centrosDeCusto ?? []}
          loading={loading}
          rowKey={(r) => String(r.CentroDeCustoId ?? Math.random())}
          emptyMessage="Nenhum centro de custo encontrado no F360."
        />
      </div>
    </div>
  );
}
