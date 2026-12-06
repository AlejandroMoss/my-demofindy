import { AddToCartButton } from "./add-to-cart-button";
import { PriceTag } from "@/components/catalog/price-tag";

interface MobileBuyBarProps {
  productId: string;
  stock: number;
  priceCents: number;
}

/** Barra fija de compra solo en móvil (DR 5.3): precio y botón visibles mientras se desplaza la ficha. */
export function MobileBuyBar({ productId, stock, priceCents }: MobileBuyBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t bg-background p-3 md:hidden">
      <PriceTag priceCents={priceCents} />
      <AddToCartButton productId={productId} stock={stock} size="lg" className="flex-1" />
    </div>
  );
}
