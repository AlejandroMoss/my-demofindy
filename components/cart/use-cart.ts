"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cartAction } from "@/lib/cart/actions";
import { CART_CHANGED_EVENT, CART_CHANNEL, persistCartResult, readGuestLines } from "@/lib/cart/guest-storage";
import type { CartResult } from "@/lib/cart/service";

/**
 * `view` solo lee (cabecera); `sync` persiste cambios de precio y stock y devuelve sus avisos (página del carrito).
 * `updatedElsewhere` indica que otra pestaña modificó el carrito desde que se cargó esta.
 */
export function useCart(mode: "view" | "sync" = "view") {
  const [cart, setCart] = useState<CartResult | null>(null);
  const [updatedElsewhere, setUpdatedElsewhere] = useState(false);
  // El layout público no se desmonta al navegar: al cambiar de ruta (p. ej. tras el login) se vuelve a cargar.
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const result = await cartAction({ operation: { type: mode }, guestLines: readGuestLines() });
      persistCartResult(result, mode === "sync");
      if (active) setCart(result);
    };
    const onRemoteChange = () => {
      setUpdatedElsewhere(true);
      refresh();
    };

    refresh();
    window.addEventListener(CART_CHANGED_EVENT, refresh);
    const channel = new BroadcastChannel(CART_CHANNEL);
    channel.onmessage = onRemoteChange;

    return () => {
      active = false;
      window.removeEventListener(CART_CHANGED_EVENT, refresh);
      channel.close();
    };
  }, [mode, pathname]);

  return { cart, updatedElsewhere };
}
