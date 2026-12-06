import Link from "next/link";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import type { CatalogProduct } from "@/lib/catalog/types";
import { stockStatus } from "@/lib/domain/stock";
import { PriceTag } from "./price-tag";
import { ProductImage } from "./product-image";
import { RatingStars } from "./rating-stars";
import { StockBadge } from "./stock-badge";

interface ProductCardProps {
  product: CatalogProduct;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const outOfStock = stockStatus(product.stock) === "OUT_OF_STOCK";

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border bg-card">
      <Link
        href={`/shop/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-muted"
        aria-label={product.name}
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          priority={priority}
        />
        {outOfStock ? <StockBadge stock={product.stock} className="absolute left-2 top-2" /> : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{product.brand.name}</p>
        <Link href={`/shop/${product.slug}`} className="font-medium underline-offset-4 hover:underline">
          {product.name}
        </Link>
        <RatingStars value={product.ratingAvg} count={product.ratingCount} />

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <PriceTag priceCents={product.priceCents} />
        </div>

        <AddToCartButton productId={product.id} stock={product.stock} className="w-full" />
      </div>
    </article>
  );
}
