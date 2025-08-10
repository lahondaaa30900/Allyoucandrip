import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { readUserIdFromCookie } from "@/src/lib/auth";

export async function POST(req: Request) {
  const body = await req.json();
  const variantId = Number(body?.variantId);
  const qty = Math.max(0, Number(body?.qty || 0));
  const h = req.headers.get("cookie") || "";
  const uid = await readUserIdFromCookie(h);
  const m = h.match(/(?:^|; )sid=([^;]+)/);
  const sid = m ? decodeURIComponent(m[1]) : null;

  if (!Number.isFinite(variantId) || variantId <= 0) {
    return NextResponse.json({ error: "variantId invalide" }, { status: 400 });
  }

  const cart = await prisma.cart.findFirst({ where: uid ? { userId: uid } : { sessionId: sid! } });
  if (!cart) return NextResponse.json({ error: "Cart not found" }, { status: 404 });

  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
  });

  const variant = await prisma.variant.findUnique({ where: { id: variantId }, select: { stock: true } });
  if (!variant) return NextResponse.json({ error: "Variant inconnu" }, { status: 404 });

  const safeQty = Math.min(qty, variant.stock);

  if (!existing && safeQty === 0) return NextResponse.json({ ok: true });
  if (safeQty === 0) {
    await prisma.cartItem.delete({ where: { id: existing!.id } });
  } else if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { qty: safeQty } });
  } else {
    await prisma.cartItem.create({ data: { cartId: cart.id, variantId, qty: safeQty } });
  }

  return NextResponse.json({ ok: true });
}
