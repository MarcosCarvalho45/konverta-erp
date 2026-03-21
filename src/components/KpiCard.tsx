import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  valor: string;
  icon: LucideIcon;
  descricao?: string;
  accent?: "blue" | "green" | "red" | "yellow" | "purple";
};

const accentStyles: Record<string, { gradient: string; text: string; border: string }> = {
  blue:   { gradient: "linear-gradient(135deg, #c24e10 0%, #f26522 100%)", text: "text-orange-400",  border: "#f26522" },
  green:  { gradient: "linear-gradient(135deg, #065f46 0%, #10b981 100%)", text: "text-emerald-400", border: "#10b981" },
  red:    { gradient: "linear-gradient(135deg, #991b1b 0%, #ef4444 100%)", text: "text-red-400",     border: "#ef4444" },
  yellow: { gradient: "linear-gradient(135deg, #92400e 0%, #f59e0b 100%)", text: "text-amber-400",   border: "#f59e0b" },
  purple: { gradient: "linear-gradient(135deg, #4c1d95 0%, #8b5cf6 100%)", text: "text-violet-400",  border: "#8b5cf6" },
};

export function KpiCard({
  label,
  valor,
  icon: Icon,
  descricao,
  accent = "blue",
}: Props) {
  const style = accentStyles[accent];
  return (
    <div
      className="rounded-xl border border-slate-700/60 p-5 flex items-start gap-4 shadow-lg"
      style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderTopColor: style.border, borderTopWidth: 2 }}
    >
      <div
        className="p-2.5 rounded-xl shrink-0"
        style={{ background: style.gradient }}
      >
        <Icon size={20} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">
          {label}
        </p>
        <p className="text-2xl font-bold text-slate-100 truncate">{valor}</p>
        {descricao && (
          <p className="text-xs text-slate-500 mt-1 truncate">{descricao}</p>
        )}
      </div>
    </div>
  );
}
