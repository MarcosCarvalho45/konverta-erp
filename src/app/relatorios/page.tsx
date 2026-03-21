"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { FilterBar, FilterField, FilterSelect, FilterInput } from "@/components/FilterBar";
import { Badge } from "@/components/Badge";
import { BarChart3, Download, Loader2 } from "lucide-react";
import { fmtDateTime, isoMonthStart, isoToday } from "@/lib/utils";

type Relatorio = {
  id: string;
  tipo: string;
  status: string;
  criadoEm: string;
  arquivoUrl?: string;
  nomeArquivo?: string;
};

const tiposRelatorio = [
  { value: "contabil", label: "Relatório Contábil" },
  { value: "conciliacao_cartoes", label: "Conciliação de Cartões" },
  { value: "transferencias", label: "Transferências entre Contas" },
];

export default function Relatorios() {
  const [tipo, setTipo] = useState("contabil");
  const [dataInicio, setDataInicio] = useState(isoMonthStart());
  const [dataFim, setDataFim] = useState(isoToday());
  const [gerando, setGerando] = useState(false);
  const [historico, setHistorico] = useState<Relatorio[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  async function gerar() {
    setGerando(true);
    setErro(null);
    try {
      const r = await fetch("/api/relatorios/gerar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, dataInicio, dataFim }),
      });
      const json = await r.json() as { relatorioId: string; arquivoUrl?: string; nomeArquivo?: string; status?: string; error?: string };
      if (!r.ok) throw new Error(json.error ?? "Erro ao gerar relatório");
      setHistorico((prev) => [
        {
          id: json.relatorioId,
          tipo: tiposRelatorio.find((t) => t.value === tipo)?.label ?? tipo,
          status: json.status ?? "pronto",
          criadoEm: new Date().toISOString(),
          arquivoUrl: json.arquivoUrl,
          nomeArquivo: json.nomeArquivo,
        },
        ...prev,
      ]);
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Relatórios"
        description="Gere relatórios contábeis e de conciliação"
      />

      <div className="card-dark p-6 mb-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Gerar Novo Relatório</h2>
        <FilterBar>
          <FilterField label="Tipo de relatório">
            <FilterSelect value={tipo} onChange={setTipo} options={tiposRelatorio} />
          </FilterField>
          <FilterField label="Data início">
            <FilterInput type="date" value={dataInicio} onChange={setDataInicio} />
          </FilterField>
          <FilterField label="Data fim">
            <FilterInput type="date" value={dataFim} onChange={setDataFim} />
          </FilterField>
          <div className="flex items-end">
            <button
              onClick={gerar}
              disabled={gerando}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
            >
              {gerando ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <BarChart3 size={16} />
              )}
              {gerando ? "Gerando..." : "Gerar Relatório"}
            </button>
          </div>
        </FilterBar>

        {erro && (
          <div className="mt-3 text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">
            {erro}
          </div>
        )}
      </div>

      {historico.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-3">Histórico</h2>
          <div className="card-dark overflow-hidden">
            {historico.map((rel) => (
              <div
                key={rel.id}
                className="flex items-center justify-between px-4 py-3 border-b border-slate-700/40 last:border-0 hover:bg-slate-700/20 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-slate-200">{rel.tipo}</p>
                  <p className="text-xs text-slate-500">{fmtDateTime(rel.criadoEm)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status={rel.status} />
                  {rel.arquivoUrl && (
                    <a
                      href={rel.arquivoUrl}
                      download={rel.nomeArquivo ?? "relatorio.csv"}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-950/40 transition-colors"
                      title="Baixar CSV"
                    >
                      <Download size={15} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
