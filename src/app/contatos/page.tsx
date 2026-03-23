"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import {
  UserPlus, Plus, X, Loader2, Mail, Phone, Building2, Pencil, Trash2,
} from "lucide-react";

type Contato = {
  id: string;
  empresaId: string | null;
  empresaNome: string | null;
  nome: string;
  cargo: string | null;
  email: string | null;
  telefone: string | null;
  cpf: string | null;
  observacao: string | null;
  createdAt: string;
};

type Empresa = { id: string; nome: string };

const FORM_VAZIO = {
  empresaId: "", empresaNome: "", nome: "",
  cargo: "", email: "", telefone: "", cpf: "", observacao: "",
};

export default function Contatos() {
  const [contatos, setContatos] = useState<Contato[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [empresaFiltro, setEmpresaFiltro] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Contato | null>(null);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (busca) params.set("busca", busca);
      if (empresaFiltro) params.set("empresaId", empresaFiltro);
      const r = await fetch(`/api/crm/contatos?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Contato[] };
      setContatos(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [busca, empresaFiltro]);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    fetch("/api/crm/empresas?")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { items: Empresa[] } | null) => { if (d) setEmpresas(d.items ?? []); })
      .catch(() => null);
  }, []);

  function abrirNovo() {
    setEditando(null);
    setForm(FORM_VAZIO);
    setErro(null);
    setShowForm(true);
  }

  function abrirEditar(c: Contato) {
    setEditando(c);
    setForm({
      empresaId: c.empresaId ?? "", empresaNome: c.empresaNome ?? "",
      nome: c.nome, cargo: c.cargo ?? "", email: c.email ?? "",
      telefone: c.telefone ?? "", cpf: c.cpf ?? "", observacao: c.observacao ?? "",
    });
    setErro(null);
    setShowForm(true);
  }

  function onEmpresaChange(id: string) {
    const emp = empresas.find((e) => e.id === id);
    setForm((f) => ({ ...f, empresaId: id, empresaNome: emp?.nome ?? "" }));
  }

  async function salvar() {
    if (!form.nome.trim()) { setErro("Nome é obrigatório"); return; }
    setSalvando(true);
    setErro(null);
    try {
      const payload = {
        ...form,
        empresaId: form.empresaId || undefined,
        empresaNome: form.empresaNome || undefined,
      };
      const r = await fetch("/api/crm/contatos", {
        method: editando ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editando ? { id: editando.id, ...payload } : payload),
      });
      const json = await r.json() as { error?: string };
      if (!r.ok) { setErro(json.error ? String(json.error) : "Erro ao salvar"); return; }
      setShowForm(false);
      await carregar();
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(id: string) {
    if (!confirm("Excluir este contato?")) return;
    await fetch(`/api/crm/contatos?id=${id}`, { method: "DELETE" });
    setContatos((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Contatos" description="Pessoas vinculadas às empresas" />

      {/* Filtros */}
      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <input
          type="text"
          placeholder="Buscar por nome, e-mail ou empresa..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="text-sm flex-1 min-w-48 max-w-sm"
        />
        <select
          value={empresaFiltro}
          onChange={(e) => setEmpresaFiltro(e.target.value)}
          className="text-sm"
        >
          <option value="">Todas as empresas</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>{e.nome}</option>
          ))}
        </select>
        <button
          onClick={abrirNovo}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
        >
          <Plus size={15} /> Novo Contato
        </button>
      </div>

      {!loading && (
        <p className="text-xs text-slate-500 mb-4">{contatos.length} {contatos.length === 1 ? "contato" : "contatos"}</p>
      )}

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && contatos.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <UserPlus size={40} className="opacity-20" />
          <p className="text-sm">Nenhum contato cadastrado ainda.</p>
          <button onClick={abrirNovo} className="text-sm text-orange-400 hover:underline">Cadastrar primeiro contato</button>
        </div>
      )}

      {/* Lista */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {contatos.map((c) => (
          <div key={c.id} className="rounded-xl border p-4" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            <div className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg, #7c3aed, #a78bfa)" }}
              >
                {c.nome.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-200 truncate">{c.nome}</p>
                {c.cargo && <p className="text-xs text-slate-400">{c.cargo}</p>}
                {c.empresaNome && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Building2 size={11} className="text-blue-400 shrink-0" />
                    <p className="text-xs text-blue-400 truncate">{c.empresaNome}</p>
                  </div>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => abrirEditar(c)} className="p-1 text-slate-500 hover:text-slate-200 transition-colors"><Pencil size={13} /></button>
                <button onClick={() => excluir(c.id)} className="p-1 text-slate-500 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
              </div>
            </div>

            <div className="flex flex-col gap-1 mt-3">
              {c.email && (
                <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors truncate">
                  <Mail size={12} />{c.email}
                </a>
              )}
              {c.telefone && (
                <a href={`tel:${c.telefone}`} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors">
                  <Phone size={12} />{c.telefone}
                </a>
              )}
            </div>

            {c.observacao && (
              <p className="text-xs text-slate-500 mt-2 italic line-clamp-2">{c.observacao}</p>
            )}
          </div>
        ))}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-md rounded-2xl p-6 overflow-y-auto max-h-[90vh]" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">{editando ? "Editar Contato" : "Novo Contato"}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200"><X size={18} /></button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Nome *</label>
                <input type="text" value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} placeholder="Nome completo" />
              </div>

              <div>
                <label className="block mb-1">Empresa</label>
                <select value={form.empresaId} onChange={(e) => onEmpresaChange(e.target.value)}>
                  <option value="">— Sem empresa —</option>
                  {empresas.map((e) => (
                    <option key={e.id} value={e.id}>{e.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1">Cargo</label>
                <input type="text" value={form.cargo} onChange={(e) => setForm((f) => ({ ...f, cargo: e.target.value }))} placeholder="Ex: Diretor Financeiro" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">E-mail</label>
                  <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="email@empresa.com" />
                </div>
                <div>
                  <label className="block mb-1">Telefone</label>
                  <input type="text" value={form.telefone} onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))} placeholder="(00) 00000-0000" />
                </div>
              </div>

              <div>
                <label className="block mb-1">CPF</label>
                <input type="text" value={form.cpf} onChange={(e) => setForm((f) => ({ ...f, cpf: e.target.value }))} placeholder="000.000.000-00" />
              </div>

              <div>
                <label className="block mb-1">Observação</label>
                <textarea value={form.observacao} onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))} rows={2} placeholder="Informações adicionais..." />
              </div>

              {erro && <p className="text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">{erro}</p>}

              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={salvar}
                  disabled={salvando || !form.nome.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  {editando ? "Salvar alterações" : "Cadastrar contato"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
