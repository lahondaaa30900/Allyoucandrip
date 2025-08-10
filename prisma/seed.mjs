import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const products = [
  { slug: "tee-noir-classic", name: "T-shirt noir Classic", priceCents: 1999, category: "Tops", stock: 50, imageUrl: "https://images.unsplash.com/photo-1520974742243-9e0ce8273a77?q=80&w=800&auto=format&fit=crop" },
  { slug: "hoodie-grey", name: "Hoodie gris Premium", priceCents: 4999, category: "Tops", stock: 30, imageUrl: "https://images.unsplash.com/photo-1548883354-756e9b36db16?q=80&w=800&auto=format&fit=crop" },
  { slug: "jean-slim-blue", name: "Jean slim bleu", priceCents: 5999, category: "Bottoms", stock: 40, imageUrl: "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=800&auto=format&fit=crop" },
  { slug: "sneakers-white", name: "Sneakers blanches", priceCents: 7499, category: "Chaussures", stock: 25, imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=800&auto=format&fit=crop" }
];
async function main(){ for (const p of products){ await prisma.product.upsert({ where: { slug: p.slug }, update: p, create: p }); } console.log("Seed done"); }
main().finally(()=>prisma.$disconnect());
