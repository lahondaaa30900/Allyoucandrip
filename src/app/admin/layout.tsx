import { headers } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { readUserIdFromCookie } from "@/src/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const uid = await readUserIdFromCookie(headers().get("cookie") || "");
  if (!uid) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: uid }, select: { isAdmin: true } });
  if (!user?.isAdmin) redirect("/");

  return (
    <div className="max-w-5xl mx-auto py-6">
      <nav className="flex gap-4 mb-6">
        <a className="btn" href="/admin">Dashboard</a>
        <a className="btn" href="/admin/products">Produits</a>
      </nav>
      {children}
    </div>
  );
}
