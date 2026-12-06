import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/catalog/pagination";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductGridSkeleton } from "@/components/catalog/product-grid-skeleton";
import { CollapsibleFilters } from "@/components/catalog/collapsible-filters";
import { ShopFilters } from "@/components/catalog/shop-filters";
import { buttonVariants } from "@/components/ui/button";
import { getBrands, getCatalogPage, getCategories } from "@/lib/catalog/queries";
import { parseCatalogParams } from "@/lib/validations/catalog";

type RawSearchParams = Record<string, string | string[] | undefined>;

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

const SORT_LABELS: Record<string, string> = {
  "": "Más recientes",
  price_asc: "Precio: de menor a mayor",
  price_desc: "Precio: de mayor a menor",
  rating_desc: "Mejor valorados",
  rating_asc: "Peor valorados",
  brand_asc: "Marca: A-Z",
  brand_desc: "Marca: Z-A",
};

async function ShopContent({ searchParams }: PageProps) {
  const raw = await searchParams;
  const params = parseCatalogParams(raw);

  const [categories, brands, catalog] = await Promise.all([
    getCategories(),
    getBrands(),
    getCatalogPage(params),
  ]);

  return (
    <form action="/shop" method="get" className="grid gap-8 lg:grid-cols-[256px_1fr]">
      {params.q ? <input type="hidden" name="q" value={params.q} /> : null}
      <CollapsibleFilters>
        <ShopFilters categories={categories} brands={brands} params={params} />
      </CollapsibleFilters>

      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {catalog.total} {catalog.total === 1 ? "producto" : "productos"}
            {params.q ? (
              <>
                {" "}para <span className="font-medium text-foreground">“{params.q}”</span>
              </>
            ) : null}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="sort" className="text-sm">
              Ordenar por
            </label>
            <select
              id="sort"
              name="sort"
              defaultValue={params.sort ?? ""}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value || "default"} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button type="submit" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Aplicar
            </button>
          </div>
        </div>

        {catalog.items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-10 text-center">
            <p className="font-medium">No hay productos con estos filtros.</p>
            <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
              Limpiar filtros
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {catalog.items.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        )}

        <Pagination basePath="/shop" page={catalog.page} pages={catalog.pages} searchParams={raw} />
      </div>
    </form>
  );
}

export default function ShopPage(props: PageProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      <h1 className="mb-6 text-3xl font-bold">Tienda</h1>
      <Suspense fallback={<ProductGridSkeleton />}>
        <ShopContent {...props} />
      </Suspense>
    </div>
  );
}
