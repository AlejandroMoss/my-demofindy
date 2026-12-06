"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./use-cart";

export function CartCount() {
  const { cart } = useCart();
  const count = cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;

  return (
    <Link
      href="/cart"
      aria-label={`Carrito, ${count} artículos`}
      className="inline-flex items-center gap-1.5 text-sm hover:underline underline-offset-4"
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      <span aria-hidden="true">{count}</span>
    </Link>
  );
}
