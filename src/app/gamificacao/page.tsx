"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Trophy, Plus, X, Loader2, Star, TrendingUp, Users, Trash2, Medal } from "lucide-react";

type RankItem = {
  nome: string;
  doc: string | null;
  categoria: string;
  total: number;
  historico: PontoItem[];
};

type PontoItem = {
  id: string;
  nome: string;
  categoria: string;
  pontos: number;
  motivo: string | null;
  mes: number;
  ano: number;
  createdAt: string;
};

const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const FORM_VAZIO = { categoria: "Vendedor" as "Vendedor" | "Cliente", nome: "", doc: "", pontos: "", motivo: "" };

const POSICAO_ICONE = [Trophy, Medal, Star];
const POSICAO_COR = ["#f59e0b", "#94a3b8", "#b45309"];

export default function Gamificacao() {
  const [ranking, setRanking] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [tab, setTab] = useState<"Vendedor" | "Cliente">("Vendedor");
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [ano, setAno] = useState(new Date().getFullYear());

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/gamificacao?mes=${mes}&ano=${ano}`);
      if (!r.ok) return;
      const json = await r.json() as { ranking: RankItem[] };
      setRanking(json.ranking ?? []);
    } finally {
      setLoading(false);
    }
  }, [mes, ano]);

  useEffect(() => { carregar(); }, [carregar]);

  async function adicionarPontos() {
    if (!form.nome.trim() || !form.pontos) return;
    setSalvando(true);
    try {
      const r = await fetch("/api/gamificacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          pontos: Number(form.pontos),
          doc: form.doc || undefined,
          motivo: form.motivo || undefined,
          mes,
          ano,
        }),
      });
      if (!r.ok) return;
      setShowForm(false);
      setForm(FORM_VAZIO);
      await carregar();
    } finally {
      setSalvando(false);
    }
  }

  const rankingFiltrado = ranking.filter((r) => r.categoria === tab);
  const topPontos = rankingFiltrado[0]?.total ?? 1;

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Gamificação" description="Ranking de vendedores e pontuação de clientes" />

      {/* Controles */}
      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <div className="tab-group">
          <button onClick={() => setTab("Vendedor")} className={`tab-btn${tab === "Vendedor" ? " active" : ""}`}>
            <TrendingUp size={14} /> Vendedores
          </button>
          <button onClick={() => setTab("Cliente")} className={`tab-btn${tab === "Cliente" ? " active" : ""}`}>
            <Users size={14} /> Clientes
          </button>
        </div>

        <select value={mes} onChange={(e) => setMes(Number(e.target.value))} className="text-sm">
          {MESES.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
        </select>
        <select value={ano} onChange={(e) => setAno(Number(e.target.value))} className="text-sm">
          {[2024, 2025, 2026, 2027].map((a) => <option key={a} value={a}>{a}</option>)}
        </select>

        <button
          onClick={() => { setForm((f) => ({ ...f, categoria: tab })); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors ml-auto"
        >
          <Plus size={15} /> Adicionar Pontos
        </button>
      </div>

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && rankingFiltrado.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <Trophy size={40} className="opacity-20" />
          <p className="text-sm">Nenhum ponto registrado para {MESES[mes - 1]}/{ano}.</p>
        </div>
      )}

      {/* Pódio top 3 */}
      {rankingFiltrado.length >= 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {rankingFiltrado.slice(0, 3).map((item, idx) => {
            const Icon = POSICAO_ICONE[idx] ?? Star;
            const cor = POSICAO_COR[idx] ?? "#64748b";
            return (
              <div key={item.nome} className="rounded-xl p-5 text-center relative overflow-hidden" style={{ backgroundColor: "var(--bg-card)", border: `2px solid ${cor}44` }}>
                <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: cor }} />
                <Icon size={28} className="mx-auto mb-2" style={{ color: cor }} />
                <p className="text-base font-bold text-slate-100 mb-0.5">{item.nome}</p>
                <p className="text-2xl font-black mb-1" style={{ color: cor }}>{item.total}</p>
                <p className="text-xs text-slate-500">pontos</p>
                <div className="mt-3 w-full rounded-full h-1.5" style={{ backgroundColor: "var(--border)" }}>
                  <div className="h-1.5 rounded-full" style={{ width: `${(item.total / topPontos) * 100}%`, backgroundColor: cor }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ranking completo */}
      {rankingFiltrado.length > 3 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">Ranking completo</p>
          {rankingFiltrado.slice(3).map((item, idx) => (
            <div key={item.nome} className="flex items-center gap-4 px-4 py-3 rounded-xl border" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
              <span className="text-sm font-bold text-slate-500 w-6 text-center">{idx + 4}°</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-200">{item.nome}</p>
                {item.doc && <p className="text-xs text-slate-500">{item.doc}</p>}
              </div>
              <div className="flex items-center gap-1">
                <Star size={13} className="text-yellow-400" />
                <span className="text-sm font-bold text-slate-200">{item.total}</span>
              </div>
              <div className="w-24 rounded-full h-1.5" style={{ backgroundColor: "var(--border)" }}>
                <div className="h-1.5 rounded-full bg-slate-500" style={{ width: `${(item.total / topPontos) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-sm rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">Adicionar Pontos</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200"><X size={18} /></button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Categoria</label>
                <select value={form.categoria} onChange={(e) => setForm((f) => ({ ...f, categoria: e.target.value as "Vendedor" | "Cliente" }))}>
                  <option value="Vendedor">Vendedor</option>
                  <option value="Cliente">Cliente</option>
                </select>
              </div>
              <div>
                <label className="block mb-1">Nome *</label>
                <input type="text" value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} placeholder="Nome do vendedor / cliente" />
              </div>
              <div>
                <label className="block mb-1">CPF / Documento</label>
                <input type="text" value={form.doc} onChange={(e) => setForm((f) => ({ ...f, doc: e.target.value }))} placeholder="Opcional" />
              </div>
              <div>
                <label className="block mb-1">Pontos *</label>
                <input type="number" value={form.pontos} onChange={(e) => setForm((f) => ({ ...f, pontos: e.target.value }))} placeholder="Ex: 10" min={1} />
              </div>
              <div>
                <label className="block mb-1">Motivo</label>
                <input type="text" value={form.motivo} onChange={(e) => setForm((f) => ({ ...f, motivo: e.target.value }))} placeholder="Ex: Venda fechada, Indicação..." />
              </div>

              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={adicionarPontos}
                  disabled={salvando || !form.nome.trim() || !form.pontos}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Adicionar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Suprime aviso de importação não usada
const _Trash2 = Trash2;
void _Trash2;
