"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import {
  Dumbbell, Plus, X, Loader2, Pencil, Trash2,
  Mail, Phone, Calendar, CheckCircle, XCircle, Clock,
} from "lucide-react";
import { fmtDate } from "@/lib/utils";

type Personal = {
  id: string;
  nome: string;
  cpf: string | null;
  especialidade: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
  observacao: string | null;
};

type Agendamento = {
  id: string;
  personalId: string;
  personalNome: string;
  clienteNome: string;
  data: string;
  horario: string;
  duracao: number;
  status: string;
  observacao: string | null;
};

const STATUS_COR: Record<string, string> = {
  Agendado: "#3b82f6",
  Realizado: "#10b981",
  Cancelado: "#ef4444",
};

const FORM_PERSONAL_VAZIO = { nome: "", cpf: "", especialidade: "", telefone: "", email: "", observacao: "" };
const FORM_AGENDA_VAZIO = { personalId: "", personalNome: "", clienteNome: "", data: new Date().toISOString().split("T")[0], horario: "08:00", duracao: "60", observacao: "" };

export default function Personais() {
  const [personais, setPersonais] = useState<Personal[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"personais" | "agenda">("agenda");
  const [dataFiltro, setDataFiltro] = useState(new Date().toISOString().split("T")[0]);
  const [personalFiltro, setPersonalFiltro] = useState("");

  const [showFormPersonal, setShowFormPersonal] = useState(false);
  const [showFormAgenda, setShowFormAgenda] = useState(false);
  const [editandoPersonal, setEditandoPersonal] = useState<Personal | null>(null);
  const [formPersonal, setFormPersonal] = useState(FORM_PERSONAL_VAZIO);
  const [formAgenda, setFormAgenda] = useState(FORM_AGENDA_VAZIO);
  const [salvando, setSalvando] = useState(false);

  const carregarPersonais = useCallback(async () => {
    const r = await fetch("/api/personais");
    if (!r.ok) return;
    const json = await r.json() as { items: Personal[] };
    setPersonais(json.items ?? []);
  }, []);

  const carregarAgenda = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dataFiltro) params.set("data", dataFiltro);
      if (personalFiltro) params.set("personalId", personalFiltro);
      const r = await fetch(`/api/personais/agenda?${params}`);
      if (!r.ok) return;
      const json = await r.json() as { items: Agendamento[] };
      setAgendamentos(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [dataFiltro, personalFiltro]);

  useEffect(() => { carregarPersonais(); }, [carregarPersonais]);
  useEffect(() => { carregarAgenda(); }, [carregarAgenda]);

  async function salvarPersonal() {
    if (!formPersonal.nome.trim()) return;
    setSalvando(true);
    try {
      const r = await fetch("/api/personais", {
        method: editandoPersonal ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editandoPersonal ? { id: editandoPersonal.id, ...formPersonal } : formPersonal),
      });
      if (!r.ok) return;
      setShowFormPersonal(false);
      setFormPersonal(FORM_PERSONAL_VAZIO);
      setEditandoPersonal(null);
      await carregarPersonais();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarAgenda() {
    if (!formAgenda.personalId || !formAgenda.clienteNome.trim()) return;
    setSalvando(true);
    try {
      const r = await fetch("/api/personais/agenda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formAgenda, duracao: Number(formAgenda.duracao) }),
      });
      if (!r.ok) return;
      setShowFormAgenda(false);
      setFormAgenda(FORM_AGENDA_VAZIO);
      await carregarAgenda();
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatus(id: string, status: string) {
    await fetch("/api/personais/agenda", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setAgendamentos((prev) => prev.map((a) => a.id === id ? { ...a, status } : a));
  }

  async function excluirPersonal(id: string) {
    if (!confirm("Excluir este personal?")) return;
    await fetch(`/api/personais?id=${id}`, { method: "DELETE" });
    setPersonais((prev) => prev.filter((p) => p.id !== id));
  }

  async function excluirAgenda(id: string) {
    if (!confirm("Cancelar este agendamento?")) return;
    await fetch(`/api/personais/agenda?id=${id}`, { method: "DELETE" });
    setAgendamentos((prev) => prev.filter((a) => a.id !== id));
  }

  function abrirEditarPersonal(p: Personal) {
    setEditandoPersonal(p);
    setFormPersonal({ nome: p.nome, cpf: p.cpf ?? "", especialidade: p.especialidade ?? "", telefone: p.telefone ?? "", email: p.email ?? "", observacao: p.observacao ?? "" });
    setShowFormPersonal(true);
  }

  function onPersonalAgendaChange(id: string) {
    const p = personais.find((p) => p.id === id);
    setFormAgenda((f) => ({ ...f, personalId: id, personalNome: p?.nome ?? "" }));
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Controle de Personais" description="Gestão de personal trainers e agenda de atendimentos" />

      {/* Tabs */}
      <div className="flex gap-3 mb-5 items-center flex-wrap">
        <div className="tab-group">
          <button onClick={() => setTab("agenda")} className={`tab-btn${tab === "agenda" ? " active" : ""}`}>
            <Calendar size={14} /> Agenda
          </button>
          <button onClick={() => setTab("personais")} className={`tab-btn${tab === "personais" ? " active" : ""}`}>
            <Dumbbell size={14} /> Personais
          </button>
        </div>

        {tab === "agenda" && (
          <>
            <input type="date" value={dataFiltro} onChange={(e) => setDataFiltro(e.target.value)} className="text-sm" />
            <select value={personalFiltro} onChange={(e) => setPersonalFiltro(e.target.value)} className="text-sm">
              <option value="">Todos os personais</option>
              {personais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            <button onClick={() => setShowFormAgenda(true)} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors ml-auto">
              <Plus size={15} /> Novo Agendamento
            </button>
          </>
        )}

        {tab === "personais" && (
          <button onClick={() => { setEditandoPersonal(null); setFormPersonal(FORM_PERSONAL_VAZIO); setShowFormPersonal(true); }} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors ml-auto">
            <Plus size={15} /> Novo Personal
          </button>
        )}
      </div>

      {/* Agenda */}
      {tab === "agenda" && (
        <>
          {loading && <p className="text-sm text-slate-500">Carregando...</p>}
          {!loading && agendamentos.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
              <Calendar size={40} className="opacity-20" />
              <p className="text-sm">Nenhum agendamento para {fmtDate(dataFiltro)}.</p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            {agendamentos.map((a) => (
              <div key={a.id} className="flex items-center gap-4 px-5 py-4 rounded-xl border" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
                <div className="text-center shrink-0 w-14">
                  <p className="text-lg font-bold text-slate-100">{a.horario}</p>
                  <p className="text-xs text-slate-500">{a.duracao}min</p>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-200">{a.clienteNome}</p>
                  <p className="text-xs text-slate-400">Personal: {a.personalNome}</p>
                  {a.observacao && <p className="text-xs text-slate-500 italic mt-0.5">{a.observacao}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ color: STATUS_COR[a.status] ?? "#94a3b8", backgroundColor: `${STATUS_COR[a.status] ?? "#64748b"}20`, border: `1px solid ${STATUS_COR[a.status] ?? "#64748b"}33` }}>
                    {a.status}
                  </span>
                  {a.status === "Agendado" && (
                    <>
                      <button onClick={() => alterarStatus(a.id, "Realizado")} className="p-1.5 text-emerald-500 hover:text-emerald-400 transition-colors" title="Marcar como realizado">
                        <CheckCircle size={15} />
                      </button>
                      <button onClick={() => alterarStatus(a.id, "Cancelado")} className="p-1.5 text-red-500 hover:text-red-400 transition-colors" title="Cancelar">
                        <XCircle size={15} />
                      </button>
                    </>
                  )}
                  <button onClick={() => excluirAgenda(a.id)} className="p-1.5 text-slate-600 hover:text-red-400 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Personais */}
      {tab === "personais" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {personais.length === 0 && (
            <div className="col-span-full flex flex-col items-center gap-3 py-16 text-slate-500">
              <Dumbbell size={40} className="opacity-20" />
              <p className="text-sm">Nenhum personal cadastrado ainda.</p>
            </div>
          )}
          {personais.map((p) => (
            <div key={p.id} className="rounded-xl border p-4" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-sm font-bold text-white"
                  style={{ background: p.ativo ? "linear-gradient(135deg, #059669, #34d399)" : "linear-gradient(135deg, #475569, #64748b)" }}>
                  {p.nome.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-200 truncate">{p.nome}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${p.ativo ? "text-emerald-400 bg-emerald-950/40" : "text-slate-500 bg-slate-800"}`}>
                      {p.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  {p.especialidade && <p className="text-xs text-slate-400">{p.especialidade}</p>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => abrirEditarPersonal(p)} className="p-1 text-slate-500 hover:text-slate-200 transition-colors"><Pencil size={13} /></button>
                  <button onClick={() => excluirPersonal(p.id)} className="p-1 text-slate-500 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                {p.email && (
                  <a href={`mailto:${p.email}`} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors">
                    <Mail size={12} />{p.email}
                  </a>
                )}
                {p.telefone && (
                  <a href={`tel:${p.telefone}`} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors">
                    <Phone size={12} />{p.telefone}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Personal */}
      {showFormPersonal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">{editandoPersonal ? "Editar Personal" : "Novo Personal"}</h2>
              <button onClick={() => setShowFormPersonal(false)}><X size={18} className="text-slate-400" /></button>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Nome *</label>
                <input type="text" value={formPersonal.nome} onChange={(e) => setFormPersonal((f) => ({ ...f, nome: e.target.value }))} placeholder="Nome completo" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">CPF</label>
                  <input type="text" value={formPersonal.cpf} onChange={(e) => setFormPersonal((f) => ({ ...f, cpf: e.target.value }))} placeholder="000.000.000-00" />
                </div>
                <div>
                  <label className="block mb-1">Especialidade</label>
                  <input type="text" value={formPersonal.especialidade} onChange={(e) => setFormPersonal((f) => ({ ...f, especialidade: e.target.value }))} placeholder="Ex: Musculação" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">E-mail</label>
                  <input type="email" value={formPersonal.email} onChange={(e) => setFormPersonal((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="block mb-1">Telefone</label>
                  <input type="text" value={formPersonal.telefone} onChange={(e) => setFormPersonal((f) => ({ ...f, telefone: e.target.value }))} placeholder="(00) 00000-0000" />
                </div>
              </div>
              <div>
                <label className="block mb-1">Observação</label>
                <textarea value={formPersonal.observacao} onChange={(e) => setFormPersonal((f) => ({ ...f, observacao: e.target.value }))} rows={2} />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowFormPersonal(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">Cancelar</button>
                <button onClick={salvarPersonal} disabled={salvando || !formPersonal.nome.trim()} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors">
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  {editandoPersonal ? "Salvar" : "Cadastrar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Agendamento */}
      {showFormAgenda && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-200">Novo Agendamento</h2>
              <button onClick={() => setShowFormAgenda(false)}><X size={18} className="text-slate-400" /></button>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="block mb-1">Personal *</label>
                <select value={formAgenda.personalId} onChange={(e) => onPersonalAgendaChange(e.target.value)}>
                  <option value="">— Selecione —</option>
                  {personais.filter((p) => p.ativo).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1">Cliente *</label>
                <input type="text" value={formAgenda.clienteNome} onChange={(e) => setFormAgenda((f) => ({ ...f, clienteNome: e.target.value }))} placeholder="Nome do cliente" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block mb-1">Data *</label>
                  <input type="date" value={formAgenda.data} onChange={(e) => setFormAgenda((f) => ({ ...f, data: e.target.value }))} />
                </div>
                <div>
                  <label className="block mb-1">Horário *</label>
                  <input type="time" value={formAgenda.horario} onChange={(e) => setFormAgenda((f) => ({ ...f, horario: e.target.value }))} />
                </div>
                <div>
                  <label className="block mb-1">Duração (min)</label>
                  <input type="number" value={formAgenda.duracao} onChange={(e) => setFormAgenda((f) => ({ ...f, duracao: e.target.value }))} min={15} step={15} />
                </div>
              </div>
              <div>
                <label className="block mb-1">Observação</label>
                <input type="text" value={formAgenda.observacao} onChange={(e) => setFormAgenda((f) => ({ ...f, observacao: e.target.value }))} placeholder="Foco da sessão, observações..." />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowFormAgenda(false)} className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">Cancelar</button>
                <button onClick={salvarAgenda} disabled={salvando || !formAgenda.personalId || !formAgenda.clienteNome.trim()} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors">
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Agendar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const _Clock = Clock;
void _Clock;
