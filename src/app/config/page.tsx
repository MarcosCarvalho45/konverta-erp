"use client";

import { useState, useEffect } from "react";
import { PageHeader } from "@/components/PageHeader";
import { CheckCircle, XCircle, Loader2, Settings, ShieldCheck, RefreshCw, Activity, Target } from "lucide-react";
import { fmtDate } from "@/lib/utils";

type ConexaoStatus = "idle" | "testando" | "ok" | "erro";

type SyncStatus = {
  totalPessoas: number;
  totalCentros: number;
  totalContas: number;
  totalTitulos: number;
  ultimoWebhook: string | null;
  ultimaSync: string | null;
};

type SyncResult = {
  pessoas: number;
  centros: number;
  contas: number;
  duracaoMs: number;
  erros?: string[];
};

export default function Config() {
  const [f360Token, setF360Token] = useState("");
  const [f360Status, setF360Status] = useState<ConexaoStatus>("idle");
  const [f360Msg, setF360Msg] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [tokenAtual, setTokenAtual] = useState<{ tokenMascarado: string | null; jwtValido: boolean } | null>(null);

  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncErro, setSyncErro] = useState<string | null>(null);

  const now = new Date();
  const [metaAno, setMetaAno] = useState(now.getFullYear());
  const [metaMes, setMetaMes] = useState(now.getMonth() + 1);
  const [metaReceita, setMetaReceita] = useState("");
  const [metaDespesa, setMetaDespesa] = useState("");
  const [salvandoMeta, setSalvandoMeta] = useState(false);
  const [metaMsg, setMetaMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    fetch("/api/config/token")
      .then((r) => r.json())
      .then((d: { tokenSalvo: boolean; tokenMascarado: string | null; jwtValido: boolean }) => {
        if (d.tokenSalvo) setTokenAtual(d);
      })
      .catch(() => null);

    fetch("/api/sync/f360")
      .then((r) => r.ok ? r.json() : null)
      .then((d: SyncStatus | null) => { if (d) setSyncStatus(d); })
      .catch(() => null);

    const ano = now.getFullYear();
    const mes = now.getMonth() + 1;
    fetch(`/api/metas?ano=${ano}&mes=${mes}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d: { metaReceita: number | null; metaDespesa: number | null } | null) => {
        if (d?.metaReceita) setMetaReceita(String(d.metaReceita));
        if (d?.metaDespesa) setMetaDespesa(String(d.metaDespesa));
      })
      .catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function testarF360() {
    setF360Status("testando");
    setF360Msg("");
    try {
      const r = await fetch("/api/pessoas?itensPorPagina=1");
      if (r.ok) {
        setF360Status("ok");
        setF360Msg("Conexão com F360 estabelecida com sucesso!");
      } else {
        throw new Error(`HTTP ${r.status}`);
      }
    } catch (e: unknown) {
      setF360Status("erro");
      setF360Msg(e instanceof Error ? e.message : "Falha na conexão");
    }
  }

  async function salvarToken() {
    setSalvando(true);
    setF360Msg("");
    try {
      const r = await fetch("/api/config/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ f360Token }),
      });
      const json = await r.json() as { ok?: boolean; message?: string; error?: string };
      if (!r.ok) {
        setF360Status("erro");
        setF360Msg(json.error ?? "Erro ao salvar token");
      } else {
        setF360Status("ok");
        setF360Msg(json.message ?? "Token salvo com sucesso!");
      }
    } catch (e: unknown) {
      setF360Status("erro");
      setF360Msg(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  }

  async function sincronizar() {
    setSincronizando(true);
    setSyncResult(null);
    setSyncErro(null);
    try {
      const r = await fetch("/api/sync/f360", { method: "POST" });
      const json = await r.json() as SyncResult & { error?: string };
      if (!r.ok) throw new Error(json.error ?? "Erro na sincronização");
      setSyncResult(json);
      // Atualiza status
      const status = await fetch("/api/sync/f360").then((rs) => rs.ok ? rs.json() as Promise<SyncStatus> : null);
      if (status) setSyncStatus(status);
    } catch (e: unknown) {
      setSyncErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setSincronizando(false);
    }
  }

  async function salvarMetas() {
    setSalvandoMeta(true);
    setMetaMsg(null);
    const erros: string[] = [];
    const saves: Promise<void>[] = [];

    if (metaReceita) {
      saves.push(
        fetch("/api/metas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tipo: "Receita", valor: Number(metaReceita), mes: metaMes, ano: metaAno }),
        }).then((r) => { if (!r.ok) erros.push("Receita"); })
      );
    }
    if (metaDespesa) {
      saves.push(
        fetch("/api/metas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tipo: "Despesa", valor: Number(metaDespesa), mes: metaMes, ano: metaAno }),
        }).then((r) => { if (!r.ok) erros.push("Despesa"); })
      );
    }

    await Promise.all(saves);
    setSalvandoMeta(false);
    if (erros.length > 0) {
      setMetaMsg({ tipo: "erro", texto: `Erro ao salvar: ${erros.join(", ")}` });
    } else {
      setMetaMsg({ tipo: "ok", texto: "Metas salvas com sucesso!" });
    }
  }

  const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

  function fmtDateTime(iso: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return `${fmtDate(d.toISOString().split("T")[0])} ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Configurações"
        description="Gerencie integrações e credenciais"
      />

      <div className="max-w-2xl flex flex-col gap-6">
        {/* F360 Token */}
        <div className="border border-slate-700/60 rounded-xl p-6" style={{ backgroundColor: "var(--bg-card)" }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-orange-600/20 border border-blue-600/30 rounded-lg flex items-center justify-center">
              <Settings size={16} className="text-blue-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-200">F360 Finanças</h2>
              <p className="text-xs text-slate-400">Token de acesso à API</p>
            </div>
            <div className="ml-auto">
              {f360Status === "ok" && <CheckCircle size={18} className="text-emerald-500" />}
              {f360Status === "erro" && <XCircle size={18} className="text-red-500" />}
              {f360Status === "testando" && <Loader2 size={18} className="text-blue-500 animate-spin" />}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {tokenAtual?.tokenMascarado && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}>
                <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
                <div>
                  <span className="text-emerald-400 font-medium">Token configurado: </span>
                  <span className="font-mono text-emerald-300 text-xs">{tokenAtual.tokenMascarado}</span>
                </div>
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${tokenAtual.jwtValido ? "bg-emerald-900/50 text-emerald-400" : "bg-slate-700 text-slate-400"}`}>
                  {tokenAtual.jwtValido ? "JWT ativo" : "JWT expirado"}
                </span>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                {tokenAtual ? "Atualizar Token F360" : "Token F360 (F360_API_TOKEN)"}
              </label>
              <input
                type="password"
                value={f360Token}
                onChange={(e) => setF360Token(e.target.value)}
                placeholder={tokenAtual ? "Cole o novo token para substituir o atual" : "Cole o token aqui para salvar no .env.local"}
                style={{ fontFamily: "monospace" }}
              />
              <p className="text-xs text-slate-500 mt-1">
                Acesse F360 → Menu de Cadastro → Integrações → API Token
              </p>
            </div>

            {f360Msg && (
              <p
                className={`text-sm px-3 py-2 rounded-lg border ${
                  f360Status === "ok"
                    ? "text-emerald-400 bg-emerald-950/40 border-emerald-800/60"
                    : f360Status === "erro"
                    ? "text-red-400 bg-red-950/40 border-red-800/60"
                    : "text-slate-400 bg-slate-800/40 border-slate-700"
                }`}
              >
                {f360Msg}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={testarF360}
                disabled={f360Status === "testando"}
                className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-700 disabled:opacity-50 transition-colors"
              >
                Testar Conexão
              </button>
              {f360Token && (
                <button
                  onClick={salvarToken}
                  disabled={salvando}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Salvar Token
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Status da Integração F360 */}
        <div className="border border-slate-700/60 rounded-xl p-6" style={{ backgroundColor: "var(--bg-card)" }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-orange-600/20 border border-orange-600/30 rounded-lg flex items-center justify-center">
              <Activity size={16} className="text-orange-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-200">Status da Integração F360</h2>
              <p className="text-xs text-slate-400">Dados sincronizados e recebidos via webhook</p>
            </div>
          </div>

          {syncStatus && (
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-lg px-3 py-2.5" style={{ backgroundColor: "var(--bg-base)", border: "1px solid #1e3050" }}>
                <p className="text-xs text-slate-400">Clientes / Fornecedores</p>
                <p className="text-lg font-bold text-slate-100">{syncStatus.totalPessoas}</p>
              </div>
              <div className="rounded-lg px-3 py-2.5" style={{ backgroundColor: "var(--bg-base)", border: "1px solid #1e3050" }}>
                <p className="text-xs text-slate-400">Centros de Custo</p>
                <p className="text-lg font-bold text-slate-100">{syncStatus.totalCentros}</p>
              </div>
              <div className="rounded-lg px-3 py-2.5" style={{ backgroundColor: "var(--bg-base)", border: "1px solid #1e3050" }}>
                <p className="text-xs text-slate-400">Contas Bancárias</p>
                <p className="text-lg font-bold text-slate-100">{syncStatus.totalContas}</p>
              </div>
              <div className="rounded-lg px-3 py-2.5" style={{ backgroundColor: "var(--bg-base)", border: "1px solid #1e3050" }}>
                <p className="text-xs text-slate-400">Títulos (webhook)</p>
                <p className="text-lg font-bold text-slate-100">{syncStatus.totalTitulos}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1 mb-4 text-xs text-slate-500">
            <p>Último webhook recebido: <span className="text-slate-300">{fmtDateTime(syncStatus?.ultimoWebhook ?? null)}</span></p>
            <p>Última sincronização manual: <span className="text-slate-300">{fmtDateTime(syncStatus?.ultimaSync ?? null)}</span></p>
          </div>

          {syncResult && (
            <div className="mb-3 text-sm px-3 py-2 rounded-lg text-emerald-400 bg-emerald-950/40 border border-emerald-800/60">
              Sincronizado: {syncResult.pessoas} pessoas, {syncResult.centros} centros, {syncResult.contas} contas
              {" "}({(syncResult.duracaoMs / 1000).toFixed(1)}s)
              {syncResult.erros && syncResult.erros.length > 0 && (
                <p className="text-amber-400 mt-1">Avisos: {syncResult.erros.join("; ")}</p>
              )}
            </div>
          )}

          {syncErro && (
            <div className="mb-3 text-sm px-3 py-2 rounded-lg text-red-400 bg-red-950/40 border border-red-800/60">
              {syncErro}
            </div>
          )}

          <button
            onClick={sincronizar}
            disabled={sincronizando}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
          >
            {sincronizando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            {sincronizando ? "Sincronizando..." : "Sincronizar Agora"}
          </button>
          <p className="text-xs text-slate-500 mt-2">
            Busca clientes, centros de custo e contas bancárias do F360 e armazena localmente.
            Títulos financeiros chegam automaticamente via webhook.
          </p>
        </div>

        {/* Metas Mensais */}
        <div className="border border-slate-700/60 rounded-xl p-6" style={{ backgroundColor: "var(--bg-card)" }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-orange-600/20 border border-orange-600/30 rounded-lg flex items-center justify-center">
              <Target size={16} className="text-orange-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-200">Metas Mensais</h2>
              <p className="text-xs text-slate-400">Define metas de receita e despesa por mês</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Mês</label>
              <select
                value={metaMes}
                onChange={(e) => { setMetaMes(Number(e.target.value)); setMetaMsg(null); }}
                className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 border border-slate-600 bg-slate-800 focus:outline-none focus:border-orange-500"
              >
                {MESES.map((m, i) => (
                  <option key={i + 1} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Ano</label>
              <input
                type="number"
                value={metaAno}
                onChange={(e) => { setMetaAno(Number(e.target.value)); setMetaMsg(null); }}
                min={2020}
                max={2100}
                className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 border border-slate-600 bg-slate-800 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Meta de Receita (R$)</label>
              <input
                type="number"
                value={metaReceita}
                onChange={(e) => { setMetaReceita(e.target.value); setMetaMsg(null); }}
                placeholder="Ex: 80000"
                min={0}
                className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 border border-slate-600 bg-slate-800 focus:outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Limite de Despesa (R$)</label>
              <input
                type="number"
                value={metaDespesa}
                onChange={(e) => { setMetaDespesa(e.target.value); setMetaMsg(null); }}
                placeholder="Ex: 50000"
                min={0}
                className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-orange-500 border border-slate-600 bg-slate-800"
              />
            </div>
          </div>

          {metaMsg && (
            <p className={`mb-3 text-sm px-3 py-2 rounded-lg border ${metaMsg.tipo === "ok" ? "text-emerald-400 bg-emerald-950/40 border-emerald-800/60" : "text-red-400 bg-red-950/40 border-red-800/60"}`}>
              {metaMsg.texto}
            </p>
          )}

          <button
            onClick={salvarMetas}
            disabled={salvandoMeta || (!metaReceita && !metaDespesa)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
          >
            {salvandoMeta && <Loader2 size={14} className="animate-spin" />}
            Salvar Metas
          </button>
          <p className="text-xs text-slate-500 mt-2">
            As metas aparecem no Dashboard como barras de progresso. Você pode definir metas para qualquer mês do ano.
          </p>
        </div>

      </div>
    </div>
  );
}
