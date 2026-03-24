"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { LogIn, Plus, X, Loader2, Trash2, Clock, Users } from "lucide-react";

type Entrada = {
  id: string;
  clienteNome: string;
  clienteDoc: string | null;
  tipo: string;
  atendente: string | null;
  observacao: string | null;
  createdAt: string;
};

const TIPOS = ["Visita", "Avaliação", "Consulta", "Treino", "Retorno", "Outro"];

const TIPO_COR: Record<string, string> = {
  Visita: "#64748b",
  Avaliação: "#3b82f6",
  Consulta: "#8b5cf6",
  Treino: "#10b981",
  Retorno: "#f59e0b",
  Outro: "#94a3b8",
};

const FORM_VAZIO = { clienteNome: "", clienteDoc: "", tipo: "Visita", atendente: "", observacao: "" };

export default function Entradas() {
  const [entradas, setEntradas] = useState<Entrada[]>([]);
  const [totalHoje, setTotalHoje] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [dataFiltro, setDataFiltro] = useState(new Date().toISOString().split("T")[0]);
  const [busca, setBusca] = useState("");

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dataFiltro) params.set("data", dataFiltro);
      if (busca) params.set("busca", busca);
      const r = await fetch(`/api/entradas?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Entrada[]; totalHoje: number };
      setEntradas(json.items ?? []);
      setTotalHoje(json.totalHoje ?? 0);
    } finally {
      setLoading(false);
    }
  }, [dataFiltro, busca]);

  useEffect(() => { carregar(); }, [carregar]);

  async function registrar() {
    if (!form.clienteNome.trim()) return;
    setSalvando(true);
    try {
      const r = await fetch("/api/entradas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          clienteDoc: form.clienteDoc || undefined,
          atendente: form.atendente || undefined,
          observacao: form.observacao || undefined,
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

  async function excluir(id: string) {
    if (!confirm("Remover esta entrada?")) return;
    await fetch(`/api/entradas?id=${id}`, { method: "DELETE" });
    setEntradas((prev) => prev.filter((e) => e.id !== id));
    setTotalHoje((t) => Math.max(0, t - 1));
  }

  function fmtHora(iso: string) {
    return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Entradas" description="Registro de entrada de clientes na unidade" />

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl p-4" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <p className="text-xs text-slate-400">Entradas hoje</p>
          <p className="text-2xl font-bold text-orange-400">{totalHoje}</p>
        </div>
        {TIPOS.slice(0, 3).map((tipo) => (
          <div key={tipo} className="rounded-xl p-4" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs text-slate-400">{tipo}</p>
            <p className="text-2xl font-bold" style={{ color: TIPO_COR[tipo] }}>
              {entradas.filter((e) => e.tipo === tipo).length}
            </p>
          </div>
        ))}
      </div>

      {/* Filtros + Registrar */}
      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <input type="date" value={dataFiltro} onChange={(e) => setDataFiltro(e.target.value)} className="text-sm" />
        <input type="text" placeholder="Buscar cliente..." value={busca} onChange={(e) => setBusca(e.target.value)} className="text-sm flex-1 min-w-40 max-w-xs" />
        <button
          onClick={() => { setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors ml-auto"
        >
          <Plus size={15} /> Registrar Entrada
        </button>
      </div>

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && entradas.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <LogIn size={40} className="opacity-20" />
          <p className="text-sm">Nenhuma entrada registrada para este dia.</p>
        </div>
      )}

      {/* Lista */}
      <div className="flex flex-col gap-2">
        {entradas.map((e) => (
          <div key={e.id} className="flex items-center gap-4 px-5 py-3 rounded-xl border" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-bold text-white"
              style={{ backgroundColor: TIPO_COR[e.tipo] ?? "#64748b" }}>
              <Users size={15} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-slate-200">{e.clienteNome}</p>
                <span className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                  style={{ color: TIPO_COR[e.tipo] ?? "#94a3b8", backgroundColor: `${TIPO_COR[e.tipo] ?? "#64748b"}20`, border: `1px solid ${TIPO_COR[e.tipo] ?? "#64748b"}33` }}>
                  {e.tipo}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500 flex-wrap">
                {e.clienteDoc && <span>{e.clienteDoc}</span>}
                {e.atendente && <span>Atendente: {e.atendente}</span>}
                {e.observacao && <span className="italic">{e.observacao}</span>}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Clock size={12} />
                {fmtHora(e.createdAt)}
              </div>
              <button onClick={() => excluir(e.id)} className="p-1.5 text-slate-600 hover:text-red-400 transition-colors">
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">Registrar Entrada</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200"><X size={18} /></button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Nome do cliente *</label>
                <input type="text" value={form.clienteNome} onChange={(e) => setForm((f) => ({ ...f, clienteNome: e.target.value }))} placeholder="Nome completo" autoFocus />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">CPF / Documento</label>
                  <input type="text" value={form.clienteDoc} onChange={(e) => setForm((f) => ({ ...f, clienteDoc: e.target.value }))} placeholder="000.000.000-00" />
                </div>
                <div>
                  <label className="block mb-1">Tipo</label>
                  <select value={form.tipo} onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value }))}>
                    {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1">Atendente</label>
                <input type="text" value={form.atendente} onChange={(e) => setForm((f) => ({ ...f, atendente: e.target.value }))} placeholder="Nome de quem recebeu" />
              </div>

              <div>
                <label className="block mb-1">Observação</label>
                <input type="text" value={form.observacao} onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))} placeholder="Motivo, observações..." />
              </div>

              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={registrar}
                  disabled={salvando || !form.clienteNome.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Registrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
