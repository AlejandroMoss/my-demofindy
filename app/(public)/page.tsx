import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductGridSkeleton } from "@/components/catalog/product-grid-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, getFeaturedProducts } from "@/lib/catalog/queries";

const FEATURED_LIMIT = 4;

async function CategoriesSection() {
  const categories = await getCategories();
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-title" className="space-y-6">
      <h2 id="categories-title" className="text-2xl font-semibold">
        Explora por categoría
      </h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/shop?category=${category.slug}`}
            className="flex min-h-28 items-end rounded-lg border bg-card p-5 font-medium transition-colors hover:bg-muted"
          >
            {category.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

async function FeaturedSection() {
  const products = await getFeaturedProducts(FEATURED_LIMIT);
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="featured-title" className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h2 id="featured-title" className="text-2xl font-semibold">
          Destacados
        </h2>
        <Link href="/shop" className="text-sm font-medium underline-offset-4 hover:underline">
          Ver toda la tienda
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} priority={index < 2} />
        ))}
      </div>
    </section>
  );
}

function SectionSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <ProductGridSkeleton count={FEATURED_LIMIT} />
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Banner fijo para el MVP (decisión D6). */}
      <section className="relative flex min-h-[320px] items-center overflow-hidden bg-brand text-brand-foreground md:min-h-[420px]">
        <div className="mx-auto w-full max-w-7xl space-y-5 px-4 md:px-6">
          <p className="text-sm font-medium uppercase tracking-widest opacity-90">Nueva temporada</p>
          <h1 className="max-w-2xl text-3xl font-bold md:text-5xl">
            Equipamiento para tu próxima aventura
          </h1>
          <p className="max-w-xl text-base opacity-90 md:text-lg">
            Calzado, ropa y accesorios de marcas seleccionadas, con envío gratuito.
          </p>
          <Link
            href="/shop"
            className={buttonVariants({
              size: "lg",
              className: "bg-background text-foreground hover:bg-background/90",
            })}
          >
            Ver la tienda
          </Link>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-16 px-4 py-12 md:px-6">
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <CategoriesSection />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <FeaturedSection />
        </Suspense>
      </div>
    </>
  );
}
