import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { readUserIdFromCookie } from "@/src/lib/auth";
import { randomBytes } from "crypto";

async function ensureSession(req: Request, res: NextResponse) {
  const h = req.headers.get("cookie") || "";
  const m = h.match(/(?:^|; )sid=([^;]+)/);
  let sid = m ? decodeURIComponent(m[1]) : null;

  if (!sid) {
    sid = randomBytes(16).toString("hex");
    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set("sid", sid, {
      httpOnly: true,
      secure: isProd, // secure seulement en prod
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  const uid = await readUserIdFromCookie(h);
  return { sid, uid };
}

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  const { sid, uid } = await ensureSession(req, res);

  const body = await req.json();
  const variantId = Number(body?.variantId);
  const qty = Math.max(1, Number(body?.qty || 1));

  if (!Number.isFinite(variantId) || variantId <= 0) {
    return NextResponse.json({ error: "variantId invalide" }, { status: 400 });
  }

  let cart = await prisma.cart.findFirst({ where: uid ? { userId: uid } : { se
