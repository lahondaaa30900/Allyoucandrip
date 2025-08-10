import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import bcrypt from "bcrypt";
import { createUserCookie } from "@/src/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const lower = String(email).toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: lower } });
  if (!user) return NextResponse.json({ error: "Identifiants invalides" }, { status: 401 });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return NextResponse.json({ error: "Identifiants invalides" }, { status: 401 });

  const token = await createUserCookie(user.id);
  const isProd = process.env.NODE_ENV === "production";
  const res = NextResponse.json({ ok: true });
  res.cookies.set("user", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
