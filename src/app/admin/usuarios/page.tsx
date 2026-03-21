"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { Loader2, UserPlus, ShieldCheck, User, ToggleLeft, ToggleRight } from "lucide-react";

type Usuario = {
  id: string;
  email: string;
  name: string;
  role: string;
  ativo: boolean;
  createdAt: string;
};

export default function UsuariosPage() {
  const [users, setUsers] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [form, setForm] = useState({ email: "", name: "", password: "", role: "user" });

  async function loadUsers() {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/usuarios");
      const json = await r.json() as { users: Usuario[] };
      setUsers(json.users ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUsers(); }, []);

  async function criarUsuario(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await r.json() as { ok?: boolean; error?: string };
      if (!r.ok) {
        setMsg({ text: typeof json.error === "string" ? json.error : "Erro ao criar usuário", ok: false });
      } else {
        setMsg({ text: "Usuário criado com sucesso!", ok: true });
        setForm({ email: "", name: "", password: "", role: "user" });
        setShowForm(false);
        loadUsers();
      }
    } finally {
      setSaving(false);
    }
  }

  async function alterarUsuario(id: string, patch: { role?: string; ativo?: boolean }) {
    const r = await fetch("/api/admin/usuarios", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const json = await r.json() as { ok?: boolean; error?: string };
    if (!r.ok) {
      setMsg({ text: typeof json.error === "string" ? json.error : "Erro", ok: false });
    } else {
      loadUsers();
    }
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Usuários" description="Gerencie os acessos ao ERP" />

      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => { setShowForm((v) => !v); setMsg(null); }}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors"
        >
          <UserPlus size={15} />
          Novo usuário
        </button>
      </div>

      {msg && (
        <div className={`mb-4 text-sm px-3 py-2 rounded-lg border ${msg.ok ? "text-emerald-400 bg-emerald-950/40 border-emerald-800/60" : "text-red-400 bg-red-950/40 border-red-800/60"}`}>
          {msg.text}
        </div>
      )}

      {showForm && (
        <div className="mb-6 rounded-xl border border-slate-700/60 p-5" style={{ backgroundColor: "var(--bg-card)" }}>
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Criar novo usuário</h3>
          <form onSubmit={criarUsuario} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block mb-1">Nome *</label>
              <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome completo" required />
            </div>
            <div>
              <label className="block mb-1">E-mail *</label>
              <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="usuario@email.com" required />
            </div>
            <div>
              <label className="block mb-1">Senha *</label>
              <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Mínimo 6 caracteres" required />
            </div>
            <div>
              <label className="block mb-1">Perfil *</label>
              <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="user">Usuário</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors">
                {saving && <Loader2 size={14} className="animate-spin" />}
                Criar usuário
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabela */}
      <div className="overflow-auto rounded-xl border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/60" style={{ backgroundColor: "var(--bg-base)" }}>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-left">Usuário</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-left">E-mail</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-left">Perfil</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-left">Status</th>
              <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-left">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <tr key={i} className="border-b border-slate-700/40">
                  {Array.from({ length: 5 }).map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 rounded animate-pulse" style={{ backgroundColor: "#334155" }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : users.map((u) => (
              <tr key={u.id} className="border-b border-slate-700/40 hover:bg-slate-700/20 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-600/20 border border-blue-600/30 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-blue-400">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-slate-200 font-medium">{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-400 font-mono text-xs">{u.email}</td>
                <td className="px-4 py-3">
                  {u.role === "admin"
                    ? <span className="inline-flex items-center gap-1 text-xs text-amber-400"><ShieldCheck size={13} /> Admin</span>
                    : <span className="inline-flex items-center gap-1 text-xs text-slate-400"><User size={13} /> Usuário</span>
                  }
                </td>
                <td className="px-4 py-3">
                  <Badge status={u.ativo ? "Ativo" : "Inativo"} variant={u.ativo ? "green" : "gray"} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => alterarUsuario(u.id, { role: u.role === "admin" ? "user" : "admin" })}
                      className="text-xs px-2 py-1 border border-slate-600 text-slate-300 rounded hover:bg-slate-700 transition-colors"
                      title={u.role === "admin" ? "Rebaixar para usuário" : "Promover a admin"}
                    >
                      {u.role === "admin" ? "→ Usuário" : "→ Admin"}
                    </button>
                    <button
                      onClick={() => alterarUsuario(u.id, { ativo: !u.ativo })}
                      className="text-slate-400 hover:text-slate-200 transition-colors"
                      title={u.ativo ? "Desativar" : "Ativar"}
                    >
                      {u.ativo ? <ToggleRight size={20} className="text-emerald-500" /> : <ToggleLeft size={20} />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
