import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/dal";

// Toda la sección depende de la sesión: se renderiza en cada petición.
export const instant = false;

const LINKS = [
  { href: "/admin/products", label: "Productos" },
  { href: "/admin/brands", label: "Marcas" },
  { href: "/admin/categories", label: "Categorías" },
  { href: "/admin/stores", label: "Tiendas" },
  { href: "/admin/orders", label: "Pedidos" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b bg-muted/30 p-4 md:w-56 md:border-r md:border-b-0">
        <p className="mb-4 text-lg font-bold text-brand">Findy · Admin</p>
        <nav aria-label="Administración" className="flex gap-1 overflow-x-auto md:flex-col">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">
              {link.label}
            </Link>
          ))}
          <Link href="/" className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
            Volver a la tienda
          </Link>
        </nav>
        <p className="mt-6 hidden text-xs text-muted-foreground md:block">{admin.email}</p>
      </aside>
      <div className="min-w-0 flex-1 p-6">{children}</div>
    </div>
  );
}
