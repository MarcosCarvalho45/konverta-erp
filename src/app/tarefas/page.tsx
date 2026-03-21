"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { fmt, fmtDate } from "@/lib/utils";
import { Plus, Loader2, CheckSquare } from "lucide-react";

type Tarefa = {
  id: string;
  titulo: string;
  descricao: string | null;
  prioridade: string;
  status: string;
  responsavelId: string | null;
  responsavelNome: string | null;
  prazo: string | null;
  criadoPorId: string;
  createdAt: string;
};

type Usuario = { id: string; name: string };

const PRIORIDADE_COLOR: Record<string, string> = {
  Urgente: "bg-red-900/50 text-red-300 border border-red-800/60",
  Alta: "bg-orange-900/50 text-orange-300 border border-orange-800/60",
  Normal: "bg-blue-900/50 text-blue-300 border border-blue-800/60",
  Baixa: "bg-slate-800 text-slate-400 border border-slate-700",
};

const STATUS_COLS = ["Pendente", "Em andamento", "Concluída", "Cancelada"] as const;

export default function Tarefas() {
  const [data, setData] = useState<Tarefa[]>([]);
  const [loading, setLoading] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({ titulo: "", descricao: "", prioridade: "Normal", responsavelId: "", prazo: "" });

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/tarefas");
      const json = await r.json() as { items: Tarefa[] };
      setData(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    buscar();
    fetch("/api/admin/usuarios")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { usuarios: Usuario[] } | null) => { if (d) setUsuarios(d.usuarios); })
      .catch(() => null);
  }, [buscar]);

  async function salvar() {
    setSalvando(true);
    try {
      const r = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, responsavelId: form.responsavelId || undefined, prazo: form.prazo || undefined }),
      });
      if (r.ok) { setShowForm(false); setForm({ titulo: "", descricao: "", prioridade: "Normal", responsavelId: "", prazo: "" }); buscar(); }
    } finally {
      setSalvando(false);
    }
  }

  async function mudarStatus(id: string, status: string) {
    await fetch("/api/tarefas", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    setData((prev) => prev.map((t) => t.id === id ? { ...t, status } : t));
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Tarefas"
        description="Gestão de tarefas internas"
        actions={
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700">
            <Plus size={15} /> Nova Tarefa
          </button>
        }
      />

      {showForm && (
        <div className="mb-6 rounded-xl p-5 border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Nova Tarefa</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2"><label className="text-xs text-slate-400 mb-1 block">Título *</label><input type="text" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Descreva a tarefa" /></div>
            <div className="sm:col-span-2"><label className="text-xs text-slate-400 mb-1 block">Descrição</label><textarea rows={2} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="resize-none" placeholder="Detalhes opcionais..." /></div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Prioridade</label>
              <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })}>
                {["Baixa", "Normal", "Alta", "Urgente"].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Responsável</label>
              <select value={form.responsavelId} onChange={(e) => setForm({ ...form, responsavelId: e.target.value })}>
                <option value="">Nenhum</option>
                {usuarios.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div><label className="text-xs text-slate-400 mb-1 block">Prazo</label><input type="date" value={form.prazo} onChange={(e) => setForm({ ...form, prazo: e.target.value })} /></div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={salvar} disabled={salvando || !form.titulo} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50">
              {salvando && <Loader2 size={14} className="animate-spin" />} Salvar
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700">Cancelar</button>
          </div>
        </div>
      )}

      {/* Kanban */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-slate-600" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUS_COLS.map((col) => {
            const tarefas = data.filter((t) => t.status === col);
            return (
              <div key={col} className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1 mb-1">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{col}</p>
                  <span className="text-xs text-slate-600">{tarefas.length}</span>
                </div>
                {tarefas.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-700/50 py-8 text-center">
                    <CheckSquare size={20} className="mx-auto text-slate-700 mb-1" />
                    <p className="text-xs text-slate-700">Nenhuma</p>
                  </div>
                )}
                {tarefas.map((t) => (
                  <div key={t.id} className="rounded-xl p-3 border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="text-sm font-medium text-slate-200 leading-tight">{t.titulo}</p>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium shrink-0 ${PRIORIDADE_COLOR[t.prioridade]}`}>
                        {t.prioridade}
                      </span>
                    </div>
                    {t.descricao && <p className="text-xs text-slate-500 mb-2 line-clamp-2">{t.descricao}</p>}
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-slate-600">
                        {t.responsavelNome && <span>{t.responsavelNome}</span>}
                        {t.prazo && <span className="ml-2">{fmtDate(t.prazo)}</span>}
                      </div>
                      <select
                        value={t.status}
                        onChange={(e) => mudarStatus(t.id, e.target.value)}
                        className="text-xs py-0.5 px-1.5 rounded"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {STATUS_COLS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
