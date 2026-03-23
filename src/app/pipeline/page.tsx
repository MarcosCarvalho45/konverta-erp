"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { fmt, fmtDate } from "@/lib/utils";
import {
  Plus, X, Loader2, ChevronRight, DollarSign, User, Calendar,
  TrendingUp, Target, Trophy, AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";

type Negocio = {
  id: string;
  empresaId: string | null;
  empresaNome: string;
  contatoId: string | null;
  contatoNome: string;
  titulo: string;
  produto: string | null;
  valor: number | null;
  responsavel: string;
  status: string;
  dataFechamentoPrevista: string | null;
  observacao: string | null;
  createdAt: string;
  updatedAt: string;
};

type Empresa = { id: string; nome: string };
type Contato = { id: string; nome: string; empresaId: string | null; cargo: string | null };

const ESTAGIOS = [
  { key: "Lead",        label: "Lead",        cor: "#64748b", icon: Target },
  { key: "Qualificado", label: "Qualificado", cor: "#3b82f6", icon: TrendingUp },
  { key: "Proposta",    label: "Proposta",    cor: "#f59e0b", icon: ChevronRight },
  { key: "Negociação",  label: "Negociação",  cor: "#f26522", icon: AlertCircle },
  { key: "Ganho",       label: "Ganho",       cor: "#10b981", icon: Trophy },
  { key: "Perdido",     label: "Perdido",     cor: "#ef4444", icon: X },
] as const;

type Estagio = typeof ESTAGIOS[number]["key"];

const FORM_VAZIO = {
  empresaId: "", empresaNome: "", contatoId: "", contatoNome: "",
  titulo: "", produto: "", valor: "", responsavel: "",
  status: "Lead" as Estagio, dataFechamentoPrevista: "", observacao: "",
};

export default function Pipeline() {
  const router = useRouter();
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [contatos, setContatos] = useState<Contato[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [movendo, setMovendo] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/crm/negocios");
      if (!r.ok) return;
      const json = await r.json() as { items: Negocio[] };
      setNegocios(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    fetch("/api/crm/empresas?")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { items: Empresa[] } | null) => { if (d) setEmpresas(d.items ?? []); })
      .catch(() => null);
    fetch("/api/crm/contatos?")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { items: Contato[] } | null) => { if (d) setContatos(d.items ?? []); })
      .catch(() => null);
  }, []);

  function setField(k: keyof typeof form, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const contatosFiltrados = form.empresaId
    ? contatos.filter((c) => c.empresaId === form.empresaId)
    : contatos;

  function onEmpresaChange(id: string) {
    const emp = empresas.find((e) => e.id === id);
    setForm((f) => ({ ...f, empresaId: id, empresaNome: emp?.nome ?? "", contatoId: "", contatoNome: "" }));
  }

  function onContatoChange(id: string) {
    const c = contatos.find((c) => c.id === id);
    setForm((f) => ({ ...f, contatoId: id, contatoNome: c?.nome ?? "" }));
  }

  async function criarNegocio() {
    if (!form.empresaId || !form.contatoId || !form.titulo || !form.responsavel) {
      setErro("Empresa, contato, título e responsável são obrigatórios");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const r = await fetch("/api/crm/negocios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          valor: form.valor ? Number(form.valor) : undefined,
        }),
      });
      if (!r.ok) { setErro("Erro ao criar negócio"); return; }
      await carregar();
      setForm(FORM_VAZIO);
      setShowForm(false);
    } finally {
      setSalvando(false);
    }
  }

  async function moverEstagio(id: string, novoStatus: Estagio) {
    setMovendo(id);
    try {
      await fetch("/api/crm/negocios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: novoStatus }),
      });
      setNegocios((prev) => prev.map((n) => n.id === id ? { ...n, status: novoStatus } : n));
    } finally {
      setMovendo(null);
    }
  }

  async function excluir(id: string) {
    await fetch(`/api/crm/negocios?id=${id}`, { method: "DELETE" });
    setNegocios((prev) => prev.filter((n) => n.id !== id));
  }

  // Drag and drop
  function onDragStart(id: string) { setDragging(id); }
  function onDragEnd() { setDragging(null); }
  function onDrop(estagio: Estagio) {
    if (!dragging) return;
    const negocio = negocios.find((n) => n.id === dragging);
    if (negocio && negocio.status !== estagio) moverEstagio(dragging, estagio);
    setDragging(null);
  }

  // Totais por estágio
  const porEstagio = (key: string) => negocios.filter((n) => n.status === key);
  const valorEstagio = (key: string) => porEstagio(key).reduce((s, n) => s + (n.valor ?? 0), 0);
  const totalGanho = valorEstagio("Ganho");
  const totalPipeline = negocios
    .filter((n) => !["Ganho", "Perdido"].includes(n.status))
    .reduce((s, n) => s + (n.valor ?? 0), 0);

  return (
    <div className="flex-1 flex flex-col overflow-hidden" style={{ backgroundColor: "var(--bg-base)" }}>
      <div className="p-6 pb-4 shrink-0">
        <PageHeader title="Pipeline de Vendas" description="Acompanhe oportunidades por estágio" />

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="rounded-xl p-3" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs text-slate-400">Total no Pipeline</p>
            <p className="text-lg font-bold text-slate-100">{fmt(totalPipeline)}</p>
          </div>
          <div className="rounded-xl p-3" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs text-emerald-400">Ganhos</p>
            <p className="text-lg font-bold text-emerald-400">{fmt(totalGanho)}</p>
          </div>
          <div className="rounded-xl p-3" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs text-slate-400">Negócios ativos</p>
            <p className="text-lg font-bold text-slate-100">
              {negocios.filter((n) => !["Ganho", "Perdido"].includes(n.status)).length}
            </p>
          </div>
          <div className="rounded-xl p-3" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs text-slate-400">Taxa de conversão</p>
            <p className="text-lg font-bold text-slate-100">
              {negocios.length > 0
                ? Math.round((porEstagio("Ganho").length / negocios.length) * 100)
                : 0}%
            </p>
          </div>
        </div>

        {/* Botão novo negócio */}
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
        >
          <Plus size={16} />
          Novo Negócio
        </button>
      </div>

      {/* Modal novo negócio */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-lg rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">Novo Negócio</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Empresa *</label>
                  <select value={form.empresaId} onChange={(e) => onEmpresaChange(e.target.value)}>
                    <option value="">— Selecione —</option>
                    {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block mb-1">Contato *</label>
                  <select value={form.contatoId} onChange={(e) => onContatoChange(e.target.value)} disabled={!form.empresaId && contatosFiltrados.length === 0}>
                    <option value="">— Selecione —</option>
                    {contatosFiltrados.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}{c.cargo ? ` (${c.cargo})` : ""}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1">Título do negócio *</label>
                <input type="text" value={form.titulo} onChange={(e) => setField("titulo", e.target.value)} placeholder="Ex: Plano Anual Premium" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Produto / Serviço</label>
                  <input type="text" value={form.produto} onChange={(e) => setField("produto", e.target.value)} placeholder="Ex: Plano Básico" />
                </div>
                <div>
                  <label className="block mb-1">Valor (R$)</label>
                  <input type="number" min="0" step="0.01" value={form.valor} onChange={(e) => setField("valor", e.target.value)} placeholder="0,00" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Responsável *</label>
                  <input type="text" value={form.responsavel} onChange={(e) => setField("responsavel", e.target.value)} placeholder="Nome do vendedor" />
                </div>
                <div>
                  <label className="block mb-1">Estágio</label>
                  <select value={form.status} onChange={(e) => setField("status", e.target.value as Estagio)}>
                    {ESTAGIOS.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1">Previsão de fechamento</label>
                <input type="date" value={form.dataFechamentoPrevista} onChange={(e) => setField("dataFechamentoPrevista", e.target.value)} />
              </div>

              <div>
                <label className="block mb-1">Observação</label>
                <textarea value={form.observacao} onChange={(e) => setField("observacao", e.target.value)} rows={2} placeholder="Contexto, próximos passos..." />
              </div>

              {erro && <p className="text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">{erro}</p>}

              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={criarNegocio}
                  disabled={salvando || !form.empresaId || !form.contatoId || !form.titulo || !form.responsavel}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Criar Negócio
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kanban */}
      {loading ? (
        <div className="flex items-center justify-center flex-1 text-slate-500 text-sm">Carregando...</div>
      ) : (
        <div className="flex-1 overflow-x-auto px-6 pb-6">
          <div className="flex gap-4 h-full" style={{ minWidth: `${ESTAGIOS.length * 280}px` }}>
            {ESTAGIOS.map((estagio) => {
              const cards = porEstagio(estagio.key);
              const total = valorEstagio(estagio.key);
              return (
                <div
                  key={estagio.key}
                  className="flex flex-col rounded-xl flex-shrink-0 overflow-hidden"
                  style={{ width: 272, backgroundColor: "var(--bg-card)", border: `1px solid ${estagio.cor}33` }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(estagio.key as Estagio)}
                >
                  {/* Header coluna */}
                  <div className="px-3 py-3 flex items-center gap-2 border-b" style={{ borderColor: `${estagio.cor}33`, borderTop: `3px solid ${estagio.cor}` }}>
                    <estagio.icon size={14} style={{ color: estagio.cor }} />
                    <span className="text-sm font-semibold text-slate-200 flex-1">{estagio.label}</span>
                    <span className="text-xs font-medium px-1.5 py-0.5 rounded-full" style={{ color: estagio.cor, backgroundColor: `${estagio.cor}18` }}>
                      {cards.length}
                    </span>
                  </div>
                  {total > 0 && (
                    <div className="px-3 py-1.5 border-b" style={{ borderColor: "var(--border)" }}>
                      <p className="text-xs font-medium" style={{ color: estagio.cor }}>{fmt(total)}</p>
                    </div>
                  )}

                  {/* Cards */}
                  <div className="flex flex-col gap-2 p-3 flex-1 overflow-y-auto">
                    {cards.length === 0 && (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-600 italic py-8">
                        Solte aqui
                      </div>
                    )}
                    {cards.map((n) => (
                      <div
                        key={n.id}
                        draggable
                        onDragStart={() => onDragStart(n.id)}
                        onDragEnd={onDragEnd}
                        className="rounded-xl p-3 cursor-grab active:cursor-grabbing transition-all"
                        style={{
                          backgroundColor: "var(--bg-base)",
                          border: "1px solid var(--border)",
                          opacity: dragging === n.id ? 0.5 : 1,
                        }}
                      >
                        {/* Empresa / Contato */}
                        <p className="text-xs font-medium mb-0.5" style={{ color: estagio.cor }}>{n.empresaNome}</p>
                        <p className="text-xs text-slate-500 mb-0.5">{n.contatoNome}</p>
                        <p className="text-sm font-semibold text-slate-200 leading-snug mb-2">{n.titulo}</p>

                        {n.produto && (
                          <p className="text-xs text-slate-500 mb-2">{n.produto}</p>
                        )}

                        <div className="flex flex-col gap-1">
                          {n.valor != null && n.valor > 0 && (
                            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                              <DollarSign size={11} />
                              {fmt(n.valor)}
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <User size={11} />
                            {n.responsavel}
                          </div>
                          {n.dataFechamentoPrevista && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Calendar size={11} />
                              {fmtDate(n.dataFechamentoPrevista)}
                            </div>
                          )}
                        </div>

                        {/* Ações */}
                        <div className="flex gap-1 mt-3 flex-wrap">
                          {ESTAGIOS.filter((e) => e.key !== estagio.key && !["Ganho", "Perdido"].includes(e.key)).slice(0, 2).map((e) => (
                            <button
                              key={e.key}
                              onClick={() => moverEstagio(n.id, e.key as Estagio)}
                              disabled={movendo === n.id}
                              className="text-xs px-2 py-0.5 rounded-full transition-colors"
                              style={{ color: e.cor, backgroundColor: `${e.cor}18`, border: `1px solid ${e.cor}33` }}
                            >
                              {movendo === n.id ? "..." : `→ ${e.label}`}
                            </button>
                          ))}
                          {estagio.key !== "Ganho" && (
                            <button
                              onClick={() => moverEstagio(n.id, "Ganho")}
                              disabled={movendo === n.id}
                              className="text-xs px-2 py-0.5 rounded-full transition-colors"
                              style={{ color: "#10b981", backgroundColor: "#10b98118", border: "1px solid #10b98133" }}
                            >
                              ✓ Ganho
                            </button>
                          )}
                          {estagio.key !== "Perdido" && (
                            <button
                              onClick={() => moverEstagio(n.id, "Perdido")}
                              disabled={movendo === n.id}
                              className="text-xs px-2 py-0.5 rounded-full transition-colors"
                              style={{ color: "#ef4444", backgroundColor: "#ef444418", border: "1px solid #ef444433" }}
                            >
                              ✗ Perdido
                            </button>
                          )}
                        </div>

                        <div className="flex gap-1 mt-2">
                          <button
                            onClick={() => router.push(`/orcamentos?cliente=${encodeURIComponent(n.empresaNome)}`)}
                            className="text-xs text-slate-500 hover:text-orange-400 transition-colors"
                          >
                            + Orçamento
                          </button>
                          <span className="text-slate-700">·</span>
                          <button
                            onClick={() => excluir(n.id)}
                            className="text-xs text-slate-500 hover:text-red-400 transition-colors"
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
