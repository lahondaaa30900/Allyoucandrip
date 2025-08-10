import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { readUserIdFromCookie } from "@/src/lib/auth";
import { randomBytes } from "crypto";

async function ensureSession(req: Request, res: NextResponse) {
  const cookieHeader = req.headers.get("cookie") || "";
  const m = cookieHeader.match(/(?:^|; )sid=([^;]+)/);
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

  const uid = await readUserIdFromCookie(cookieHeader || null);
  return { sid, uid };
}

export async function GET(req: Request) {
  const res = NextResponse.json({ ok: true });
  const { sid, uid } = await ensureSession(req, res);

  const cart = await prisma.cart.findFirst({
    where: uid ? { userId: uid } : { sessionId: sid! },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });

  return NextResponse.json({ cart }, { headers: res.headers });
}
