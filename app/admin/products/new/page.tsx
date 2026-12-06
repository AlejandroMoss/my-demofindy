import { ProductForm } from "@/components/admin/product-form";
import { createProductAction } from "@/lib/admin/actions";
import { prisma } from "@/lib/db/client";

export const instant = false;

export default async function NewProductPage() {
  const [brands, categories] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Nuevo producto</h1>
      <ProductForm
        action={createProductAction}
        brands={brands}
        categories={categories}
        submitLabel="Crear producto"
        defaults={{ name: "", description: "", priceEuros: "", stock: 0, brandId: "", categoryId: "", isFeatured: false }}
      />
    </section>
  );
}
