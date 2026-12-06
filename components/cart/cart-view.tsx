"use client";

import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { PriceTag } from "@/components/catalog/price-tag";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CartActionInput } from "@/lib/cart/actions";
import type { CartNotice } from "@/lib/cart/service";
import { formatEuroCents } from "@/lib/format";
import { performCartAction } from "./cart-client";
import { QuantityStepper } from "./quantity-stepper";
import { useCart } from "./use-cart";

function NoticeText({ children }: { children: string }) {
  return (
    <p role="status" className="rounded-md bg-warning/20 px-3 py-2 text-sm text-foreground">
      {children}
    </p>
  );
}

export function CartView() {
  const { cart, updatedElsewhere } = useCart("sync");
  const [actionNotices, setActionNotices] = useState<CartNotice[]>();
  const [pending, setPending] = useState(false);

  // Avisos de la última acción; si no hay, los de la sincronización al abrir la página.
  const notices = actionNotices ?? cart?.notices ?? [];
  // Solo si la acción la hizo otra pestaña; una acción propia lo retira.
  const showRemoteNotice = updatedElsewhere && actionNotices === undefined;

  async function update(operation: CartActionInput["operation"]) {
    setPending(true);
    const result = await performCartAction(operation);
    setPending(false);
    setActionNotices(result.error ? [] : result.notices);
  }

  if (!cart) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 md:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  // Avisos de productos que ya no están en el carrito, que se muestran arriba.
  const orphanNotices = notices.filter((notice) => !cart.items.some((item) => item.productId === notice.productId));

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        {orphanNotices.map((notice) => (
          <NoticeText key={notice.productId + notice.message}>{notice.message}</NoticeText>
        ))}
        <h1 className="text-2xl font-semibold">Tu carrito está vacío</h1>
        <Link href="/shop" className={buttonVariants()}>
          Ir a la tienda
        </Link>
      </div>
    );
  }

  const subtotal = cart.items.reduce((total, item) => total + item.priceCents * item.quantity, 0);
  const checkoutHref = cart.authenticated ? "/checkout" : "/login?next=%2Fcheckout";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <h1 className="text-3xl font-bold">Carrito</h1>

      {showRemoteNotice ? <NoticeText>Tu carrito se ha actualizado en otra pestaña.</NoticeText> : null}

      {orphanNotices.map((notice) => (
        <NoticeText key={notice.productId + notice.message}>{notice.message}</NoticeText>
      ))}

      <div className="grid gap-8 md:grid-cols-[1fr_320px]">
        <ul className="divide-y rounded-lg border">
          {cart.items.map((item) => (
            <li key={item.productId} className="flex gap-4 p-4">
              <div className="relative size-24 shrink-0 overflow-hidden rounded-md bg-muted">
                <ProductImage src={item.imageUrl} alt={item.name} sizes="96px" />
              </div>

              <div className="flex flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <Link href={`/shop/${item.slug}`} className="font-medium hover:underline">
                      {item.name}
                    </Link>
                    <PriceTag priceCents={item.priceCents} className="block text-sm font-normal text-muted-foreground" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Eliminar ${item.name}`}
                    disabled={pending}
                    onClick={() => update({ type: "remove", productId: item.productId })}
                  >
                    <Trash2 />
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <QuantityStepper
                    value={item.quantity}
                    max={item.stock}
                    label={`Cantidad de ${item.name}`}
                    disabled={pending}
                    onChange={(quantity) => update({ type: "set", productId: item.productId, quantity })}
                  />
                  <span className="text-sm font-semibold">{formatEuroCents(item.priceCents * item.quantity)}</span>
                </div>

                {notices
                  .filter((notice) => notice.productId === item.productId)
                  .map((notice) => (
                    <NoticeText key={notice.message}>{notice.message}</NoticeText>
                  ))}
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-4 rounded-lg border p-6">
          <h2 className="text-lg font-semibold">Resumen</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatEuroCents(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Envío</dt>
              <dd>Gratuito</dd>
            </div>
            <div className="flex justify-between border-t pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatEuroCents(subtotal)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">IVA incluido</p>
          <Link href={checkoutHref} className={buttonVariants({ className: "w-full" })}>
            Finalizar compra
          </Link>
        </aside>
      </div>
    </div>
  );
}
