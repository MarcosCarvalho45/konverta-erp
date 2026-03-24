"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  CreditCard,
  Receipt,
  BarChart3,
  ArrowUpCircle,
  ArrowDownCircle,
  Settings,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  Sun,
  Moon,
  TrendingUp,
  Users2,
  FileCheck,
  ScrollText,
  CheckSquare,
  Calendar,
  ShieldCheck,
  Kanban,
  Building2,
  UserPlus,
  LogIn,
  Trophy,
  Dumbbell,
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";

type Me = { name: string; email: string; role: string } | null;

// Chevron Konverta em SVG
function KonvertaIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <polygon points="10,10 55,10 90,50 55,90 10,90 45,50" fill="#f26522" />
    </svg>
  );
}

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  adminOnly?: boolean;
  badge?: number;
};

type NavGroup = {
  label?: string;
  items: NavItem[];
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [me, setMe] = useState<Me>(null);
  const [alertCount, setAlertCount] = useState(0);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.ok ? r.json() : null)
      .then((d: Me) => setMe(d))
      .catch(() => null);

    fetch("/api/alertas/count")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { total: number } | null) => { if (d) setAlertCount(d.total); })
      .catch(() => null);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const initials = me?.name
    ? me.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  const navGroups: NavGroup[] = [
    {
      label: "Comercial",
      items: [
        { href: "/pipeline", label: "Pipeline", icon: Kanban },
        { href: "/empresas", label: "Empresas", icon: Building2 },
        { href: "/contatos", label: "Contatos", icon: UserPlus },
        { href: "/orcamentos", label: "Orçamentos", icon: FileCheck },
        { href: "/contratos", label: "Contratos", icon: ScrollText },
        { href: "/tarefas", label: "Tarefas", icon: CheckSquare },
      ],
    },
    {
      label: "Financeiro",
      items: [
        { href: "/", label: "Dashboard", icon: LayoutDashboard },
        { href: "/alertas", label: "Alertas", icon: Bell, badge: alertCount },
        { href: "/fluxo-caixa", label: "Fluxo de Caixa", icon: TrendingUp },
        { href: "/financeiro", label: "Financeiro", icon: FileText },
        { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
        { href: "/calendario", label: "Calendário", icon: Calendar },
        { href: "/pessoas", label: "Clientes F360", icon: Users2 },
      ],
    },
    {
      label: "Operacional",
      items: [
        { href: "/entradas", label: "Entradas", icon: LogIn },
        { href: "/gamificacao", label: "Gamificação", icon: Trophy },
        { href: "/personais", label: "Controle de Personais", icon: Dumbbell },
        { href: "/cartoes", label: "Cartões", icon: CreditCard },
        { href: "/notas", label: "Notas Fiscais", icon: Receipt },
        { href: "/cobrancas", label: "Cobranças", icon: ArrowDownCircle },
        { href: "/pagamentos", label: "Pagamentos", icon: ArrowUpCircle },
      ],
    },
    {
      label: "Sistema",
      items: [
        { href: "/config", label: "Configurações", icon: Settings },
        { href: "/admin/usuarios", label: "Usuários", icon: Users, adminOnly: true },
        { href: "/admin/auditoria", label: "Auditoria", icon: ShieldCheck, adminOnly: true },
      ],
    },
  ];

  return (
    <aside
      style={{ background: "linear-gradient(180deg, #0a1020 0%, #0b1322 100%)", borderRight: "1px solid #1e3050" }}
      className={cn(
        "flex flex-col text-white transition-all duration-200 shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16" style={{ borderBottom: "1px solid #1e3050" }}>
        <div className="flex items-center justify-center shrink-0">
          <KonvertaIcon size={28} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-black leading-tight text-white truncate tracking-tight" style={{ letterSpacing: "-0.02em" }}>
              Konverta
            </p>
            <p className="text-xs truncate" style={{ color: "#64748b" }}>ERP Comercial</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 flex flex-col gap-0.5 overflow-y-auto">
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {/* Group label */}
            {group.label && !collapsed && (
              <p className="text-xs font-semibold uppercase tracking-widest px-3 pt-3 pb-1" style={{ color: "#3d5070", letterSpacing: "0.1em" }}>
                {group.label}
              </p>
            )}
            {group.items
              .filter((item) => !item.adminOnly || me?.role === "admin")
              .map(({ href, label, icon: Icon, badge }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    title={collapsed ? label : undefined}
                    className={cn(
                      "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                      active ? "text-white" : "hover:text-slate-200"
                    )}
                    style={active
                      ? { backgroundColor: "rgba(242,101,34,0.12)", color: "#f26522" }
                      : { color: "#4a6080" }
                    }
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                        style={{ backgroundColor: "#f26522" }}
                      />
                    )}
                    <div className="relative shrink-0">
                      <Icon
                        size={17}
                        style={{ color: active ? "#f26522" : "#4a6080" }}
                      />
                      {badge != null && badge > 0 && (
                        <span
                          className="absolute -top-1.5 -right-1.5 text-white text-xs font-bold rounded-full flex items-center justify-center"
                          style={{ backgroundColor: "#dc2626", minWidth: 14, height: 14, fontSize: 9, padding: "0 3px" }}
                        >
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </div>
                    {!collapsed && <span className="truncate">{label}</span>}
                    {!collapsed && badge != null && badge > 0 && (
                      <span
                        className="ml-auto text-xs font-bold px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: "rgba(220,38,38,0.2)", color: "#f87171", fontSize: 10 }}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
          </div>
        ))}
      </nav>

      {/* Footer: usuário + logout + collapse */}
      <div style={{ borderTop: "1px solid #1e3050" }} className="pt-3 pb-3 px-2 flex flex-col gap-1">
        {me && (
          <div className={cn("flex items-center gap-2.5 px-2 py-2 rounded-lg", collapsed && "justify-center")}>
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: "rgba(242,101,34,0.15)", border: "1px solid rgba(242,101,34,0.3)" }}
            >
              <span className="text-xs font-bold" style={{ color: "#f26522" }}>{initials}</span>
            </div>
            {!collapsed && (
              <div className="overflow-hidden flex-1">
                <p className="text-xs font-semibold text-slate-200 truncate">{me.name}</p>
                <p className="text-xs truncate" style={{ color: "#64748b" }}>{me.email}</p>
              </div>
            )}
          </div>
        )}

        <button
          onClick={logout}
          title="Sair"
          className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all", collapsed && "justify-center")}
          style={{ color: "#4a6080" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.1)"; e.currentTarget.style.color = "#f87171"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ""; e.currentTarget.style.color = "#4a6080"; }}
        >
          <LogOut size={15} className="shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>

        <button
          onClick={toggleTheme}
          title={theme === "dark" ? "Modo claro" : "Modo escuro"}
          className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all", collapsed && "justify-center")}
          style={{ color: "#4a6080" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#94a3b8"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ""; e.currentTarget.style.color = "#4a6080"; }}
        >
          {theme === "dark" ? <Sun size={15} className="shrink-0" /> : <Moon size={15} className="shrink-0" />}
          {!collapsed && <span>{theme === "dark" ? "Modo claro" : "Modo escuro"}</span>}
        </button>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all", collapsed ? "justify-center" : "")}
          style={{ color: "#4a6080" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#94a3b8"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ""; e.currentTarget.style.color = "#4a6080"; }}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          {!collapsed && <span>Recolher</span>}
        </button>
      </div>
    </aside>
  );
}
