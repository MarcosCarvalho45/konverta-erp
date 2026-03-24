"use client";

import { usePathname, useRouter } from "next/navigation";
import { Bell, Sun, Moon, LogOut, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "@/components/ThemeProvider";

type Me = { name: string; email: string; role: string } | null;

const ROUTE_LABELS: Record<string, string[]> = {
  "/": ["Financeiro", "Dashboard"],
  "/pipeline": ["Comercial", "Pipeline"],
  "/empresas": ["Comercial", "Empresas"],
  "/contatos": ["Comercial", "Contatos"],
  "/orcamentos": ["Comercial", "Orçamentos"],
  "/contratos": ["Comercial", "Contratos"],
  "/tarefas": ["Comercial", "Tarefas"],
  "/alertas": ["Financeiro", "Alertas"],
  "/fluxo-caixa": ["Financeiro", "Fluxo de Caixa"],
  "/financeiro": ["Financeiro", "Financeiro"],
  "/relatorios": ["Financeiro", "Relatórios"],
  "/calendario": ["Financeiro", "Calendário"],
  "/pessoas": ["Financeiro", "Clientes F360"],
  "/entradas": ["Operacional", "Entradas"],
  "/gamificacao": ["Operacional", "Gamificação"],
  "/personais": ["Operacional", "Controle de Personais"],
  "/cartoes": ["Operacional", "Cartões"],
  "/notas": ["Operacional", "Notas Fiscais"],
  "/cobrancas": ["Operacional", "Cobranças"],
  "/pagamentos": ["Operacional", "Pagamentos"],
  "/config": ["Sistema", "Configurações"],
  "/admin/usuarios": ["Sistema", "Usuários"],
  "/admin/auditoria": ["Sistema", "Auditoria"],
};

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [me, setMe] = useState<Me>(null);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok ? r.json() : null).then((d: Me) => setMe(d)).catch(() => null);
    fetch("/api/alertas/count").then((r) => r.ok ? r.json() : null).then((d: { total: number } | null) => { if (d) setAlertCount(d.total); }).catch(() => null);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const breadcrumb = ROUTE_LABELS[pathname] ?? ["Sistema", pathname.split("/").filter(Boolean).pop() ?? ""];
  const initials = me?.name ? me.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase() : "?";

  return (
    <header
      className="flex items-center px-6 h-14 shrink-0 gap-4"
      style={{
        backgroundColor: "var(--bg-card)",
        borderBottom: "1px solid var(--border)",
        position: "sticky",
        top: 0,
        zIndex: 30,
      }}
    >
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>{breadcrumb[0]}</span>
        <ChevronRight size={12} style={{ color: "var(--text-muted)" }} />
        <span className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>{breadcrumb[1]}</span>
      </div>

      {/* Ações */}
      <div className="flex items-center gap-1">
        {/* Alertas */}
        <button
          onClick={() => router.push("/alertas")}
          className="relative flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--bg-base)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = ""; }}
          title="Alertas de vencimento"
        >
          <Bell size={16} />
          {alertCount > 0 && (
            <span
              className="absolute top-0.5 right-0.5 flex items-center justify-center text-white font-bold rounded-full"
              style={{ backgroundColor: "#dc2626", minWidth: 14, height: 14, fontSize: 9, padding: "0 3px" }}
            >
              {alertCount > 99 ? "99+" : alertCount}
            </span>
          )}
        </button>

        {/* Tema */}
        <button
          onClick={toggle}
          className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--bg-base)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = ""; }}
          title={theme === "dark" ? "Modo claro" : "Modo escuro"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Sair */}
        <button
          onClick={logout}
          className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(239,68,68,0.1)"; (e.currentTarget as HTMLButtonElement).style.color = "#f87171"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = ""; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)"; }}
          title="Sair"
        >
          <LogOut size={16} />
        </button>

        {/* Divisor */}
        <div className="w-px h-5 mx-1" style={{ backgroundColor: "var(--border)" }} />

        {/* Perfil */}
        {me && (
          <div className="flex items-center gap-2.5 pl-1">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
              style={{ backgroundColor: "rgba(242,101,34,0.15)", border: "1.5px solid rgba(242,101,34,0.4)", color: "#f26522" }}
            >
              {initials}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold leading-tight" style={{ color: "var(--text-primary)" }}>{me.name}</p>
              <p className="text-xs leading-tight" style={{ color: "var(--text-muted)" }}>{me.role === "admin" ? "Administrador" : "Usuário"}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
