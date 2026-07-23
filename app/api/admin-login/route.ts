import { NextResponse } from "next/server";
import { checkAdminPassword, createSessionToken, ADMIN_SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const { password } = await request.json();
  const expected = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!expected || !secret) {
    return NextResponse.json({ error: "Configurazione admin mancante" }, { status: 500 });
  }

  if (typeof password !== "string" || !checkAdminPassword(password, expected)) {
    return NextResponse.json({ error: "Password errata" }, { status: 401 });
  }

  const token = await createSessionToken(secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}
