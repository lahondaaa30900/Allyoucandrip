import { prisma } from "@/src/lib/prisma";
import { cookies, headers } from "next/headers";
import { readUserIdFromCookie } from "@/src/lib/auth";
import { randomBytes } from "crypto";
import { redirect } from "next/navigation";

export default async function CheckoutPage() {
  async function placeOrder(formData: FormData) {
    "use server";
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const address1 = String(formData.get("address1") || "").trim();
    const city = String(formData.get("city") || "").trim();
    const postalCode = String(formData.get("postalCode") || "").trim();
    const country = String(formData.get("country") || "").trim();

    const cookieStore = cookies();
    let sid = cookieStore.get("sid")?.value;
    if (!sid) {
      sid = randomBytes(16).toString("hex");
      const isProd = process.env.NODE_ENV === "production";
      cookieStore.set("sid", sid, {
        httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
      });
    }
    const uid = await readUserIdFromCookie(headers().get("cookie") || "");

    const cart = await prisma.cart.findFirst({
      where: uid ? { userId: uid } : { sessionId: sid },
      include: { items: { include: { variant: { include: { product: true } } } } },
    });
    if (!cart || cart.items.length === 0) redirect("/cart");

    for (const it of cart.items) {
      if (it.qty > it.variant.stock) {
        throw new Error(`Stock insuffisant pour ${it.variant.product.name} (${it.variant.name})`);
      }
    }
    const totalCents = cart.items.reduce((s, it) => s + it.qty * it.variant.product.priceCents, 0);

    for (const it of cart.items) {
      await prisma.variant.update({ where: { id: it.variantId }, data: { stock: { decrement: it.qty } } });
    }

    const order = await prisma.order.create({
      data: {
        userId: uid || null,
        totalCents,
        customerName: name,
        customerEmail: email,
        address1, city, postalCode, country,
        items: {
          create: cart.items.map((it) => ({
            productId: it.variant.product.id,
            variantId: it.variantId,
            qty: it.qty,
            priceCents: it.variant.product.priceCents,
          })),
        },
      },
    });

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    redirect(`/order/${order.id}`);
  }

  return (
    <main className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Checkout</h1>
      <form action={placeOrder} className="space-y-3">
        <input name="name" placeholder="Nom complet" required className="input w-full" />
        <input name="email" type="email" placeholder="Email" required className="input w-full" />
        <input name="address1" placeholder="Adresse" required className="input w-full" />
        <div className="grid grid-cols-2 gap-3">
          <input name="city" placeholder="Ville" required className="input w-full" />
          <input name="postalCode" placeholder="Code postal" required className="input w-full" />
        </div>
        <input name="country" placeholder="Pays" required className="input w-full" />
        <button className="btn btn-primary mt-2 w-full">Passer commande</button>
      </form>
    </main>
  );
}
