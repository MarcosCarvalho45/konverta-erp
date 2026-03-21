import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (session) {
    await logAudit({ userId: session.sub, userEmail: session.email, acao: "logout" });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
