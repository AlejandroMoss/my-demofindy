import { z } from "zod";
import type { CartLine } from "@/lib/domain/cart";

// Trust boundary: el precio del cliente solo sirve para detectar cambios; el cobro usa el precio del servidor.
export const cartLinesSchema = z.array(
  z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(99),
    priceCents: z.number().int().min(0).default(0),
  }),
);

/** Parsea el carrito de visitante guardado en localStorage. Un valor no válido se trata como vacío. */
export function parseGuestCart(raw: string): CartLine[] {
  try {
    const result = cartLinesSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}
