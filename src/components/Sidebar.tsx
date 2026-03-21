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
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

type Me = { name: string; email: string; role: string } | null;

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/financeiro", label: "Financeiro", icon: FileText },
  { href: "/cartoes", label: "Cartões", icon: CreditCard },
  { href: "/notas", label: "Notas Fiscais", icon: Receipt },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/cobrancas", label: "Cobranças", icon: ArrowDownCircle },
  { href: "/pagamentos", label: "Pagamentos", icon: ArrowUpCircle },
  { href: "/config", label: "Configurações", icon: Settings },
];

// Chevron Konverta em SVG
function KonvertaIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <polygon points="10,10 55,10 90,50 55,90 10,90 45,50" fill="#f26522" />
    </svg>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [me, setMe] = useState<Me>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.ok ? r.json() : null)
      .then((d: Me) => setMe(d))
      .catch(() => null);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const initials = me?.name
    ? me.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  const allNavItems = me?.role === "admin"
    ? [...navItems, { href: "/admin/usuarios", label: "Usuários", icon: Users }]
    : navItems;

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
      <nav className="flex-1 py-3 px-2 flex flex-col gap-0.5">
        {allNavItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                active
                  ? "text-white"
                  : "hover:text-slate-200"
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
              <Icon
                size={17}
                className="shrink-0"
                style={{ color: active ? "#f26522" : "#4a6080" }}
              />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer: usuário + logout + collapse */}
      <div style={{ borderTop: "1px solid #1e3050" }} className="pt-3 pb-3 px-2 flex flex-col gap-1">
        {/* Info do usuário */}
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

        {/* Logout */}
        <button
          onClick={logout}
          title="Sair"
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all",
            collapsed && "justify-center"
          )}
          style={{ color: "#4a6080" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.1)"; e.currentTarget.style.color = "#f87171"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ""; e.currentTarget.style.color = "#4a6080"; }}
        >
          <LogOut size={15} className="shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all",
            collapsed ? "justify-center" : ""
          )}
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
