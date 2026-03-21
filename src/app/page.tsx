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

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => {
        if (!r.ok) throw new Error("Erro ao carregar dados");
        return r.json();
      })
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "#0b1322" }}>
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
              <div key={c.Id} className="rounded-xl border border-slate-700/60 p-4 flex items-start gap-3" style={{ backgroundColor: "#111d30" }}>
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
