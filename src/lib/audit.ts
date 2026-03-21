import { db } from "@/lib/db";

interface LogAuditParams {
  userId: string;
  userEmail: string;
  acao: string;
  entidade?: string;
  entidadeId?: string;
  detalhes?: string;
}

/**
 * Grava uma entrada no log de auditoria.
 * Falha silenciosamente para não interromper o fluxo principal.
 */
export async function logAudit(params: LogAuditParams): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        userId: params.userId,
        userEmail: params.userEmail,
        acao: params.acao,
        entidade: params.entidade ?? null,
        entidadeId: params.entidadeId ?? null,
        detalhes: params.detalhes ?? null,
      },
    });
  } catch {
    // Log não deve quebrar o fluxo principal
  }
}
