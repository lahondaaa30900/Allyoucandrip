"use client";
import React, { useEffect, useState } from "react";

type Item = {
  id: number;
  qty: number;
  variant: {
    id: number;
    name: string;
    // ⚠️ on ne met PAS le stock ici pour ne rien exposer
    product: { name: string; priceCents: number; imageUrl: string | null; slug: string };
  };
};
type Cart = { id: number; items: Item[] };

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/cart");
    const data = await res.json();
    setCart(data.cart);
    setLoading(false);
  }

  async function setQty(variantId: number, qty: number) {
    // on ne limite pas côté UI ; l'API clamp au stock sans révéler la quantité
    await fetch("/api/cart/set", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, qty: Math.max(0, Math.floor(qty || 0)) }),
    });
    load();
  }

  useEffect(() => { load(); }, []);

  if (loading) return <div>Chargement...</div>;
  if (!cart || cart.items.length === 0) return <div>Votre panier est vide.</div>;

  const total = cart.items.reduce((s, i) => s + i.qty * i.variant.product.priceCents, 0);

  return (
    <main>
      <h1 className="text-2xl font-bold mb-4">Panier</h1>
      <div className="space-y-3">
        {cart.items.map((i) => (
          <div key={i.id} className="card flex items-center gap-4">
            {i.variant.product.imageUrl && (
              <img src={i.variant.product.imageUrl} alt={i.variant.product.name} width={96} height={96} />
            )}
            <div className="flex-1">
              <div className="font-semibold">{i.variant.product.name}</div>
              <div className="opacity-80 text-sm">Taille/Pointure: {i.variant.name}</div>
              <div className="opacity-70 text-sm">{(i.variant.product.priceCents / 100).toFixed(2)} €</div>
            </div>
            <input
              type="number"
              min={0}
              value={i.qty}
              onChange={(e) => setQty(i.variant.id, Number((e.target as HTMLInputElement).value))}
              className="input w-20"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-6">
        <div className="text-lg font-semibold">Total: {(total / 100).toFixed(2)} €</div>
        <a href="/checkout" className="btn btn-primary">Passer commande</a>
      </div>
    </main>
  );
}
