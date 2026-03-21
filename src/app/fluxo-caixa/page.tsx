"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { KpiCard } from "@/components/KpiCard";
import { fmt } from "@/lib/utils";
import { TrendingUp, TrendingDown, Scale, Wallet } from "lucide-react";

type Periodo = {
  label: string;
  inicio: string;
  fim: string;
  receitas: number;
  despesas: number;
  saldo: number;
  saldoAcumulado: number;
};

type FluxoData = {
  periodos: Periodo[];
  totais: { receitas: number; despesas: number; saldoProjetado: number };
  saldoAtual: number;
};

export default function FluxoCaixa() {
  const [data, setData] = useState<FluxoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [horizonte, setHorizonte] = useState("30");
  const [agrupamento, setAgrupamento] = useState("semanal");

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ horizonte, agrupamento });
      const r = await fetch(`/api/fluxo-caixa?${params}`);
      const json = await r.json() as FluxoData;
      setData(json);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [horizonte, agrupamento]);

  useEffect(() => { buscar(); }, [buscar]);

  const maxVal = data
    ? Math.max(...data.periodos.map((p) => Math.max(p.receitas, p.despesas)), 1)
    : 1;

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Fluxo de Caixa"
        description="Projeção de entradas e saídas por período"
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Saldo Atual (mês)"
          valor={fmt(data?.saldoAtual ?? 0)}
          icon={Wallet}
          accent={data && data.saldoAtual < 0 ? "red" : "green"}
          descricao="Pagos no mês corrente"
        />
        <KpiCard
          label="A receber (projetado)"
          valor={fmt(data?.totais.receitas ?? 0)}
          icon={TrendingUp}
          accent="green"
          descricao={`Próximos ${horizonte} dias`}
        />
        <KpiCard
          label="A pagar (projetado)"
          valor={fmt(data?.totais.despesas ?? 0)}
          icon={TrendingDown}
          accent="red"
          descricao={`Próximos ${horizonte} dias`}
        />
        <KpiCard
          label="Saldo projetado"
          valor={fmt(data?.totais.saldoProjetado ?? 0)}
          icon={Scale}
          accent={data && data.totais.saldoProjetado < 0 ? "red" : "blue"}
          descricao="Receitas − Despesas"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-400 font-medium">Horizonte</label>
          <select value={horizonte} onChange={(e) => setHorizonte(e.target.value)} className="text-sm">
            <option value="30">30 dias</option>
            <option value="60">60 dias</option>
            <option value="90">90 dias</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-400 font-medium">Agrupamento</label>
          <select value={agrupamento} onChange={(e) => setAgrupamento(e.target.value)} className="text-sm">
            <option value="semanal">Semanal</option>
            <option value="mensal">Mensal</option>
          </select>
        </div>
      </div>

      {/* Tabela de períodos */}
      <div className="rounded-xl overflow-hidden border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
        {loading ? (
          <div className="p-8 text-center text-slate-500 text-sm">Carregando...</div>
        ) : !data || data.periodos.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">
            Nenhum dado disponível. Configure o webhook F360 para receber títulos.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: "var(--bg-base)", borderBottom: "1px solid #1e3050" }}>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400">Período</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400">Receitas</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-red-400">Despesas</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400">Saldo do período</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-300">Saldo acumulado</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 w-48">Distribuição</th>
              </tr>
            </thead>
            <tbody>
              {data.periodos.map((p) => (
                <tr
                  key={p.label}
                  style={{ borderBottom: "1px solid #1e3050" }}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-4 py-3 text-slate-300 font-medium text-xs">{p.label}</td>
                  <td className="px-4 py-3 text-right text-emerald-400 font-medium">
                    {p.receitas > 0 ? fmt(p.receitas) : <span className="text-slate-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-red-400 font-medium">
                    {p.despesas > 0 ? fmt(p.despesas) : <span className="text-slate-600">—</span>}
                  </td>
                  <td className={`px-4 py-3 text-right font-semibold ${p.saldo >= 0 ? "text-emerald-300" : "text-red-300"}`}>
                    {p.saldo >= 0 ? "+" : ""}{fmt(p.saldo)}
                  </td>
                  <td className={`px-4 py-3 text-right font-bold ${p.saldoAcumulado >= 0 ? "text-emerald-200" : "text-red-300"}`}>
                    {fmt(p.saldoAcumulado)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {p.receitas > 0 && (
                        <div
                          className="h-2 rounded-full bg-emerald-500/60"
                          style={{ width: `${Math.round((p.receitas / maxVal) * 100)}%`, minWidth: 2 }}
                        />
                      )}
                      {p.despesas > 0 && (
                        <div
                          className="h-2 rounded-full bg-red-500/60"
                          style={{ width: `${Math.round((p.despesas / maxVal) * 100)}%`, minWidth: 2 }}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-slate-500 mt-3">
        Considera títulos com status Pendente e Vencido. Títulos pagos refletem no saldo atual do mês.
      </p>
    </div>
  );
}
