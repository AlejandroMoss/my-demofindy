"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { applyCartOperation, sameCart, type CartLine, type CartOperation } from "@/lib/domain/cart";
import { cartLinesSchema } from "./schemas";
import {
  buildNotices,
  loadProducts,
  loadUserLines,
  saveUserLines,
  toCartItems,
  toQuotes,
  withCartLock,
  type CartProductRow,
  type CartResult,
} from "./service";

const productId = z.string().uuid();
const quantity = z.number().int().min(1).max(99);

const inputSchema = z.object({
  operation: z.discriminatedUnion("type", [
    z.object({ type: z.literal("view") }),
    z.object({ type: z.literal("sync") }),
    z.object({ type: z.literal("add"), productId, quantity }),
    z.object({ type: z.literal("set"), productId, quantity: z.number().int().min(0).max(99) }),
    z.object({ type: z.literal("remove"), productId }),
  ]),
  guestLines: cartLinesSchema.catch([]),
});

export type CartActionInput = z.input<typeof inputSchema>;

function toResult(
  authenticated: boolean,
  before: CartLine[],
  operation: CartOperation,
  after: CartLine[],
  rows: CartProductRow[],
): CartResult {
  return {
    authenticated,
    items: toCartItems(rows, after),
    lines: after,
    notices: buildNotices(before, operation, after, rows),
  };
}

/**
 * Única entrada del carrito. `view` solo lee; `sync` y las mutaciones escriben únicamente si el
 * carrito cambia. Los usuarios operan dentro de un bloqueo por usuario, así que las escrituras
 * simultáneas no se pisan.
 */
export async function cartAction(input: CartActionInput): Promise<CartResult> {
  const user = await getCurrentUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { authenticated: !!user, items: [], lines: [], notices: [], error: "No se ha podido actualizar el carrito." };
  }

  const { operation, guestLines } = parsed.data;
  const productIds = (before: CartLine[]) => [
    ...new Set([...before.map((line) => line.productId), ...("productId" in operation ? [operation.productId] : [])]),
  ];

  if (!user) {
    const rows = await loadProducts(productIds(guestLines));
    const after = applyCartOperation(guestLines, operation, toQuotes(rows));
    return toResult(false, guestLines, operation, after, rows);
  }

  return withCartLock(user.id, async (tx) => {
    const before = await loadUserLines(tx, user.id);
    const rows = await loadProducts(productIds(before));
    const after = applyCartOperation(before, operation, toQuotes(rows));

    if (operation.type !== "view" && !sameCart(before, after)) await saveUserLines(tx, user.id, after);
    return toResult(true, before, operation, after, rows);
  });
}
