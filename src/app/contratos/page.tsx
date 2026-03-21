"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";
import { Badge } from "@/components/Badge";
import { fmt, fmtDate } from "@/lib/utils";
import { Plus, Loader2, AlertTriangle } from "lucide-react";

type Contrato = {
  id: string;
  numero: string;
  pessoaNome: string;
  descricao: string;
  valorMensal: number | null;
  dataInicio: string;
  dataFim: string | null;
  status: string;
  alertaDias: number;
  diasRestantes: number | null;
  emAlerta: boolean;
};

const STATUS_OPTS = ["Ativo", "Encerrado", "Em renovação"];

export default function Contratos() {
  const [data, setData] = useState<Contrato[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({
    pessoaNome: "", pessoaDoc: "", descricao: "",
    valorMensal: "", dataInicio: "", dataFim: "",
    alertaDias: "30", observacao: "",
  });

  const buscar = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/contratos");
      const json = await r.json() as { items: Contrato[] };
      setData(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { buscar(); }, [buscar]);

  async function salvar() {
    setSalvando(true);
    try {
      const r = await fetch("/api/contratos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          valorMensal: form.valorMensal ? Number(form.valorMensal) : undefined,
          alertaDias: Number(form.alertaDias),
        }),
      });
      if (r.ok) { setShowForm(false); setForm({ pessoaNome: "", pessoaDoc: "", descricao: "", valorMensal: "", dataInicio: "", dataFim: "", alertaDias: "30", observacao: "" }); buscar(); }
    } finally {
      setSalvando(false);
    }
  }

  async function mudarStatus(id: string, status: string) {
    await fetch("/api/contratos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    buscar();
  }

  const emAlerta = data.filter((c) => c.emAlerta).length;

  const columns: Column<Contrato>[] = [
    { key: "numero", label: "Número" },
    { key: "pessoaNome", label: "Parte" },
    { key: "descricao", label: "Descrição" },
    { key: "dataInicio", label: "Início", render: (r) => fmtDate(r.dataInicio) },
    { key: "dataFim", label: "Fim", render: (r) => r.dataFim ? fmtDate(r.dataFim) : "Indeterminado" },
    {
      key: "diasRestantes",
      label: "Dias restantes",
      align: "right",
      render: (r) => r.diasRestantes != null
        ? <span className={r.emAlerta ? "text-amber-400 font-bold" : "text-slate-300"}>{r.diasRestantes}d</span>
        : <span className="text-slate-600">—</span>,
    },
    { key: "valorMensal", label: "Valor/mês", align: "right", render: (r) => r.valorMensal ? fmt(r.valorMensal) : "—" },
    { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
    {
      key: "acoes",
      label: "Ações",
      align: "center",
      render: (r) => (
        <select value={r.status} onChange={(e) => mudarStatus(r.id, e.target.value)} className="text-xs py-1 px-2 rounded" onClick={(e) => e.stopPropagation()}>
          {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ),
    },
  ];

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Contratos"
        description="Gestão de contratos com clientes e fornecedores"
        actions={
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700">
            <Plus size={15} /> Novo Contrato
          </button>
        }
      />

      {emAlerta > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-xl px-4 py-3 text-amber-400" style={{ backgroundColor: "rgba(180,83,9,0.1)", border: "1px solid rgba(180,83,9,0.3)" }}>
          <AlertTriangle size={16} />
          <p className="text-sm font-medium">{emAlerta} contrato{emAlerta !== 1 ? "s" : ""} próximo{emAlerta !== 1 ? "s" : ""} do vencimento</p>
        </div>
      )}

      {showForm && (
        <div className="mb-6 rounded-xl p-5 border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Novo Contrato</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="text-xs text-slate-400 mb-1 block">Parte contratada *</label><input type="text" value={form.pessoaNome} onChange={(e) => setForm({ ...form, pessoaNome: e.target.value })} placeholder="Nome" /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">CPF/CNPJ</label><input type="text" value={form.pessoaDoc} onChange={(e) => setForm({ ...form, pessoaDoc: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="text-xs text-slate-400 mb-1 block">Descrição *</label><input type="text" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} placeholder="Objeto do contrato" /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Valor mensal (R$)</label><input type="number" min={0} step={0.01} value={form.valorMensal} onChange={(e) => setForm({ ...form, valorMensal: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Alerta (dias antes do fim)</label><input type="number" min={1} max={365} value={form.alertaDias} onChange={(e) => setForm({ ...form, alertaDias: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Data início *</label><input type="date" value={form.dataInicio} onChange={(e) => setForm({ ...form, dataInicio: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 mb-1 block">Data fim</label><input type="date" value={form.dataFim} onChange={(e) => setForm({ ...form, dataFim: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="text-xs text-slate-400 mb-1 block">Observação</label><input type="text" value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} /></div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={salvar} disabled={salvando || !form.pessoaNome || !form.descricao || !form.dataInicio} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50">
              {salvando && <Loader2 size={14} className="animate-spin" />} Salvar
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700">Cancelar</button>
          </div>
        </div>
      )}

      <DataTable columns={columns} data={data} loading={loading} rowKey={(r) => r.id} emptyMessage="Nenhum contrato cadastrado." />
    </div>
  );
}
