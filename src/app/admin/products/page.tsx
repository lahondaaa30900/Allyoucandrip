import { prisma } from "@/src/lib/prisma";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: { variants: true },
    orderBy: { id: "asc" },
  });

  async function setStatus(formData: FormData) {
    "use server";
    const variantId = Number(formData.get("variantId"));
    const status = String(formData.get("status")) as "ACTIVE" | "RUPTURE";
    if (!variantId || !["ACTIVE", "RUPTURE"].includes(status)) return;
    await prisma.variant.update({ where: { id: variantId }, data: { status } });
  }

  return (
    <main>
      <h1 className="text-2xl font-bold mb-4">Produits & variantes</h1>

      <div className="space-y-6">
        {products.map((p) => (
          <div key={p.id} className="card">
            <div className="font-semibold mb-2">{p.name}</div>
            <div className="grid md:grid-cols-2 gap-3">
              {p.variants.map((v) => (
                <form key={v.id} action={setStatus} className="flex items-center gap-3">
                  <input type="hidden" name="variantId" value={v.id} />
                  <div className="flex-1">
                    <div className="font-medium">{v.name}</div>
                    <div className="opacity-70 text-sm">Statut actuel : {v.status}</div>
                  </div>
                  <select name="status" defaultValue={v.status} className="input w-40">
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="RUPTURE">RUPTURE</option>
                  </select>
                  <button className="btn btn-primary">Enregistrer</button>
                </form>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
