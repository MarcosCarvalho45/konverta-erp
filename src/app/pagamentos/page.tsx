"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Loader2, Send, QrCode, Landmark, Clock } from "lucide-react";

const ITAU_CONFIGURADO = Boolean(process.env.NEXT_PUBLIC_ITAU_HABILITADO);

type Tab = "pix_chave" | "pix_dados" | "boleto";

export default function Pagamentos() {
  const [tab, setTab] = useState<Tab>("pix_chave");
  const [loading, setLoading] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    valor: "",
    destNome: "",
    destDoc: "",
    destChavePix: "",
    destBanco: "",
    destAgencia: "",
    destConta: "",
    codigoBarras: "",
    descricao: "",
  });

  function setField(k: keyof typeof form, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function pagar() {
    setLoading(true);
    setErro(null);
    setSucesso(null);
    try {
      const r = await fetch("/api/pagamentos/pagar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tipo: tab }),
      });
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? "Erro ao processar pagamento");
      setSucesso(json.e2eId ?? json.paymentId ?? "Pagamento enviado com sucesso!");
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { key: "pix_chave" as Tab, label: "PIX por Chave", icon: <QrCode size={16} /> },
    { key: "pix_dados" as Tab, label: "PIX / TED", icon: <Landmark size={16} /> },
    { key: "boleto" as Tab, label: "Boleto", icon: <Send size={16} /> },
  ];

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader
        title="Pagamentos"
        description="Realize pagamentos via PIX, TED ou boleto"
      />

      {!ITAU_CONFIGURADO && (
        <div className="mb-6 flex items-start gap-4 rounded-xl p-5 max-w-xl" style={{ backgroundColor: "rgba(242,101,34,0.08)", border: "1px solid rgba(242,101,34,0.25)" }}>
          <Clock size={20} className="shrink-0 mt-0.5" style={{ color: "#f26522" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#f26522" }}>Módulo em implantação</p>
            <p className="text-sm text-slate-400 mt-1">
              Aguardando credenciais Itaú API (<code className="text-slate-300">ITAU_CLIENT_ID</code>, <code className="text-slate-300">ITAU_CLIENT_SECRET</code> e certificados mTLS).
              Assim que configuradas, os pagamentos PIX, TED e boleto serão habilitados.
            </p>
          </div>
        </div>
      )}

      <div className="max-w-xl" style={{ opacity: ITAU_CONFIGURADO ? 1 : 0.4, pointerEvents: ITAU_CONFIGURADO ? "auto" : "none" }}>
        <div className="card-dark p-6">
          <div className="tab-group mb-6">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setSucesso(null); setErro(null); }}
                className={`tab-btn${tab === t.key ? " active" : ""}`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block mb-1">Nome do Destinatário *</label>
              <input type="text" value={form.destNome} onChange={(e) => setField("destNome", e.target.value)} placeholder="Nome completo" />
            </div>

            {tab === "pix_chave" && (
              <div>
                <label className="block mb-1">Chave PIX *</label>
                <input type="text" value={form.destChavePix} onChange={(e) => setField("destChavePix", e.target.value)} placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" />
              </div>
            )}

            {tab === "pix_dados" && (
              <>
                <div>
                  <label className="block mb-1">CPF / CNPJ</label>
                  <input type="text" value={form.destDoc} onChange={(e) => setField("destDoc", e.target.value)} placeholder="000.000.000-00" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1">
                    <label className="block mb-1">Banco</label>
                    <input type="text" value={form.destBanco} onChange={(e) => setField("destBanco", e.target.value)} placeholder="341" />
                  </div>
                  <div>
                    <label className="block mb-1">Agência</label>
                    <input type="text" value={form.destAgencia} onChange={(e) => setField("destAgencia", e.target.value)} placeholder="0001" />
                  </div>
                  <div>
                    <label className="block mb-1">Conta</label>
                    <input type="text" value={form.destConta} onChange={(e) => setField("destConta", e.target.value)} placeholder="12345-6" />
                  </div>
                </div>
              </>
            )}

            {tab === "boleto" && (
              <div>
                <label className="block mb-1">Código de Barras *</label>
                <input type="text" value={form.codigoBarras} onChange={(e) => setField("codigoBarras", e.target.value)} placeholder="000 0 00000 0 00000 000000 0 00000000000000" style={{ fontFamily: "monospace" }} />
              </div>
            )}

            <div>
              <label className="block mb-1">Valor (R$) *</label>
              <input type="number" min="0.01" step="0.01" value={form.valor} onChange={(e) => setField("valor", e.target.value)} placeholder="0,00" />
            </div>

            <div>
              <label className="block mb-1">Descrição / Referência</label>
              <input type="text" value={form.descricao} onChange={(e) => setField("descricao", e.target.value)} placeholder="Pagamento referente a..." />
            </div>

            {erro && (
              <div className="text-sm text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2">
                {erro}
              </div>
            )}

            {sucesso && (
              <div className="text-sm text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 rounded-lg px-3 py-2">
                ✓ Pagamento enviado! ID: <span className="font-mono">{sucesso}</span>
              </div>
            )}

            <button
              onClick={pagar}
              disabled={loading || !form.destNome || !form.valor}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {loading ? "Enviando..." : "Confirmar Pagamento"}
            </button>

            <p className="text-xs text-slate-500 text-center">
              Os pagamentos são processados via Itaú API e são irreversíveis após confirmação.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
