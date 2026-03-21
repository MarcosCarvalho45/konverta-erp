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
import { FileDown, AlertTriangle } from "lucide-react";

type Nota = {
  id: string;
  numero: string;
  tipo: string;
  emitente: string;
  dataEmissao: string;
  valorTotal: number;
  status: string;
};

const columns: Column<Nota>[] = [
  { key: "numero", label: "Número" },
  { key: "tipo", label: "Tipo" },
  { key: "emitente", label: "Emitente" },
  {
    key: "dataEmissao",
    label: "Emissão",
    render: (r) => fmtDate(r.dataEmissao),
  },
  {
    key: "valorTotal",
    label: "Valor Total",
    align: "right",
    render: (r) => fmt(r.valorTotal),
  },
  {
    key: "status",
    label: "Status",
    render: (r) => <Badge status={r.status} />,
  },
  {
    key: "acoes",
    label: "Ações",
    align: "center",
    render: (r) => (
      <div className="flex items-center justify-center gap-2">
        <a
          href={`${process.env.NEXT_PUBLIC_F360_BASE_URL ?? "https://financas.f360.com.br"}/NFPublicAPI/ObterDanfe/${r.id}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Baixar DANFE"
          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-950/40 transition-colors"
        >
          <FileDown size={15} />
        </a>
      </div>
    ),
  },
];

export default function Notas() {
  const [data, setData] = useState<Nota[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tipo, setTipo] = useState("");
  const [dataInicio, setDataInicio] = useState(isoMonthStart());
  const [dataFim, setDataFim] = useState(isoToday());

  const buscar = useCallback(async () => {
    setLoading(true);
    setErro(null);
    const params = new URLSearchParams({ dataInicio, dataFim });
    if (tipo) params.set("tipo", tipo);
    try {
      const r = await fetch(`/api/notas?${params}`);
      const json = await r.json() as { items?: Nota[]; error?: string };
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
  }, [tipo, dataInicio, dataFim]);

  useEffect(() => { buscar(); }, [buscar]);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Notas Fiscais" description="NFe e NFSe emitidas e recebidas" />

      {erro && (
        <div className="mb-4 flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-amber-400" style={{ backgroundColor: "rgba(120,53,15,0.15)", border: "1px solid rgba(146,64,14,0.4)" }}>
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{erro} — Este módulo pode não estar disponível no plano F360 atual.</span>
        </div>
      )}

      <FilterBar>
        <FilterField label="Tipo">
          <FilterSelect
            value={tipo}
            onChange={setTipo}
            options={[
              { value: "", label: "Todos" },
              { value: "NFe", label: "NFe" },
              { value: "NFSe", label: "NFSe" },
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
            onClick={buscar}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
          >
            Filtrar
          </button>
        </div>
      </FilterBar>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data}
          loading={loading}
          rowKey={(r) => r.id}
          emptyMessage="Nenhuma nota fiscal encontrada."
        />
      </div>
    </div>
  );
}
