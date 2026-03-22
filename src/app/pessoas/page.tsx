"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { fmtDate } from "@/lib/utils";
import {
  Users2, ChevronDown, ChevronUp, Plus, Trash2, Loader2,
  Mail, Phone, FileText, Download, MessageSquare, TrendingUp, X,
} from "lucide-react";
import { useRouter } from "next/navigation";

type Pessoa = {
  id: string;
  nome: string;
  cpfCnpj: string | null;
  tipo: string;
  definicao: string;
  email: string | null;
  telefone: string | null;
  observacao: string | null;
  statusCrm: string;
  syncAt: string;
  totalAnotacoes: number;
};

type Anotacao = {
  id: string;
  pessoaId: string;
  texto: string;
  autor: string;
  createdAt: string;
};

const DEFINICAO_CORES: Record<string, string> = {
  Cliente: "#34d399",
  Fornecedor: "#60a5fa",
  Ambos: "#a78bfa",
};

const STATUS_CRM_CORES: Record<string, string> = {
  Lead: "#64748b",
  Qualificado: "#3b82f6",
  Proposta: "#f59e0b",
  "Negociação": "#f26522",
  Ganho: "#10b981",
  Perdido: "#ef4444",
  "Cliente Ativo": "#34d399",
};

const ESTAGIOS = ["Lead", "Qualificado", "Proposta", "Negociação", "Ganho", "Perdido"] as const;

