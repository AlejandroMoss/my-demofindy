import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteCategoryAction, saveCategoryAction } from "@/lib/admin/actions";
import { prisma } from "@/lib/db/client";

export const instant = false;

interface PageProps {
  searchParams: Promise<{ saved?: string; error?: string }>;
}

export default async function CategoriesPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { products: true } } },
  });

  return (
    <section className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Categorías</h1>
      {query.saved ? <FormMessage tone="success">Cambios guardados.</FormMessage> : null}
      {query.error ? <FormMessage tone="error">{query.error}</FormMessage> : null}

      <form action={saveCategoryAction} className="flex gap-2">
        <Input name="name" placeholder="Nueva categoría" aria-label="Nombre de la nueva categoría" required />
        <Button type="submit">Añadir</Button>
      </form>

      <ul className="divide-y rounded-lg border">
        {categories.map((category) => (
          <li key={category.id} className="flex flex-wrap items-center gap-3 p-3">
            <form action={saveCategoryAction} className="flex flex-1 gap-2">
              <input type="hidden" name="id" value={category.id} />
              <Input name="name" defaultValue={category.name} aria-label={`Nombre de ${category.name}`} />
              <Button type="submit" variant="outline">Guardar</Button>
            </form>
            <span className="text-xs text-muted-foreground">{category._count.products} productos</span>
            <form action={deleteCategoryAction}>
              <input type="hidden" name="id" value={category.id} />
              <Button type="submit" variant="ghost" className="text-destructive">Eliminar</Button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
