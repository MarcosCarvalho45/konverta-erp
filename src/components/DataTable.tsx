import { cn } from "@/lib/utils";

export type Column<T> = {
  key: keyof T | string;
  label: string;
  align?: "left" | "right" | "center";
  render?: (row: T) => React.ReactNode;
};

type Props<T> = {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  rowKey: (row: T) => string;
};

export function DataTable<T>({
  columns,
  data,
  loading,
  emptyMessage = "Nenhum registro encontrado.",
  rowKey,
}: Props<T>) {
  return (
    <div className="overflow-auto rounded-xl border border-slate-700/60" style={{ backgroundColor: "var(--bg-card)" }}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-700/60" style={{ backgroundColor: "var(--bg-base)" }}>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={cn(
                  "px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center",
                  !col.align && "text-left"
                )}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b border-slate-700/40">
                {columns.map((col) => (
                  <td key={String(col.key)} className="px-4 py-3">
                    <div className="h-4 rounded animate-pulse" style={{ backgroundColor: "var(--border)" }} />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-12 text-center text-slate-500"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-slate-700/40 hover:bg-slate-700/20 transition-colors"
              >
                {columns.map((col) => {
                  const value = col.render
                    ? col.render(row)
                    : (row[col.key as keyof T] as React.ReactNode);
                  return (
                    <td
                      key={String(col.key)}
                      className={cn(
                        "px-4 py-3 text-slate-300",
                        col.align === "right" && "text-right",
                        col.align === "center" && "text-center"
                      )}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
