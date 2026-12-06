import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileBuyBar } from "@/components/cart/mobile-buy-bar";
import { ProductPurchase } from "@/components/cart/product-purchase";
import { PriceTag } from "@/components/catalog/price-tag";
import { ProductImage } from "@/components/catalog/product-image";
import { RatingStars } from "@/components/catalog/rating-stars";
import { StockBadge } from "@/components/catalog/stock-badge";
import { StoreAvailability } from "@/components/stores/store-availability";
import { getProductBySlug } from "@/lib/catalog/queries";
import { getProductStoreAvailability } from "@/lib/stores/queries";

// Se renderiza en cada petición para que el 404 de un producto inexistente tenga código de estado real.
export const instant = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const [mainImage, ...otherImages] = product.imageUrls;
  const stores = await getProductStoreAvailability(product.id);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 pb-24 md:px-6 md:pb-8">
      <nav aria-label="Ruta de navegación" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/shop" className="hover:underline">
              Tienda
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:underline">
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <section aria-label="Galería" className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
            <ProductImage
              src={mainImage ?? null}
              alt={product.name}
              sizes="(min-width: 768px) 50vw, 100vw"
              priority
            />
          </div>
          {otherImages.length > 0 ? (
            <ul className="grid grid-cols-4 gap-3">
              {otherImages.map((url, index) => (
                <li key={url} className="relative aspect-square overflow-hidden rounded-md border bg-muted">
                  <Image
                    src={url}
                    alt={`${product.name}, imagen ${index + 2}`}
                    fill
                    sizes="25vw"
                    className="object-cover"
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="space-y-6">
          <div className="space-y-2">
            <Link
              href={`/shop?brand=${product.brand.slug}`}
              className="text-sm uppercase tracking-wide text-muted-foreground hover:underline"
            >
              {product.brand.name}
            </Link>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <RatingStars value={product.ratingAvg} count={product.ratingCount} />
          </div>

          <div className="space-y-1">
            <PriceTag priceCents={product.priceCents} large />
            <p className="text-sm text-muted-foreground">IVA incluido · Envío gratuito</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StockBadge stock={product.stock} />
            <span className="text-sm text-muted-foreground">
              {product.stock > 0
                ? `${product.stock} ${product.stock === 1 ? "unidad disponible" : "unidades disponibles"}`
                : "Sin unidades disponibles"}
            </span>
          </div>

          <ProductPurchase productId={product.id} stock={product.stock} />
          <MobileBuyBar productId={product.id} stock={product.stock} priceCents={product.priceCents} />

          <div className="space-y-2 border-t pt-6">
            <h2 className="text-lg font-semibold">Descripción</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          <StoreAvailability productName={product.name} stores={stores} />
        </section>
      </div>
    </main>
  );
}
