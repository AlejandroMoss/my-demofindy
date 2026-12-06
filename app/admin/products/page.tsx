import Link from "next/link";
import { FormMessage } from "@/components/auth/form-message";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/db/client";
import { formatEuroCents } from "@/lib/format";

export const instant = false;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const query = await searchParams;
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      priceCents: true,
      stock: true,
      isFeatured: true,
      deletedAt: true,
      brand: { select: { name: true } },
      category: { select: { name: true } },
    },
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Productos</h1>
        <Link href="/admin/products/new" className={buttonVariants()}>
          Nuevo producto
        </Link>
      </div>
      {query.saved ? <FormMessage tone="success">Cambios guardados.</FormMessage> : null}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Producto</th>
              <th scope="col" className="p-3 font-medium">Marca · Categoría</th>
              <th scope="col" className="p-3 font-medium">Precio</th>
              <th scope="col" className="p-3 font-medium">Stock</th>
              <th scope="col" className="p-3 font-medium">Estado</th>
              <th scope="col" className="p-3"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="p-3 font-medium">
                  {product.name}
                  {product.isFeatured ? <span className="ml-2 text-xs text-brand">Destacado</span> : null}
                </td>
                <td className="p-3 text-muted-foreground">{product.brand.name} · {product.category.name}</td>
                <td className="p-3">{formatEuroCents(product.priceCents)}</td>
                <td className="p-3">{product.stock}</td>
                <td className="p-3">{product.deletedAt ? "De baja" : "Activo"}</td>
                <td className="p-3 text-right">
                  <Link href={`/admin/products/${product.id}`} className="underline underline-offset-4">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
