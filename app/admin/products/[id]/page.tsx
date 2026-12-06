import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { archiveProductAction, deleteProductImageAction, updateProductAction } from "@/lib/admin/actions";
import { prisma } from "@/lib/db/client";
import { formatEuroCents } from "@/lib/format";

export const instant = false;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}

export default async function EditProductPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;

  const [product, brands, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        stock: true,
        isFeatured: true,
        brandId: true,
        categoryId: true,
        deletedAt: true,
        images: { orderBy: { position: "asc" }, select: { id: true, url: true } },
      },
    }),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <section className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{product.name}</h1>
        <p className="text-sm text-muted-foreground">
          {formatEuroCents(product.priceCents)} · {product.stock} en stock · {product.deletedAt ? "De baja" : "Activo"}
        </p>
      </header>

      {query.saved ? <FormMessage tone="success">Cambios guardados.</FormMessage> : null}

      <ProductForm
        action={updateProductAction}
        brands={brands}
        categories={categories}
        submitLabel="Guardar cambios"
        defaults={{
          id: product.id,
          name: product.name,
          description: product.description,
          priceEuros: (product.priceCents / 100).toFixed(2).replace(".", ","),
          stock: product.stock,
          brandId: product.brandId,
          categoryId: product.categoryId,
          isFeatured: product.isFeatured,
        }}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Imágenes</h2>
        {product.images.length === 0 ? (
          <p className="text-sm text-muted-foreground">Este producto todavía no tiene imágenes.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {product.images.map((image) => (
              <li key={image.id} className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de administración, sin optimización */}
                <img src={image.url} alt={`Imagen de ${product.name}`} className="aspect-square w-full rounded-md border object-cover" />
                <form action={deleteProductImageAction}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <Button type="submit" variant="ghost" size="sm" className="w-full text-destructive">
                    Quitar imagen
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {product.deletedAt === null ? (
        <section className="space-y-3 rounded-lg border border-destructive/40 p-4">
          <h2 className="font-semibold text-destructive">Dar de baja</h2>
          <p className="text-sm text-muted-foreground">
            El producto dejará de mostrarse en la tienda y no se podrá comprar. Sus pedidos anteriores se conservan.
          </p>
          <form action={archiveProductAction}>
            <input type="hidden" name="id" value={product.id} />
            <Button type="submit" variant="outline" className="text-destructive">
              Dar de baja el producto
            </Button>
          </form>
        </section>
      ) : null}
    </section>
  );
}
