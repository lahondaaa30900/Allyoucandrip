import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import bcrypt from "bcrypt";
import { createUserCookie } from "@/src/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  if (!email || !password || password.length < 6)
    return NextResponse.json({ error: "Email et mot de passe (>=6) requis" }, { status: 400 });

  const lower = String(email).toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email: lower } });
  if (exists) return NextResponse.json({ error: "Email déjà utilisé" }, { status: 400 });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email: lower, passwordHash } });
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
