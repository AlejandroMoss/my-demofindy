import type { CartLine } from "@/lib/domain/cart";

// Solo se usa en componentes de cliente. Clave y evento compartidos por toda la aplicación (D11).
export const GUEST_CART_KEY = "findy.cart.v1";
export const CART_CHANGED_EVENT = "findy:cart-changed";
export const CART_CHANNEL = "findy-cart";

export function readGuestCartRaw(): string {
  return window.localStorage.getItem(GUEST_CART_KEY) ?? "[]";
}

export function readGuestLines(): CartLine[] {
  // El servidor vuelve a validar estas líneas; aquí solo se evita que un JSON roto rompa la página.
  try {
    return JSON.parse(readGuestCartRaw()) as CartLine[];
  } catch {
    return [];
  }
}

export function writeGuestLines(lines: CartLine[]): void {
  window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(lines));
}

/**
 * Con sesión el carrito vive en la base de datos, así que el local se vacía. Sin sesión, las líneas
 * solo se reescriben si `normalize` (mutación o sincronización), para no borrar los cambios de precio pendientes.
 */
export function persistCartResult(result: { authenticated: boolean; lines: CartLine[]; error?: string }, normalize: boolean): void {
  if (result.error) return;
  if (result.authenticated) window.localStorage.removeItem(GUEST_CART_KEY);
  else if (normalize) writeGuestLines(result.lines);
}

/** Avisa a esta pestaña (evento) y a las demás (BroadcastChannel) de que el carrito cambió. */
export function notifyCartChanged(): void {
  window.dispatchEvent(new Event(CART_CHANGED_EVENT));
  const channel = new BroadcastChannel(CART_CHANNEL);
  channel.postMessage("changed");
  channel.close();
}
