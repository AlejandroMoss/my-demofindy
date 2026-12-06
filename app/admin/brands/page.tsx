import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteBrandAction, saveBrandAction } from "@/lib/admin/actions";
import { prisma } from "@/lib/db/client";

export const instant = false;

interface PageProps {
  searchParams: Promise<{ saved?: string; error?: string }>;
}

export default async function BrandsPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const brands = await prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { products: true } } },
  });

  return (
    <section className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Marcas</h1>
      {query.saved ? <FormMessage tone="success">Cambios guardados.</FormMessage> : null}
      {query.error ? <FormMessage tone="error">{query.error}</FormMessage> : null}

      <form action={saveBrandAction} className="flex gap-2">
        <Input name="name" placeholder="Nueva marca" aria-label="Nombre de la nueva marca" required />
        <Button type="submit">Añadir</Button>
      </form>

      <ul className="divide-y rounded-lg border">
        {brands.map((brand) => (
          <li key={brand.id} className="flex flex-wrap items-center gap-3 p-3">
            <form action={saveBrandAction} className="flex flex-1 gap-2">
              <input type="hidden" name="id" value={brand.id} />
              <Input name="name" defaultValue={brand.name} aria-label={`Nombre de ${brand.name}`} />
              <Button type="submit" variant="outline">Guardar</Button>
            </form>
            <span className="text-xs text-muted-foreground">{brand._count.products} productos</span>
            <form action={deleteBrandAction}>
              <input type="hidden" name="id" value={brand.id} />
              <Button type="submit" variant="ghost" className="text-destructive">Eliminar</Button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
