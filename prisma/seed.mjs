import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const products = [
  { slug: "tee-noir-classic", name: "T-shirt noir Classic", priceCents: 1999, category: "Tops", imageUrl: "https://images.unsplash.com/photo-1520974742243-9e0ce8273a77?q=80&w=800&auto=format&fit=crop" },
  { slug: "hoodie-grey", name: "Hoodie gris Premium", priceCents: 4999, category: "Tops", imageUrl: "https://images.unsplash.com/photo-1548883354-756e9b36db16?q=80&w=800&auto=format&fit=crop" },
  { slug: "jean-slim-blue", name: "Jean slim bleu", priceCents: 5999, category: "Bottoms", imageUrl: "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=800&auto=format&fit=crop" },
  { slug: "sneakers-white", name: "Sneakers blanches", priceCents: 7499, category: "Chaussures", imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=800&auto=format&fit=crop" },
];

function variantsForCategory(cat) {
  if (cat === "Chaussures") return ["40","41","42","43","44","45"];
  if (cat === "Bottoms") return ["S","M","L","XL"];
  return ["S","M","L"];
}

async function main() {
  for (const p of products) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: p,
      create: { ...p, stock: 0 },
    });
    for (const name of variantsForCategory(p.category)) {
      await prisma.variant.upsert({
        where: { productId_name: { productId: product.id, name } },
        update: { stock: 10 },
        create: { productId: product.id, name, stock: 10 },
      });
    }
  }
  console.log("Seed done.");
}
main().finally(() => prisma.$disconnect());
