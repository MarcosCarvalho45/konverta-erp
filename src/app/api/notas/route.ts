import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  dataInicio: z.string().optional(),
  dataFim: z.string().optional(),
  tipo: z.string().optional(),
  pagina: z.coerce.number().int().positive().default(1),
});

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const { listarNotas } = await import("@/lib/f360");
    const data = await listarNotas(parsed.data);
    return NextResponse.json(data);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Erro ao buscar notas fiscais" },
      { status: 500 }
    );
  }
}
