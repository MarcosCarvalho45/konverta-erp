import { cn } from "@/lib/utils";

type BadgeVariant = "green" | "red" | "yellow" | "blue" | "gray" | "purple";

const variantClasses: Record<BadgeVariant, string> = {
  green:  "bg-emerald-950/60 text-emerald-400 border border-emerald-800/60",
  red:    "bg-red-950/60 text-red-400 border border-red-800/60",
  yellow: "bg-amber-950/60 text-amber-400 border border-amber-800/60",
  blue:   "bg-blue-950/60 text-blue-400 border border-blue-800/60",
  gray:   "bg-slate-800/60 text-slate-400 border border-slate-700/60",
  purple: "bg-violet-950/60 text-violet-400 border border-violet-800/60",
};

const dotColors: Record<BadgeVariant, string> = {
  green:  "bg-emerald-400",
  red:    "bg-red-400",
  yellow: "bg-amber-400",
  blue:   "bg-blue-400",
  gray:   "bg-slate-400",
  purple: "bg-violet-400",
};

const statusMap: Record<string, BadgeVariant> = {
  pago: "green",
  paga: "green",
  liquidado: "green",
  liquidada: "green",
  recebido: "green",
  recebida: "green",
  pendente: "yellow",
  "a vencer": "blue",
  vencido: "red",
  vencida: "red",
  cancelado: "gray",
  cancelada: "gray",
  processando: "purple",
  "em processamento": "purple",
};

type Props = {
  status: string;
  variant?: BadgeVariant;
};

export function Badge({ status, variant }: Props) {
  const resolvedVariant =
    variant ?? statusMap[status.toLowerCase()] ?? "gray";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap",
        variantClasses[resolvedVariant]
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColors[resolvedVariant])} />
      {status}
    </span>
  );
}
