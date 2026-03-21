"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { fmt, fmtDate } from "@/lib/utils";
import { Users2, ChevronDown, ChevronUp, Plus, Trash2, Loader2 } from "lucide-react";

type Pessoa = {
  id: string;
  nome: string;
  cpfCnpj: string | null;
  tipo: string;
  definicao: string;
  observacao: string | null;
  syncAt: string;
};

type Anotacao = {
  id: string;
  pessoaId: string;
  texto: string;
  autor: string;
  createdAt: string;
};

export default function Pessoas() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [loading, setLoading] = useState(false);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [anotacoes, setAnotacoes] = useState<Record<string, Anotacao[]>>({});
  const [novaAnotacao, setNovaAnotacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [obsEditing, setObsEditing] = useState<Record<string, string>>({});

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (busca) params.set("busca", busca);
      if (tipo) params.set("tipo", tipo);
      const r = await fetch(`/api/crm/pessoas?${params}`);
      const json = await r.json() as { items: Pessoa[] };
      setPessoas(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [busca, tipo]);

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
      setNovaAnotacao("");
    } finally {
      setSalvando(false);
    }
  }

  async function removerAnotacao(pessoaId: string, anotacaoId: string) {
    await fetch(`/api/crm/pessoas/${pessoaId}?anotacaoId=${anotacaoId}`, { method: "DELETE" });
    setAnotacoes((prev) => ({ ...prev, [pessoaId]: (prev[pessoaId] ?? []).filter((a) => a.id !== anotacaoId) }));
  }

  async function salvarObservacao(pessoaId: string) {
    await fetch("/api/crm/pessoas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pessoaId, observacao: obsEditing[pessoaId] }),
    });
    setPessoas((prev) => prev.map((p) => p.id === pessoaId ? { ...p, observacao: obsEditing[pessoaId] } : p));
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="CRM / Pessoas" description="Clientes e fornecedores com histórico de anotações" />

      {/* Filtros */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <input
          type="text"
          placeholder="Buscar por nome..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="text-sm max-w-xs"
        />
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="text-sm">
          <option value="">Todos os tipos</option>
          <option value="Pessoa Física">Pessoa Física</option>
          <option value="Pessoa Jurídica">Pessoa Jurídica</option>
        </select>
      </div>

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!loading && pessoas.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
          <Users2 size={40} className="opacity-20" />
          <p className="text-sm">Nenhuma pessoa encontrada. Use "Sincronizar Agora" em Configurações.</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {pessoas.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-700/60 overflow-hidden" style={{ backgroundColor: "var(--bg-card)" }}>
            {/* Header */}
            <button
              onClick={() => expandir(p.id)}
              className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-200">{p.nome}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.tipo} · {p.definicao}
                  {p.cpfCnpj ? ` · ${p.cpfCnpj}` : ""}
                </p>
              </div>
              {p.observacao && (
                <span className="text-xs text-slate-500 italic truncate max-w-xs hidden sm:block">
                  {p.observacao.slice(0, 60)}{p.observacao.length > 60 ? "..." : ""}
                </span>
              )}
              {expanded === p.id ? <ChevronUp size={16} className="text-slate-500 shrink-0" /> : <ChevronDown size={16} className="text-slate-500 shrink-0" />}
            </button>

            {/* Expanded detail */}
            {expanded === p.id && (
              <div className="px-5 pb-5 border-t border-slate-700/40 pt-4 flex flex-col gap-4">
                {/* Observação */}
                <div>
                  <label className="text-xs text-slate-400 font-medium mb-1 block">Observação geral</label>
                  <div className="flex gap-2">
                    <textarea
                      value={obsEditing[p.id] ?? ""}
                      onChange={(e) => setObsEditing((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      rows={2}
                      className="flex-1 text-sm resize-none"
                      placeholder="Observações sobre este cliente/fornecedor..."
                    />
                    <button
                      onClick={() => salvarObservacao(p.id)}
                      className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-medium hover:bg-orange-700 self-end"
                    >
                      Salvar
                    </button>
                  </div>
                </div>

                {/* Anotações */}
                <div>
                  <label className="text-xs text-slate-400 font-medium mb-2 block">Histórico de anotações</label>
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={novaAnotacao}
                      onChange={(e) => setNovaAnotacao(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") adicionarAnotacao(p.id); }}
                      placeholder="Nova anotação... (Enter para adicionar)"
                      className="flex-1 text-sm"
                    />
                    <button
                      onClick={() => adicionarAnotacao(p.id)}
                      disabled={salvando || !novaAnotacao.trim()}
                      className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-medium hover:bg-orange-700 disabled:opacity-50 flex items-center gap-1"
                    >
                      {salvando ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                      Adicionar
                    </button>
                  </div>

                  {(anotacoes[p.id] ?? []).length === 0 && (
                    <p className="text-xs text-slate-600 italic">Nenhuma anotação ainda.</p>
                  )}

                  <div className="flex flex-col gap-2">
                    {(anotacoes[p.id] ?? []).map((a) => (
                      <div key={a.id} className="flex items-start gap-3 px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--bg-base)" }}>
                        <div className="flex-1">
                          <p className="text-sm text-slate-300">{a.texto}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{a.autor} · {fmtDate(a.createdAt.split("T")[0])}</p>
                        </div>
                        <button onClick={() => removerAnotacao(p.id, a.id)} className="text-slate-600 hover:text-red-400 transition-colors">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
