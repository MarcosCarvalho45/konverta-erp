"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable, Column } from "@/components/DataTable";

type LogEntry = {
  id: string;
  userId: string;
  userEmail: string;
  acao: string;
  entidade: string | null;
  entidadeId: string | null;
  detalhes: string | null;
  createdAt: string;
};

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const columns: Column<LogEntry>[] = [
  { key: "createdAt", label: "Data/Hora", render: (r) => <span className="text-xs font-mono">{fmtDateTime(r.createdAt)}</span> },
  { key: "userEmail", label: "Usuário", render: (r) => <span className="text-xs">{r.userEmail}</span> },
  { key: "acao", label: "Ação", render: (r) => <span className="text-xs font-semibold text-orange-400">{r.acao}</span> },
  { key: "entidade", label: "Entidade", render: (r) => r.entidade ? <span className="text-xs text-slate-400">{r.entidade}{r.entidadeId ? ` #${r.entidadeId.slice(0, 8)}` : ""}</span> : <span className="text-slate-600">—</span> },
  { key: "detalhes", label: "Detalhes", render: (r) => r.detalhes ? <span className="text-xs text-slate-500 truncate max-w-xs block">{r.detalhes}</span> : <span className="text-slate-600">—</span> },
];

export default function Auditoria() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/auditoria")
      .then((r) => r.ok ? r.json() : null)
      .then((d: { logs: LogEntry[] } | null) => { if (d) setLogs(d.logs); })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--bg-base)" }}>
      <PageHeader title="Auditoria" description="Log de atividades dos usuários" />
      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        rowKey={(r) => r.id}
        emptyMessage="Nenhuma atividade registrada ainda."
      />
    </div>
  );
}
