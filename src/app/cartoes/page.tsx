"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";
import { Badge } from "@/components/Badge";
import { FilterBar, FilterField, FilterInput } from "@/components/FilterBar";
import { fmt, fmtDate, isoMonthStart, isoToday } from "@/lib/utils";
import { KpiCard } from "@/components/KpiCard";
import { CreditCard, Percent, DollarSign, AlertTriangle } from "lucide-react";

type Parcela = {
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

const columns: Column<Parcela>[] = [
  { key: "bandeira", label: "Bandeira" },
  { key: "estabelecimento", label: "Estabelecimento" },
  { key: "dataVenda", label: "Data Venda", render: (r) => fmtDate(r.dataVenda) },
  { key: "dataPrevista", label: "Previsão", render: (r) => fmtDate(r.dataPrevista) },
  {
    key: "valorBruto",
    label: "Valor Bruto",
    align: "right",
    render: (r) => fmt(r.valorBruto),
  },
  {
    key: "taxaPercentual",
    label: "Taxa",
    align: "right",
    render: (r) => (
      <span className="text-amber-400 font-medium">{r.taxaPercentual.toFixed(2)}%</span>
    ),
  },
  {
    key: "valorLiquido",
    label: "Valor Líquido",
    align: "right",
    render: (r) => <span className="font-semibold text-emerald-400">{fmt(r.valorLiquido)}</span>,
  },
  {
    key: "status",
    label: "Status",
    render: (r) => <Badge status={r.status} />,
  },
];

export default function Cartoes() {
  const [data, setData] = useState<Parcela[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [dataInicio, setDataInicio] = useState(isoMonthStart());
  const [dataFim, setDataFim] = useState(isoToday());

  const buscar = useCallback(async () => {
    setLoading(true);
    setErro(null);
    const params = new URLSearchParams({ dataInicio, dataFim });
    try {
      const r = await fetch(`/api/parcelas/cartoes?${params}`);
      const json = await r.json() as { items?: Parcela[]; error?: string };
      if (!r.ok) {
        setErro(json.error ?? "Erro ao buscar dados");
        setData([]);
      } else {
        setData(json.items ?? []);
      }
    } catch {
      setErro("Erro de conexão com o servidor");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [dataInicio, dataFim]);

  useEffect(() => { buscar(); }, [buscar]);

  const totalBruto = data.reduce((s, p) => s + p.valorBruto, 0);
  const totalLiquido = data.reduce((s, p) => s + p.valorLiquido, 0);
  const taxaMedia =
    data.length > 0
      ? data.reduce((s, p) => s + p.taxaPercentual, 0) / data.length
      : 0;

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Cartões" description="Conciliação de parcelas de cartões" />

      {erro && (
        <div className="mb-4 flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-amber-400" style={{ backgroundColor: "rgba(120,53,15,0.15)", border: "1px solid rgba(146,64,14,0.4)" }}>
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{erro} — Este módulo pode não estar disponível no plano F360 atual.</span>
        </div>
      )}

      <FilterBar>
        <FilterField label="Data início">
          <FilterInput type="date" value={dataInicio} onChange={setDataInicio} />
        </FilterField>
        <FilterField label="Data fim">
          <FilterInput type="date" value={dataFim} onChange={setDataFim} />
        </FilterField>
        <div className="flex items-end">
          <button
            onClick={buscar}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
          >
            Filtrar
          </button>
        </div>
      </FilterBar>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-4">
        <KpiCard
          label="Total Bruto"
          valor={fmt(totalBruto)}
          icon={CreditCard}
          accent="blue"
        />
        <KpiCard
          label="Taxa Média"
          valor={`${taxaMedia.toFixed(2)}%`}
          icon={Percent}
          accent="yellow"
        />
        <KpiCard
          label="Total Líquido"
          valor={fmt(totalLiquido)}
          icon={DollarSign}
          accent="green"
        />
      </div>

      <DataTable
        columns={columns}
        data={data}
        loading={loading}
        rowKey={(r) => r.id}
        emptyMessage="Nenhuma parcela de cartão encontrada."
      />
    </div>
  );
}
