"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { performCartAction } from "./cart-client";

interface AddToCartButtonProps {
  productId: string;
  stock: number;
  quantity?: number;
  size?: "default" | "lg";
  className?: string;
}

export function AddToCartButton({ productId, stock, quantity = 1, size, className }: AddToCartButtonProps) {
  const [pending, setPending] = useState(false);
  const outOfStock = stock <= 0;

  async function handleClick() {
    setPending(true);
    const result = await performCartAction({ type: "add", productId, quantity });
    setPending(false);

    if (result.error) toast.error(result.error);
    else if (result.notices.length > 0) toast.error(result.notices.map((notice) => notice.message).join(" "));
    else toast.success("Producto añadido al carrito");
  }

  return (
    <Button size={size} className={className} disabled={outOfStock || pending} onClick={handleClick}>
      {outOfStock ? "Sin stock" : pending ? "Añadiendo..." : "Añadir al carrito"}
    </Button>
  );
}
