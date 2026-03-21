import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  dataInicio: z.string().optional(),
  dataFim: z.string().optional(),
  pagina: z.coerce.number().int().positive().default(1),
});

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const { listarParcelasCartoes } = await import("@/lib/f360");
    const data = await listarParcelasCartoes(parsed.data);
    return NextResponse.json(data);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Erro ao buscar parcelas de cartões" },
      { status: 500 }
    );
  }
}