export default function Pessoas() {
  const router = useRouter();
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [loading, setLoading] = useState(false);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [definicao, setDefinicao] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [anotacoes, setAnotacoes] = useState<Record<string, Anotacao[]>>({});
  const [novaAnotacao, setNovaAnotacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [obsEditing, setObsEditing] = useState<Record<string, string>>({});
  const [showNegocio, setShowNegocio] = useState<Pessoa | null>(null);
  const [formNegocio, setFormNegocio] = useState({ titulo: "", produto: "", valor: "", responsavel: "", dataFechamentoPrevista: "", observacao: "" });
  const [criandoNegocio, setCriandoNegocio] = useState(false);

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (busca) params.set("busca", busca);
      if (tipo) params.set("tipo", tipo);
      if (definicao) params.set("definicao", definicao);
      const r = await fetch(`/api/crm/pessoas?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Pessoa[] };
      setPessoas(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [busca, tipo, definicao]);

  useEffect(() => { buscar(); }, [buscar]);

  async function expandir(id: string) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!anotacoes[id]) {
      const r = await fetch(`/api/crm/pessoas/${id}`);
      const json = await r.json() as { anotacoes: Anotacao[] };
      setAnotacoes((prev) => ({ ...prev, [id]: json.anotacoes }));
    }
    const p = pessoas.find((p) => p.id === id);
    if (p) setObsEditing((prev) => ({ ...prev, [id]: p.observacao ?? "" }));
  }

  async function adicionarAnotacao(pessoaId: string) {
    if (!novaAnotacao.trim()) return;
    setSalvando(true);
    try {
      const r = await fetch(`/api/crm/pessoas/${pessoaId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: novaAnotacao }),
      });
      const json = await r.json() as { anotacao: Anotacao };
      setAnotacoes((prev) => ({ ...prev, [pessoaId]: [json.anotacao, ...(prev[pessoaId] ?? [])] }));
      setPessoas((prev) => prev.map((p) => p.id === pessoaId ? { ...p, totalAnotacoes: p.totalAnotacoes + 1 } : p));
      setNovaAnotacao("");
    } finally {
      setSalvando(false);
    }
  }

  async function removerAnotacao(pessoaId: string, anotacaoId: string) {
    await fetch(`/api/crm/pessoas/${pessoaId}?anotacaoId=${anotacaoId}`, { method: "DELETE" });
    setAnotacoes((prev) => ({ ...prev, [pessoaId]: (prev[pessoaId] ?? []).filter((a) => a.id !== anotacaoId) }));
    setPessoas((prev) => prev.map((p) => p.id === pessoaId ? { ...p, totalAnotacoes: Math.max(0, p.totalAnotacoes - 1) } : p));
  }

  async function salvarObservacao(pessoaId: string) {
    await fetch("/api/crm/pessoas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pessoaId, observacao: obsEditing[pessoaId] }),
    });
    setPessoas((prev) => prev.map((p) => p.id === pessoaId ? { ...p, observacao: obsEditing[pessoaId] } : p));
  }

  async function criarNegocio() {
    if (!showNegocio || !formNegocio.titulo || !formNegocio.responsavel) return;
    setCriandoNegocio(true);
    try {
      await fetch("/api/crm/negocios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pessoaId: showNegocio.id,
          pessoaNome: showNegocio.nome,
          titulo: formNegocio.titulo,
          produto: formNegocio.produto || undefined,
          valor: formNegocio.valor ? Number(formNegocio.valor) : undefined,
          responsavel: formNegocio.responsavel,
          dataFechamentoPrevista: formNegocio.dataFechamentoPrevista || undefined,
          observacao: formNegocio.observacao || undefined,
          status: "Lead",
        }),
      });
      setShowNegocio(null);
      setFormNegocio({ titulo: "", produto: "", valor: "", responsavel: "", dataFechamentoPrevista: "", observacao: "" });
      router.push("/pipeline");
    } finally {
      setCriandoNegocio(false);
    }
  }

  function exportarCSV() {
    const header = ["Nome", "CPF/CNPJ", "Tipo", "Definição", "Status CRM", "E-mail", "Telefone", "Anotações", "Observação"];
    const rows = pessoas.map((p) => [
      p.nome, p.cpfCnpj ?? "", p.tipo, p.definicao, p.statusCrm,
      p.email ?? "", p.telefone ?? "", String(p.totalAnotacoes),
      (p.observacao ?? "").replace(/\n/g, " "),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crm-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="CRM / Pessoas" description="Clientes e fornecedores com histórico de anotações" />

      {/* Filtros */}
      <div className="flex gap-3 mb-5 flex-wrap items-end">
        <div className="flex-1 min-w-48">
          <input type="text" placeholder="Buscar nome, CPF/CNPJ ou e-mail..." value={busca} onChange={(e) => setBusca(e.target.value)} className="text-sm w-full" />
        </div>
        <select value={definicao} onChange={(e) => setDefinicao(e.target.value)} className="text-sm">
          <option value="">Todos</option>
          <option value="Cliente">Clientes</option>
          <option value="Fornecedor">Fornecedores</option>
        </select>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="text-sm">
          <option value="">PF e PJ</option>
          <option value="Pessoa Física">Pessoa Física</option>
          <option value="Pessoa Jurídica">Pessoa Jurídica</option>
        </select>
        <button onClick={exportarCSV} disabled={pessoas.length === 0} className="flex items-center gap-2 px-3 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 disabled:opacity-40 transition-colors">
          <Download size={14} /> Exportar CSV
        </button>
      </div>

      {!loading && <p className="text-xs text-slate-500 mb-4">{pessoas.length} {pessoas.length === 1 ? "pessoa encontrada" : "pessoas encontradas"}</p>}
      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && pessoas.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <Users2 size={40} className="opacity-20" />
          <p className="text-sm">Nenhuma pessoa encontrada. Use &quot;Sincronizar Agora&quot; em Configurações.</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {pessoas.map((p) => (
          <div key={p.id} className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            <button onClick={() => expandir(p.id)} className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-800/20 transition-colors">
              {/* Avatar */}
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold text-white"
                style={{ background: `linear-gradient(135deg, ${DEFINICAO_CORES[p.definicao] ?? "#64748b"}44, ${DEFINICAO_CORES[p.definicao] ?? "#64748b"}99)`, border: `1px solid ${DEFINICAO_CORES[p.definicao] ?? "#64748b"}66` }}>
                {p.nome.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-slate-200">{p.nome}</p>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                    style={{ color: DEFINICAO_CORES[p.definicao] ?? "#94a3b8", backgroundColor: `${DEFINICAO_CORES[p.definicao] ?? "#64748b"}18`, border: `1px solid ${DEFINICAO_CORES[p.definicao] ?? "#64748b"}33` }}>
                    {p.definicao}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                    style={{ color: STATUS_CRM_CORES[p.statusCrm] ?? "#94a3b8", backgroundColor: `${STATUS_CRM_CORES[p.statusCrm] ?? "#64748b"}18`, border: `1px solid ${STATUS_CRM_CORES[p.statusCrm] ?? "#64748b"}33` }}>
                    {p.statusCrm}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                  <p className="text-xs text-slate-500">{p.tipo}{p.cpfCnpj ? ` · ${p.cpfCnpj}` : ""}</p>
                  {p.email && <span className="flex items-center gap-1 text-xs text-slate-500"><Mail size={11} />{p.email}</span>}
                  {p.telefone && <span className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} />{p.telefone}</span>}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {p.totalAnotacoes > 0 && (
                  <span className="flex items-center gap-1 text-xs text-slate-500"><MessageSquare size={12} />{p.totalAnotacoes}</span>
                )}
                {expanded === p.id ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
              </div>
            </button>

            {expanded === p.id && (
              <div className="px-5 pb-5 border-t pt-4 flex flex-col gap-4" style={{ borderColor: "var(--border)" }}>

                {/* Ações CRM */}
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setShowNegocio(p)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-medium hover:bg-orange-700 transition-colors"
                  >
                    <TrendingUp size={13} /> Criar Negócio
                  </button>
                  <button
                    onClick={() => router.push(`/orcamentos?cliente=${encodeURIComponent(p.nome)}`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-600 text-slate-300 rounded-lg text-xs font-medium hover:bg-slate-700 transition-colors"
                  >
                    <FileText size={13} /> Criar Orçamento
                  </button>
                  <button
                    onClick={() => router.push(`/pipeline`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-600 text-slate-300 rounded-lg text-xs font-medium hover:bg-slate-700 transition-colors"
                  >
                    Ver Pipeline
                  </button>
                </div>

                {/* Contato */}
                {(p.email || p.telefone) && (
                  <div className="grid grid-cols-2 gap-3">
                    {p.email && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                        <Mail size={14} className="text-slate-400 shrink-0" />
                        <a href={`mailto:${p.email}`} className="text-slate-300 hover:text-orange-400 truncate transition-colors">{p.email}</a>
                      </div>
                    )}
                    {p.telefone && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                        <Phone size={14} className="text-slate-400 shrink-0" />
                        <a href={`tel:${p.telefone}`} className="text-slate-300 hover:text-orange-400 truncate transition-colors">{p.telefone}</a>
                      </div>
                    )}
                  </div>
                )}

                {/* Observação */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-1.5"><FileText size={12} />Observação geral</label>
                  <div className="flex gap-2">
                    <textarea value={obsEditing[p.id] ?? ""} onChange={(e) => setObsEditing((prev) => ({ ...prev, [p.id]: e.target.value }))} rows={2} className="flex-1 text-sm resize-none" placeholder="Observações sobre este cliente/fornecedor..." />
                    <button onClick={() => salvarObservacao(p.id)} className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-medium hover:bg-orange-700 self-end transition-colors">Salvar</button>
                  </div>
                </div>

                {/* Anotações */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-2"><MessageSquare size={12} />Histórico de anotações</label>
                  <div className="flex gap-2 mb-3">
                    <input type="text" value={novaAnotacao} onChange={(e) => setNovaAnotacao(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") adicionarAnotacao(p.id); }} placeholder="Nova anotação... (Enter para adicionar)" className="flex-1 text-sm" />
                    <button onClick={() => adicionarAnotacao(p.id)} disabled={salvando || !novaAnotacao.trim()} className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-medium hover:bg-orange-700 disabled:opacity-50 flex items-center gap-1 transition-colors">
                      {salvando ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />} Adicionar
                    </button>
                  </div>
                  {(anotacoes[p.id] ?? []).length === 0 && <p className="text-xs text-slate-600 italic">Nenhuma anotação ainda.</p>}
                  <div className="flex flex-col gap-2">
                    {(anotacoes[p.id] ?? []).map((a) => (
                      <div key={a.id} className="flex items-start gap-3 px-3 py-2.5 rounded-lg" style={{ backgroundColor: "var(--bg-base)", border: "1px solid var(--border)" }}>
                        <div className="flex-1">
                          <p className="text-sm text-slate-300">{a.texto}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{a.autor} · {fmtDate(a.createdAt.split("T")[0])}</p>
                        </div>
                        <button onClick={() => removerAnotacao(p.id, a.id)} className="text-slate-600 hover:text-red-400 transition-colors mt-0.5"><Trash2 size={13} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Criar Negócio */}
      {showNegocio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-200">Criar Negócio</h2>
                <p className="text-xs text-slate-400 mt-0.5">Cliente: {showNegocio.nome}</p>
              </div>
              <button onClick={() => setShowNegocio(null)} className="text-slate-400 hover:text-slate-200"><X size={18} /></button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Título do negócio *</label>
                <input type="text" value={formNegocio.titulo} onChange={(e) => setFormNegocio((f) => ({ ...f, titulo: e.target.value }))} placeholder="Ex: Plano Anual Premium" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Produto / Serviço</label>
                  <input type="text" value={formNegocio.produto} onChange={(e) => setFormNegocio((f) => ({ ...f, produto: e.target.value }))} placeholder="Ex: Plano Básico" />
                </div>
                <div>
                  <label className="block mb-1">Valor (R$)</label>
                  <input type="number" min="0" step="0.01" value={formNegocio.valor} onChange={(e) => setFormNegocio((f) => ({ ...f, valor: e.target.value }))} placeholder="0,00" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Responsável *</label>
                  <input type="text" value={formNegocio.responsavel} onChange={(e) => setFormNegocio((f) => ({ ...f, responsavel: e.target.value }))} placeholder="Vendedor" />
                </div>
                <div>
                  <label className="block mb-1">Previsão fechamento</label>
                  <input type="date" value={formNegocio.dataFechamentoPrevista} onChange={(e) => setFormNegocio((f) => ({ ...f, dataFechamentoPrevista: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="block mb-1">Observação</label>
                <textarea value={formNegocio.observacao} onChange={(e) => setFormNegocio((f) => ({ ...f, observacao: e.target.value }))} rows={2} placeholder="Contexto, próximos passos..." />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowNegocio(null)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">Cancelar</button>
                <button onClick={criarNegocio} disabled={criandoNegocio || !formNegocio.titulo || !formNegocio.responsavel} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors">
                  {criandoNegocio && <Loader2 size={14} className="animate-spin" />}
                  Criar e ver Pipeline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Suprime aviso de variável não usada
const _ESTAGIOS = ESTAGIOS;
void _ESTAGIOS;
