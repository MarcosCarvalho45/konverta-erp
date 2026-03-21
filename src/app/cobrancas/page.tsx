"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { Loader2, QrCode, FileText, Zap, Clock } from "lucide-react";

const ITAU_CONFIGURADO = Boolean(process.env.NEXT_PUBLIC_ITAU_HABILITADO);
import { fmt } from "@/lib/utils";

type Tab = "pix" | "boleto" | "bolecode";

type CobrancaGerada = {
  tipo: Tab;
  valor: number;
  pagador: string;
  qrCode?: string;
  pdfUrl?: string;
  txid?: string;
  status: string;
};

export default function Cobrancas() {
  const [tab, setTab] = useState<Tab>("pix");
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<CobrancaGerada | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    pagadorNome: "",
    pagadorCpfCnpj: "",
    valor: "",
    vencimento: "",
    descricao: "",
  });

  function setField(k: keyof typeof form, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function gerar() {
    setLoading(true);
    setErro(null);
    setResultado(null);
    try {
      const endpoint =
        tab === "pix"
          ? "/api/pagamentos/pix/cobrar"
          : "/api/pagamentos/boleto";
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tipo: tab }),
      });
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? "Erro ao gerar cobrança");
      setResultado({ tipo: tab, valor: parseFloat(form.valor), pagador: form.pagadorNome, status: "pendente", ...json });
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "pix", label: "PIX", icon: <Zap size={16} /> },
    { key: "boleto", label: "Boleto", icon: <FileText size={16} /> },
    { key: "bolecode", label: "BoleCode", icon: <QrCode size={16} /> },
  ];

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Cobranças" description="Emitir cobranças via PIX, Boleto ou BoleCode" />

      {!ITAU_CONFIGURADO && (
        <div className="mb-6 flex items-start gap-4 rounded-xl p-5" style={{ backgroundColor: "rgba(242,101,34,0.08)", border: "1px solid rgba(242,101,34,0.25)" }}>
          <Clock size={20} className="shrink-0 mt-0.5" style={{ color: "#f26522" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#f26522" }}>Módulo em implantação</p>
            <p className="text-sm text-slate-400 mt-1">
              Aguardando credenciais Itaú API (<code className="text-slate-300">ITAU_CLIENT_ID</code>, <code className="text-slate-300">ITAU_CLIENT_SECRET</code> e certificados mTLS).
              Assim que configuradas no servidor, as cobranças via PIX e boleto serão habilitadas automaticamente.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" style={{ opacity: ITAU_CONFIGURADO ? 1 : 0.4, pointerEvents: ITAU_CONFIGURADO ? "auto" : "none" }}>
        {/* Formulário */}
        <div className="card-dark p-6">
          {/* Tabs */}
          <div className="tab-group mb-6">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setResultado(null); }}
                className={`tab-btn${tab === t.key ? " active" : ""}`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block mb-1">Nome do Pagador *</label>
              <input type="text" value={form.pagadorNome} onChange={(e) => setField("pagadorNome", e.target.value)} placeholder="Ex: João da Silva" />
            </div>
            <div>
              <label className="block mb-1">CPF / CNPJ</label>
              <input type="text" value={form.pagadorCpfCnpj} onChange={(e) => setField("pagadorCpfCnpj", e.target.value)} placeholder="000.000.000-00" />
            </div>
            <div>
              <label className="block mb-1">Valor (R$) *</label>
              <input type="number" min="0.01" step="0.01" value={form.valor} onChange={(e) => setField("valor", e.target.value)} placeholder="0,00" />
            </div>
            {(tab === "boleto" || tab === "bolecode") && (
              <div>
                <label className="block mb-1">Vencimento *</label>
                <input type="date" value={form.vencimento} onChange={(e) => setField("vencimento", e.target.value)} />
              </div>
            )}
            <div>
              <label className="block mb-1">Descrição</label>
              <input type="text" value={form.descricao} onChange={(e) => setField("descricao", e.target.value)} placeholder="Referente a..." />
            </div>

            {erro && (
              <div className="text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">
                {erro}
              </div>
            )}

            <button
              onClick={gerar}
              disabled={loading || !form.pagadorNome || !form.valor}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? "Gerando..." : `Gerar ${tab === "pix" ? "QR Code PIX" : tab === "boleto" ? "Boleto" : "BoleCode"}`}
            </button>
          </div>
        </div>

        {/* Resultado */}
        <div className="card-dark p-6 flex flex-col items-center justify-center min-h-64">
          {!resultado && !loading && (
            <div className="text-center text-slate-500">
              <QrCode size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm">Preencha o formulário e gere uma cobrança</p>
            </div>
          )}

          {loading && (
            <div className="text-center text-slate-500">
              <Loader2 size={48} className="mx-auto mb-3 animate-spin opacity-20" />
              <p className="text-sm">Gerando cobrança...</p>
            </div>
          )}

          {resultado && (
            <div className="w-full text-center">
              <div className="mb-4">
                <Badge status={resultado.status} />
              </div>
              <p className="text-2xl font-bold text-slate-100 mb-1">
                {fmt(resultado.valor)}
              </p>
              <p className="text-sm text-slate-400 mb-4">{resultado.pagador}</p>

              {resultado.qrCode && (
                <div className="rounded-xl p-4 mb-4" style={{ backgroundColor: "var(--bg-base)", border: "1px solid #334155" }}>
                  <p className="text-xs text-slate-400 mb-2 font-medium">Payload PIX</p>
                  <p className="text-xs font-mono break-all text-slate-300 select-all">
                    {resultado.qrCode}
                  </p>
                </div>
              )}

              {resultado.pdfUrl && (
                <a
                  href={resultado.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700"
                >
                  <FileText size={16} />
                  Baixar Boleto PDF
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
