import { prisma } from "@/src/lib/prisma";

export default async function OrderPage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  if (!order) return <div>Commande introuvable.</div>;

  return (
    <main className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Commande #{order.id}</h1>

      <div className="card mb-4">
        <div className="font-semibold mb-1">Adresse</div>
        <div>{order.customerName}</div>
        <div>{order.address1}</div>
        <div>{order.postalCode} {order.city}</div>
        <div>{order.country}</div>
        <div className="opacity-70 mt-1">{order.customerEmail}</div>
      </div>

      <div className="space-y-3">
        {order.items.map((it) => (
          <div key={it.id} className="card flex items-center gap-4">
            {it.variant.product.imageUrl && (
              <img src={it.variant.product.imageUrl} alt={it.variant.product.name} width={96} height={96} />
            )}
            <div className="flex-1">
              <div className="font-semibold">{it.variant.product.name}</div>
              <div className="opacity-80 text-sm">Taille/Pointure: {it.variant.name}</div>
              <div className="opacity-70 text-sm">{(it.priceCents / 100).toFixed(2)} €</div>
            </div>
            <div>x{it.qty}</div>
          </div>
        ))}
      </div>

      <div className="text-right mt-6 text-lg font-semibold">
        Total: {(order.totalCents / 100).toFixed(2)} €
      </div>
    </main>
  );
}
