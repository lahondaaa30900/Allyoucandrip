import { prisma } from "@/src/lib/prisma";
import { cookies, headers } from "next/headers";
import { readUserIdFromCookie } from "@/src/lib/auth";
import { randomBytes } from "crypto";
import { redirect } from "next/navigation";

async function getProduct(slug: string) {
  return prisma.product.findUnique({ where: { slug }, include: { variants: true } });
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product) return <div>Produit introuvable.</div>;

  async function addToCart(formData: FormData) {
    "use server";
    const variantId = Number(formData.get("variantId"));
    const qty = Math.max(1, Number(formData.get("qty") || 1));

    const cookieStore = cookies();
    const cookieHeader = headers().get("cookie") || "";
    const uid = await readUserIdFromCookie(cookieHeader);

    // Assurer une session (sid)
    let sid = cookieStore.get("sid")?.value;
    if (!sid) {
      sid = randomBytes(16).toString("hex");
      const isProd = process.env.NODE_ENV === "production";
      cookieStore.set("sid", sid, {
        httpOnly: true,
        secure: isProd, // secure seulement en prod
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    // Panier: récupérer ou créer
    let cart = await prisma.cart.findFirst({
      where: uid ? { userId: uid } : { sessionId: sid },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: uid ? { userId: uid } : { sessionId: sid },
      });
    }

    // Protections dispo/stock (sans exposer la quantité)
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
    });

    const variant = await prisma.variant.findUnique({
      where: { id: variantId },
      select: { stock: true, status: true },
    });

    if (!variant || variant.status !== "ACTIVE" || variant.stock <= 0) {
      throw new Error("Indisponible pour le moment");
    }

    const desired = (existing?.qty || 0) + qty;
    const newQty = Math.min(desired, variant.stock);

    if (existing) {
      await prisma.cartItem.update({ where: { id: existing.id }, data: { qty: newQty } });
    } else {
      await prisma.cartItem.create({ data: { cartId: cart.id, variantId, qty: newQty } });
    }

    redirect("/cart");
  }

  // 1ère variante dispo
  const firstVariantId = product.variants.find(v => v.status === "ACTIVE" && v.stock > 0)?.id;

  return (
    <main className="grid md:grid-cols-2 gap-6">
      <div className="card">
        {product.imageUrl && <img src={product.imageUrl} alt={product.name} width={800} height={600} />}
      </div>
      <div>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <div className="opacity-70 mt-2">{(product.priceCents / 100).toFixed(2)} €</div>
        <p className="mt-4 opacity-80">{product.description || "—"}</p>

        <form action={addToCart} className="mt-6 flex gap-2 items-center">
          <select name="variantId" defaultValue={firstVariantId} className="input w-48">
            {product.variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.status !== "ACTIVE" || v.stock === 0}>
                {v.name} {v.status !== "ACTIVE" || v.stock === 0 ? "(indisponible)" : ""}
              </option>
            ))}
          </select>
          <input name="qty" defaultValue="1" min="1" step="1" className="input w-20" />
          <button className="btn btn-primary">Ajouter au panier</button>
        </form>
      </div>
    </main>
  );
}
