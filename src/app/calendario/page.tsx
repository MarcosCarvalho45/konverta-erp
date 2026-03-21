"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { fmt } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

type TituloCalendario = {
  id: string;
  tipo: string;
  descricao: string;
  nomePessoa: string | null;
  valor: number;
  dataVencimento: string;
  status: string;
};

type DiaDados = {
  data: string;
  receitas: number;
  despesas: number;
  vencidos: number;
  total: number;
  items: TituloCalendario[];
};

type CalendarioData = { ano: number; mes: number; dias: DiaDados[] };

const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const DIAS_SEMANA = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

export default function Calendario() {
  const now = new Date();
  const [ano, setAno] = useState(now.getFullYear());
  const [mes, setMes] = useState(now.getMonth() + 1);
  const [data, setData] = useState<CalendarioData | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<DiaDados | null>(null);

  const buscar = useCallback(async () => {
    setLoading(true);
    setSelected(null);
    try {
      const r = await fetch(`/api/calendario?ano=${ano}&mes=${mes}`);
      const json = await r.json() as CalendarioData;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [ano, mes]);

  useEffect(() => { buscar(); }, [buscar]);

  function navMes(delta: number) {
    let m = mes + delta;
    let a = ano;
    if (m < 1) { m = 12; a--; }
    if (m > 12) { m = 1; a++; }
    setMes(m); setAno(a);
  }

  // Grade do calendário
  const primeiroDia = new Date(ano, mes - 1, 1).getDay();
  const diasNoMes = new Date(ano, mes, 0).getDate();
  const diasMap = Object.fromEntries((data?.dias ?? []).map((d) => [d.data, d]));

  const cells: (number | null)[] = [...Array(primeiroDia).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => i + 1)];

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Calendário Financeiro" description="Vencimentos por dia" />

      {/* Navegação */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navMes(-1)} className="p-1.5 rounded-lg border border-slate-700 text-slate-400 hover:bg-slate-800">
          <ChevronLeft size={16} />
        </button>
        <h2 className="text-base font-semibold text-slate-200 min-w-40 text-center">
          {MESES[mes - 1]} {ano}
        </h2>
        <button onClick={() => navMes(1)} className="p-1.5 rounded-lg border border-slate-700 text-slate-400 hover:bg-slate-800">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grade */}
        <div className="lg:col-span-2">
          <div className="grid grid-cols-7 gap-px rounded-xl overflow-hidden border border-slate-700/60">
            {DIAS_SEMANA.map((d) => (
              <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2" style={{ backgroundColor: "var(--bg-base)" }}>
                {d}
              </div>
            ))}
            {cells.map((dia, i) => {
              if (!dia) return <div key={`e-${i}`} style={{ backgroundColor: "var(--bg-base)" }} />;
              const isoDate = `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
              const d = diasMap[isoDate];
              const isToday = isoDate === new Date().toISOString().split("T")[0];
              const isSelected = selected?.data === isoDate;
              return (
                <button
                  key={dia}
                  onClick={() => setSelected(d ?? null)}
                  style={{ backgroundColor: isSelected ? "rgba(242,101,34,0.12)" : "var(--bg-card)" }}
                  className={`min-h-16 p-2 text-left transition-colors hover:bg-slate-800/60 ${isSelected ? "ring-1 ring-orange-600/50" : ""}`}
                >
                  <span className={`text-xs font-semibold ${isToday ? "text-orange-400" : "text-slate-400"}`}>{dia}</span>
                  {d && (
                    <div className="mt-1 flex flex-col gap-0.5">
                      {d.receitas > 0 && <div className="w-full h-1 rounded-full bg-emerald-500/60" />}
                      {d.despesas > 0 && <div className="w-full h-1 rounded-full bg-red-500/60" />}
                      {d.vencidos > 0 && <div className="w-full h-1 rounded-full bg-amber-400/80" />}
                      <span className="text-xs text-slate-600 mt-0.5">{d.total}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {loading && <p className="text-sm text-slate-500 mt-4 text-center">Carregando...</p>}

          <div className="flex gap-4 mt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-emerald-500/60 inline-block" />Receitas</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-red-500/60 inline-block" />Despesas</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-amber-400/80 inline-block" />Vencidos</span>
          </div>
        </div>

        {/* Painel lateral */}
        <div className="rounded-xl border border-slate-700/60 p-4" style={{ backgroundColor: "var(--bg-card)" }}>
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-600">
              <p className="text-sm">Clique em um dia para ver os detalhes</p>
            </div>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-slate-200 mb-3">
                {new Date(selected.data + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
              </h3>
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="rounded-lg px-3 py-2" style={{ backgroundColor: "var(--bg-base)" }}>
                  <p className="text-xs text-emerald-400">Receitas</p>
                  <p className="text-sm font-bold text-emerald-300">{fmt(selected.receitas)}</p>
                </div>
                <div className="rounded-lg px-3 py-2" style={{ backgroundColor: "var(--bg-base)" }}>
                  <p className="text-xs text-red-400">Despesas</p>
                  <p className="text-sm font-bold text-red-300">{fmt(selected.despesas)}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                {selected.items.map((t) => (
                  <div key={t.id} className="rounded-lg px-3 py-2" style={{ backgroundColor: "var(--bg-base)" }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-300 truncate flex-1">{t.descricao}</p>
                      <span className={`text-xs font-semibold shrink-0 ${t.tipo === "Receita" ? "text-emerald-400" : "text-red-400"}`}>
                        {fmt(t.valor)}
                      </span>
                    </div>
                    {t.nomePessoa && <p className="text-xs text-slate-600 mt-0.5">{t.nomePessoa}</p>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
