"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";
import { Badge } from "@/components/Badge";
import { fmt, fmtDate } from "@/lib/utils";
import { Plus, Loader2, Trash2 } from "lucide-react";

type OrcamentoItem = { descricao: string; quantidade: number; valorUnitario: number };

type Orcamento = {
  id: string;
  numero: string;
  clienteNome: string;
  descricao: string;
  valorTotal: number;
  status: string;
  validoAte: string | null;
  criadoPor: string;
  createdAt: string;
};

const STATUS_OPTS = ["Rascunho", "Enviado", "Aprovado", "Recusado"];

const columns: Column<Orcamento>[] = [
  { key: "numero", label: "Número" },
  { key: "clienteNome", label: "Cliente" },
  { key: "descricao", label: "Descrição" },
  { key: "validoAte", label: "Válido até", render: (r) => r.validoAte ? fmtDate(r.validoAte) : "—" },
  { key: "valorTotal", label: "Valor", align: "right", render: (r) => <span className="font-semibold text-slate-200">{fmt(r.valorTotal)}</span> },
  { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
];

function ItemForm({ itens, setItens }: { itens: OrcamentoItem[]; setItens: React.Dispatch<React.SetStateAction<OrcamentoItem[]>> }) {
  function add() { setItens((p) => [...p, { descricao: "", quantidade: 1, valorUnitario: 0 }]); }
  function remove(i: number) { setItens((p) => p.filter((_, j) => j !== i)); }
  function update(i: number, field: keyof OrcamentoItem, val: string | number) {
    setItens((p) => p.map((item, j) => j === i ? { ...item, [field]: val } : item));
  }
  return (
    <div className="flex flex-col gap-2">
      {itens.map((item, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-center">
          <input className="col-span-6 text-sm" type="text" placeholder="Descrição" value={item.descricao} onChange={(e) => update(i, "descricao", e.target.value)} />
          <input className="col-span-2 text-sm" type="number" placeholder="Qtd" min={1} value={item.quantidade} onChange={(e) => update(i, "quantidade", Number(e.target.value))} />
          <input className="col-span-3 text-sm" type="number" placeholder="Valor unit." min={0} step={0.01} value={item.valorUnitario} onChange={(e) => update(i, "valorUnitario", Number(e.target.value))} />
          <button onClick={() => remove(i)} className="col-span-1 text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ))}
      <button onClick={add} className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1 w-fit mt-1">
        <Plus size={12} /> Adicionar item
      </button>
      {itens.length > 0 && (
        <p className="text-sm font-semibold text-slate-200 text-right">
          Total: {fmt(itens.reduce((s, i) => s + i.quantidade * i.valorUnitario, 0))}
        </p>
      )}
    </div>
  );
}

export default function Orcamentos() {
  const [data, setData] = useState<Orcamento[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFiltro, setStatusFiltro] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({ clienteNome: "", clienteDoc: "", descricao: "", validoAte: "", observacao: "" });
  const [itens, setItens] = useState<OrcamentoItem[]>([{ descricao: "", quantidade: 1, valorUnitario: 0 }]);

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFiltro) params.set("status", statusFiltro);
      const r = await fetch(`/api/orcamentos?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Orcamento[] };
      setData(json.items ?? []);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [statusFiltro]);

  useEffect(() => { buscar(); }, [buscar]);

  async function salvar() {
    setSalvando(true);
    try {
      const r = await fetch("/api/orcamentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, itens }),
      });
      if (r.ok) { setShowForm(false); setForm({ clienteNome: "", clienteDoc: "", descricao: "", validoAte: "", observacao: "" }); setItens([{ descricao: "", quantidade: 1, valorUnitario: 0 }]); buscar(); }
    } finally {
      setSalvando(false);
    }
  }

  async function mudarStatus(id: string, status: string) {
    await fetch("/api/orcamentos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    buscar();
  }

  const columnsWithActions: Column<Orcamento>[] = [
    ...columns,
    {
      key: "acoes",
      label: "Ações",
      align: "center",
      render: (r) => (
        <select
          value={r.status}
          onChange={(e) => mudarStatus(r.id, e.target.value)}
          className="text-xs py-1 px-2 rounded"
          onClick={(e) => e.stopPropagation()}
        >
          {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ),
    },
  ];

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Orçamentos"
        description="Propostas comerciais"
        actions={
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700">
            <Plus size={15} /> Novo Orçamento
          </button>
        }
      />

      {showForm && (
        <div className="mb-6 rounded-xl p-5 border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Novo Orçamento</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div><label className="text-xs text-slate-400 mb-1 block">Cliente *</label><input type="text" value={form.clienteNome} onChange={(e) => setForm({ ...form, clienteNome: e.target.value })} placeholder="Nome do cliente" /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">CPF/CNPJ</label><input type="text" value={form.clienteDoc} onChange={(e) => setForm({ ...form, clienteDoc: e.target.value })} placeholder="Opcional" /></div>
            <div className="sm:col-span-2"><label className="text-xs text-slate-400 mb-1 block">Descrição *</label><input type="text" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} placeholder="Objeto do orçamento" /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Válido até</label><input type="date" value={form.validoAte} onChange={(e) => setForm({ ...form, validoAte: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Observação</label><input type="text" value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} placeholder="Observações" /></div>
          </div>
          <label className="text-xs text-slate-400 mb-2 block">Itens *</label>
          <ItemForm itens={itens} setItens={setItens} />
          <div className="flex gap-3 mt-4">
            <button onClick={salvar} disabled={salvando || !form.clienteNome || !form.descricao} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50">
              {salvando && <Loader2 size={14} className="animate-spin" />} Salvar
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700">Cancelar</button>
          </div>
        </div>
      )}

      <div className="flex gap-2 mb-4 flex-wrap">
        {["", ...STATUS_OPTS].map((s) => (
          <button key={s} onClick={() => setStatusFiltro(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${statusFiltro === s ? "bg-orange-600 text-white" : "border border-slate-700 text-slate-400 hover:bg-slate-800"}`}>
            {s || "Todos"}
          </button>
        ))}
      </div>

      <DataTable columns={columnsWithActions} data={data} loading={loading} rowKey={(r) => r.id} emptyMessage="Nenhum orçamento encontrado." />
    </div>
  );
}
