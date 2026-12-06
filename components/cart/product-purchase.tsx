"use client";

import { useState } from "react";
import { AddToCartButton } from "./add-to-cart-button";
import { QuantityStepper } from "./quantity-stepper";

interface ProductPurchaseProps {
  productId: string;
  stock: number;
}

export function ProductPurchase({ productId, stock }: ProductPurchaseProps) {
  const max = Math.min(stock, 99);
  const [quantity, setQuantity] = useState(1);
  const selected = Math.min(quantity, max);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {max > 0 ? (
        <QuantityStepper value={selected} max={max} label="Cantidad" onChange={setQuantity} />
      ) : null}
      <AddToCartButton
        productId={productId}
        stock={stock}
        quantity={selected}
        size="lg"
        className="w-full md:w-auto"
      />
    </div>
  );
}
