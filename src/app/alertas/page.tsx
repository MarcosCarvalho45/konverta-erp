"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";
import { fmt, fmtDate } from "@/lib/utils";
import { AlertTriangle, Clock, CalendarClock } from "lucide-react";

type TituloAlerta = {
  id: string;
  tipo: string;
  descricao: string;
  fornecedor: string;
  empresa: string;
  valor: number;
  dataVencimento: string;
  status: string;
};

type AlertasData = {
  vencidos: TituloAlerta[];
  vencendoHoje: TituloAlerta[];
  vencendoBreve: TituloAlerta[];
  total: number;
};

const columns: Column<TituloAlerta>[] = [
  {
    key: "tipo",
    label: "Tipo",
    render: (r) => (
      <span className={`text-xs font-semibold ${r.tipo === "Despesa" ? "text-red-400" : "text-emerald-400"}`}>
        {r.tipo}
      </span>
    ),
  },
  { key: "descricao", label: "Descrição" },
  { key: "fornecedor", label: "Fornecedor / Cliente" },
  { key: "dataVencimento", label: "Vencimento", render: (r) => fmtDate(r.dataVencimento) },
  {
    key: "valor",
    label: "Valor",
    align: "right",
    render: (r) => (
      <span className={r.tipo === "Despesa" ? "text-red-400 font-medium" : "text-emerald-400 font-medium"}>
        {fmt(r.valor)}
      </span>
    ),
  },
];

function SectionTitle({ icon, label, count, color }: { icon: React.ReactNode; label: string; count: number; color: string }) {
  return (
    <div className={`flex items-center gap-2 mb-3 mt-6`}>
      <span className={color}>{icon}</span>
      <h2 className="text-sm font-semibold text-slate-200">{label}</h2>
      <span className={`ml-1 text-xs px-2 py-0.5 rounded-full font-bold ${color === "text-red-400" ? "bg-red-900/40 text-red-300" : color === "text-amber-400" ? "bg-amber-900/40 text-amber-300" : "bg-orange-900/40 text-orange-300"}`}>
        {count}
      </span>
    </div>
  );
}

export default function Alertas() {
  const [data, setData] = useState<AlertasData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/alertas")
      .then((r) => r.json())
      .then((d: AlertasData) => setData(d))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const totalDespesasVencidas = (data?.vencidos ?? [])
    .filter((t) => t.tipo === "Despesa")
    .reduce((s, t) => s + t.valor, 0);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Alertas de Vencimento"
        description="Títulos vencidos e próximos ao vencimento"
      />

      {!loading && data && data.vencidos.length > 0 && (
        <div className="mb-5 flex items-start gap-4 rounded-xl p-4" style={{ backgroundColor: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.3)" }}>
          <AlertTriangle size={20} className="shrink-0 mt-0.5 text-red-400" />
          <div>
            <p className="text-sm font-semibold text-red-400">
              {data.vencidos.length} título{data.vencidos.length !== 1 ? "s" : ""} vencido{data.vencidos.length !== 1 ? "s" : ""} sem pagamento
            </p>
            <p className="text-sm text-slate-400 mt-0.5">
              Total em aberto: <span className="text-red-300 font-semibold">{fmt(totalDespesasVencidas)}</span>
            </p>
          </div>
        </div>
      )}

      {!loading && data?.total === 0 && (
        <div className="flex items-center gap-3 rounded-xl p-5 text-emerald-400" style={{ backgroundColor: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.2)" }}>
          <span className="text-2xl">✓</span>
          <p className="text-sm font-medium">Nenhum alerta de vencimento no momento.</p>
        </div>
      )}

      {/* Vencidos */}
      {(loading || (data?.vencidos.length ?? 0) > 0) && (
        <>
          <SectionTitle
            icon={<AlertTriangle size={15} />}
            label="Vencidos sem pagamento"
            count={data?.vencidos.length ?? 0}
            color="text-red-400"
          />
          <DataTable
            columns={columns}
            data={data?.vencidos ?? []}
            loading={loading}
            rowKey={(r) => r.id}
            emptyMessage="Nenhum título vencido."
          />
        </>
      )}

      {/* Vencendo hoje */}
      {(loading || (data?.vencendoHoje.length ?? 0) > 0) && (
        <>
          <SectionTitle
            icon={<Clock size={15} />}
            label="Vencem hoje"
            count={data?.vencendoHoje.length ?? 0}
            color="text-amber-400"
          />
          <DataTable
            columns={columns}
            data={data?.vencendoHoje ?? []}
            loading={loading}
            rowKey={(r) => r.id}
            emptyMessage="Nenhum título vence hoje."
          />
        </>
      )}

      {/* Vencendo em breve */}
      {(loading || (data?.vencendoBreve.length ?? 0) > 0) && (
        <>
          <SectionTitle
            icon={<CalendarClock size={15} />}
            label="Vencem nos próximos 7 dias"
            count={data?.vencendoBreve.length ?? 0}
            color="text-orange-400"
          />
          <DataTable
            columns={columns}
            data={data?.vencendoBreve ?? []}
            loading={loading}
            rowKey={(r) => r.id}
            emptyMessage="Nenhum título vence nos próximos 7 dias."
          />
        </>
      )}
    </div>
  );
}
