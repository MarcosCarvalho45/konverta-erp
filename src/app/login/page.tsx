"use client";

import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";

function KonvertaChevron() {
  return (
    <svg width="36" height="36" viewBox="0 0 100 100" fill="none">
      <polygon points="10,10 55,10 90,50 55,90 10,90 45,50" fill="#f26522" />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErro(null);
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await r.json() as { error?: string };
      if (!r.ok) {
        setErro(json.error ?? "Credenciais inválidas");
      } else {
        window.location.href = "/";
      }
    } catch {
      setErro("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--bg-base)" }}
    >
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="mb-4">
            <KonvertaChevron />
          </div>
          <h1 className="text-xl font-bold text-slate-100">Konverta ERP</h1>
          <p className="text-sm text-slate-400 mt-1">Entre com suas credenciais</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border border-slate-700/60 p-6"
          style={{ backgroundColor: "var(--bg-card)" }}
        >
          <form onSubmit={login} className="flex flex-col gap-4">
            <div>
              <label className="block mb-1">E-mail</label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
              />
            </div>
            <div>
              <label className="block mb-1">Senha</label>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            {erro && (
              <div className="text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors mt-1"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          Acesso restrito — apenas usuários autorizados
        </p>
      </div>
    </div>
  );
}
