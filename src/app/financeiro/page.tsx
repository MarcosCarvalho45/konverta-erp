"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";
import { Badge } from "@/components/Badge";
import {
  FilterBar,
  FilterField,
  FilterSelect,
  FilterInput,
} from "@/components/FilterBar";
import { fmt, fmtDate, isoMonthStart, isoToday } from "@/lib/utils";
import { TrendingDown, TrendingUp, Webhook } from "lucide-react";

type Parcela = {
  id: string;
  tipo: string;
  descricao: string;
  fornecedor: string;
  planoContas: string;
  empresa: string;
  dataVencimento: string;
  valor: number;
  status: string;
};

const columns: Column<Parcela>[] = [
  { key: "tipo", label: "Tipo", render: (r) => (
    <span className={`text-xs font-semibold ${r.tipo === "Despesa" ? "text-red-400" : "text-emerald-400"}`}>
      {r.tipo}
    </span>
  )},
  { key: "descricao", label: "Descrição" },
  { key: "fornecedor", label: "Fornecedor / Cliente" },
  { key: "planoContas", label: "Plano de Contas" },
  { key: "empresa", label: "Empresa" },
  {
    key: "dataVencimento",
    label: "Vencimento",
    render: (r) => fmtDate(r.dataVencimento),
  },
  {
    key: "valor",
    label: "Valor",
    align: "right",
    render: (r) => (
      <span className={r.tipo === "Despesa" ? "text-red-600 font-medium" : "text-emerald-600 font-medium"}>
        {fmt(r.valor)}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    render: (r) => <Badge status={r.status} />,
  },
];

export default function Financeiro() {
  const [data, setData] = useState<Parcela[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pagina, setPagina] = useState(1);

  const [tipo, setTipo] = useState("");
  const [status, setStatus] = useState("");
  const [dataInicio, setDataInicio] = useState(isoMonthStart());
  const [dataFim, setDataFim] = useState(isoToday());

  const buscar = useCallback(
    async (pg = 1) => {
      setLoading(true);
      const params = new URLSearchParams({ pagina: String(pg), itensPorPagina: "50" });
      if (tipo) params.set("tipo", tipo);
      if (status) params.set("status", status);
      if (dataInicio) params.set("dataInicio", dataInicio);
      if (dataFim) params.set("dataFim", dataFim);

      try {
        const r = await fetch(`/api/parcelas/titulos?${params}`);
        const json = await r.json();
        setData(json.items ?? []);
        setTotal(json.total ?? 0);
        setPagina(pg);
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    },
    [tipo, status, dataInicio, dataFim]
  );

  useEffect(() => { buscar(1); }, [buscar]);

  const totalDespesas = data.filter(p => p.tipo === "Despesa").reduce((s, p) => s + p.valor, 0);
  const totalReceitas = data.filter(p => p.tipo === "Receita").reduce((s, p) => s + p.valor, 0);
  const totalPages = Math.ceil(total / 50);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Financeiro"
        description="Contas a pagar e receber"
      />

      {!loading && total === 0 && (
        <div className="mb-5 flex items-start gap-4 rounded-xl p-5" style={{ backgroundColor: "rgba(242,101,34,0.06)", border: "1px solid rgba(242,101,34,0.2)" }}>
          <Webhook size={20} className="shrink-0 mt-0.5" style={{ color: "#f26522" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#f26522" }}>Nenhum título recebido ainda</p>
            <p className="text-sm text-slate-400 mt-1">
              Configure o webhook do F360 apontando para:<br />
              <code className="text-slate-200 text-xs">{process.env.NEXT_PUBLIC_APP_URL ?? "https://SEU_DOMINIO"}/api/webhooks/f360/titulos</code>
            </p>
            <p className="text-xs text-slate-500 mt-2">F360 → Configurações → Webhooks → Títulos → alterar URL</p>
          </div>
        </div>
      )}

      <FilterBar>
        <FilterField label="Tipo">
          <FilterSelect
            value={tipo}
            onChange={setTipo}
            options={[
              { value: "", label: "Todos" },
              { value: "Despesa", label: "Despesa" },
              { value: "Receita", label: "Receita" },
            ]}
          />
        </FilterField>
        <FilterField label="Status">
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={[
              { value: "", label: "Todos" },
              { value: "Pendente", label: "Pendente" },
              { value: "Pago", label: "Pago" },
              { value: "Vencido", label: "Vencido" },
              { value: "Cancelado", label: "Cancelado" },
            ]}
          />
        </FilterField>
        <FilterField label="Data início">
          <FilterInput type="date" value={dataInicio} onChange={setDataInicio} />
        </FilterField>
        <FilterField label="Data fim">
          <FilterInput type="date" value={dataFim} onChange={setDataFim} />
        </FilterField>
        <div className="flex items-end">
          <button
            onClick={() => buscar(1)}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
          >
            Filtrar
          </button>
        </div>
      </FilterBar>

      {/* Totais */}
      <div className="grid grid-cols-2 gap-4 my-4 max-w-md">
        <div className="rounded-xl p-4 flex flex-col gap-1" style={{ backgroundColor: "var(--bg-card)", border: "2px solid #10b981" }}>
          <div className="flex items-center gap-2">
            <TrendingUp size={14} className="text-emerald-400 shrink-0" />
            <span className="text-xs font-medium text-emerald-400 uppercase tracking-wide">Receitas</span>
          </div>
          <p className="text-xl font-bold text-emerald-400">{fmt(totalReceitas)}</p>
          <p className="text-xs text-slate-500">no filtro atual</p>
        </div>
        <div className="rounded-xl p-4 flex flex-col gap-1" style={{ backgroundColor: "var(--bg-card)", border: "2px solid #ef4444" }}>
          <div className="flex items-center gap-2">
            <TrendingDown size={14} className="text-red-400 shrink-0" />
            <span className="text-xs font-medium text-red-400 uppercase tracking-wide">Despesas</span>
          </div>
          <p className="text-xl font-bold text-red-400">{fmt(totalDespesas)}</p>
          <p className="text-xs text-slate-500">no filtro atual</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data}
        loading={loading}
        rowKey={(r) => r.id}
        emptyMessage="Nenhuma parcela encontrada para os filtros selecionados."
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-slate-400">
            {total} registros — Página {pagina} de {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              disabled={pagina <= 1}
              onClick={() => buscar(pagina - 1)}
              className="px-3 py-1.5 text-sm border border-slate-700 text-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-800 transition-colors"
            >
              Anterior
            </button>
            <button
              disabled={pagina >= totalPages}
              onClick={() => buscar(pagina + 1)}
              className="px-3 py-1.5 text-sm border border-slate-700 text-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-800 transition-colors"
            >
              Próxima
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
