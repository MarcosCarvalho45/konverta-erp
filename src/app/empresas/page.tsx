"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import {
  Building2, Plus, X, Loader2, ChevronDown, ChevronUp,
  Mail, Phone, Globe, MapPin, Users, Briefcase, Pencil, Trash2,
} from "lucide-react";

type Empresa = {
  id: string;
  nome: string;
  cnpj: string | null;
  segmento: string | null;
  site: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
  observacao: string | null;
  totalContatos: number;
  totalNegocios: number;
  createdAt: string;
};

const FORM_VAZIO = {
  nome: "", cnpj: "", segmento: "", site: "",
  telefone: "", email: "", endereco: "", cidade: "", estado: "", observacao: "",
};

export default function Empresas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Empresa | null>(null);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (busca) params.set("busca", busca);
      const r = await fetch(`/api/crm/empresas?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Empresa[] };
      setEmpresas(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [busca]);

  useEffect(() => { carregar(); }, [carregar]);

  function abrirNovo() {
    setEditando(null);
    setForm(FORM_VAZIO);
    setErro(null);
    setShowForm(true);
  }

  function abrirEditar(e: Empresa) {
    setEditando(e);
    setForm({
      nome: e.nome, cnpj: e.cnpj ?? "", segmento: e.segmento ?? "",
      site: e.site ?? "", telefone: e.telefone ?? "", email: e.email ?? "",
      endereco: e.endereco ?? "", cidade: e.cidade ?? "", estado: e.estado ?? "",
      observacao: e.observacao ?? "",
    });
    setErro(null);
    setShowForm(true);
  }

  async function salvar() {
    if (!form.nome.trim()) { setErro("Nome é obrigatório"); return; }
    setSalvando(true);
    setErro(null);
    try {
      const r = await fetch("/api/crm/empresas", {
        method: editando ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editando ? { id: editando.id, ...form } : form),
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
    if (!confirm("Excluir esta empresa?")) return;
    await fetch(`/api/crm/empresas?id=${id}`, { method: "DELETE" });
    setEmpresas((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Empresas" description="Cadastro de empresas clientes e parceiras" />

      {/* Barra de ações */}
      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <input
          type="text"
          placeholder="Buscar empresa ou CNPJ..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="text-sm flex-1 min-w-48 max-w-sm"
        />
        <button
          onClick={abrirNovo}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
        >
          <Plus size={15} /> Nova Empresa
        </button>
      </div>

      {!loading && (
        <p className="text-xs text-slate-500 mb-4">{empresas.length} {empresas.length === 1 ? "empresa" : "empresas"}</p>
      )}

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && empresas.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <Building2 size={40} className="opacity-20" />
          <p className="text-sm">Nenhuma empresa cadastrada ainda.</p>
          <button onClick={abrirNovo} className="text-sm text-orange-400 hover:underline">Cadastrar primeira empresa</button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {empresas.map((e) => (
          <div key={e.id} className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            {/* Header */}
            <div className="flex items-center gap-4 px-5 py-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg, #1e3a5f, #2563eb)" }}
              >
                {e.nome.charAt(0).toUpperCase()}
              </div>

              <button className="flex-1 min-w-0 text-left" onClick={() => setExpanded(expanded === e.id ? null : e.id)}>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-slate-200">{e.nome}</p>
                  {e.segmento && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full text-blue-400" style={{ backgroundColor: "#3b82f618", border: "1px solid #3b82f633" }}>
                      {e.segmento}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5 flex-wrap text-xs text-slate-500">
                  {e.cnpj && <span>{e.cnpj}</span>}
                  {e.cidade && <span>{e.cidade}{e.estado ? `/${e.estado}` : ""}</span>}
                  <span className="flex items-center gap-1"><Users size={11} />{e.totalContatos} contatos</span>
                  <span className="flex items-center gap-1"><Briefcase size={11} />{e.totalNegocios} negócios</span>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => abrirEditar(e)} className="p-1.5 text-slate-500 hover:text-slate-200 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => excluir(e.id)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
                <button onClick={() => setExpanded(expanded === e.id ? null : e.id)} className="p-1.5 text-slate-500">
                  {expanded === e.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              </div>
            </div>

            {/* Detalhes */}
            {expanded === e.id && (
              <div className="px-5 pb-5 border-t pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3" style={{ borderColor: "var(--border)" }}>
                {e.email && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    <a href={`mailto:${e.email}`} className="text-slate-300 hover:text-orange-400 truncate transition-colors">{e.email}</a>
                  </div>
                )}
                {e.telefone && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    <a href={`tel:${e.telefone}`} className="text-slate-300 hover:text-orange-400 truncate transition-colors">{e.telefone}</a>
                  </div>
                )}
                {e.site && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                    <Globe size={13} className="text-slate-400 shrink-0" />
                    <a href={e.site} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-orange-400 truncate transition-colors">{e.site}</a>
                  </div>
                )}
                {(e.endereco || e.cidade) && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm col-span-2" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    <span className="text-slate-300 truncate">{[e.endereco, e.cidade, e.estado].filter(Boolean).join(", ")}</span>
                  </div>
                )}
                {e.observacao && (
                  <div className="col-span-full px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                    <p className="text-xs text-slate-500 mb-1">Observação</p>
                    <p className="text-slate-300">{e.observacao}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-lg rounded-2xl p-6 overflow-y-auto max-h-[90vh]" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">{editando ? "Editar Empresa" : "Nova Empresa"}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200"><X size={18} /></button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Nome da empresa *</label>
                <input type="text" value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} placeholder="Razão social ou nome fantasia" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">CNPJ</label>
                  <input type="text" value={form.cnpj} onChange={(e) => setForm((f) => ({ ...f, cnpj: e.target.value }))} placeholder="00.000.000/0001-00" />
                </div>
                <div>
                  <label className="block mb-1">Segmento</label>
                  <input type="text" value={form.segmento} onChange={(e) => setForm((f) => ({ ...f, segmento: e.target.value }))} placeholder="Ex: Saúde, Tecnologia" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">E-mail</label>
                  <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="contato@empresa.com" />
                </div>
                <div>
                  <label className="block mb-1">Telefone</label>
                  <input type="text" value={form.telefone} onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))} placeholder="(00) 00000-0000" />
                </div>
              </div>

              <div>
                <label className="block mb-1">Site</label>
                <input type="text" value={form.site} onChange={(e) => setForm((f) => ({ ...f, site: e.target.value }))} placeholder="https://empresa.com.br" />
              </div>

              <div>
                <label className="block mb-1">Endereço</label>
                <input type="text" value={form.endereco} onChange={(e) => setForm((f) => ({ ...f, endereco: e.target.value }))} placeholder="Rua, número, bairro" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Cidade</label>
                  <input type="text" value={form.cidade} onChange={(e) => setForm((f) => ({ ...f, cidade: e.target.value }))} placeholder="Teresina" />
                </div>
                <div>
                  <label className="block mb-1">Estado</label>
                  <input type="text" value={form.estado} onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))} placeholder="PI" maxLength={2} />
                </div>
              </div>

              <div>
                <label className="block mb-1">Observação</label>
                <textarea value={form.observacao} onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))} rows={2} placeholder="Informações relevantes..." />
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
                  {editando ? "Salvar alterações" : "Cadastrar empresa"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
