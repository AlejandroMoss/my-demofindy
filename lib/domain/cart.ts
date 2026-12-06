export interface CartLine {
  productId: string;
  quantity: number;
  /** Precio que vio el cliente; se compara con el actual para avisar de cambios. */
  priceCents: number;
}

export interface ProductQuote {
  stock: number;
  priceCents: number;
}

export type CartOperation =
  | { type: "add"; productId: string; quantity: number }
  | { type: "set"; productId: string; quantity: number }
  | { type: "remove"; productId: string }
  | { type: "view" }
  | { type: "sync" };

/**
 * Fusiona el carrito del servidor con el carrito local del visitante (RN-05).
 * - Suma las cantidades de cada producto.
 * - Limita cada cantidad al stock disponible (RN-02).
 * - Descarta productos inexistentes, dados de baja o sin stock (RN-06).
 */
export function mergeCartLines(
  serverLines: readonly CartLine[],
  guestLines: readonly CartLine[],
  quotes: ReadonlyMap<string, ProductQuote>,
): CartLine[] {
  const totals = new Map<string, number>();

  for (const line of [...serverLines, ...guestLines]) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) continue;
    totals.set(line.productId, (totals.get(line.productId) ?? 0) + line.quantity);
  }

  const merged: CartLine[] = [];
  for (const [productId, quantity] of totals) {
    const quote = quotes.get(productId);
    if (!quote || quote.stock <= 0) continue;
    merged.push({ productId, quantity: Math.min(quantity, quote.stock), priceCents: quote.priceCents });
  }
  return merged;
}

/**
 * Ajusta una cantidad solicitada al rango válido: entre 1 y el stock disponible (RF-TI-07).
 * Devuelve 0 cuando no hay stock.
 */
export function clampToStock(quantity: number, stock: number): number {
  if (stock <= 0) return 0;
  const requested = Number.isFinite(quantity) ? Math.trunc(quantity) : 1;
  return Math.min(Math.max(1, requested), stock);
}

/** Aplica una operación y devuelve el carrito válido, con el precio actual de cada línea. */
export function applyCartOperation(
  lines: readonly CartLine[],
  operation: CartOperation,
  quotes: ReadonlyMap<string, ProductQuote>,
): CartLine[] {
  const quantities = new Map(lines.map((line) => [line.productId, line.quantity]));

  switch (operation.type) {
    case "add":
      quantities.set(operation.productId, (quantities.get(operation.productId) ?? 0) + operation.quantity);
      break;
    case "set":
      if (operation.quantity > 0) quantities.set(operation.productId, operation.quantity);
      else quantities.delete(operation.productId);
      break;
    case "remove":
      quantities.delete(operation.productId);
      break;
  }

  const result: CartLine[] = [];
  for (const [productId, quantity] of quantities) {
    const quote = quotes.get(productId);
    if (!quote) continue;
    const clamped = clampToStock(quantity, quote.stock);
    if (clamped > 0) result.push({ productId, quantity: clamped, priceCents: quote.priceCents });
  }
  return result;
}

/** Productos con menos unidades de las pedidas (stock insuficiente o producto retirado). */
export function adjustedProductIds(
  before: readonly CartLine[],
  operation: CartOperation,
  after: readonly CartLine[],
): string[] {
  const beforeQuantities = new Map(before.map((line) => [line.productId, line.quantity]));
  const afterQuantities = new Map(after.map((line) => [line.productId, line.quantity]));

  const requested = (productId: string): number => {
    const current = beforeQuantities.get(productId) ?? 0;
    if (operation.type === "view" || operation.type === "sync" || operation.productId !== productId) return current;
    if (operation.type === "add") return current + operation.quantity;
    if (operation.type === "set") return operation.quantity;
    return 0;
  };

  const productIds = new Set(beforeQuantities.keys());
  if (operation.type === "add" || operation.type === "set" || operation.type === "remove") {
    productIds.add(operation.productId);
  }
  return [...productIds].filter((productId) => (afterQuantities.get(productId) ?? 0) < requested(productId));
}

/** Productos cuyo precio cambió desde que el cliente los añadió. */
export function changedPriceIds(before: readonly CartLine[], after: readonly CartLine[]): string[] {
  const previous = new Map(before.map((line) => [line.productId, line.priceCents]));
  return after
    .filter((line) => previous.has(line.productId) && previous.get(line.productId) !== line.priceCents)
    .map((line) => line.productId);
}

/** True si ambos carritos tienen las mismas líneas, en cualquier orden. */
export function sameCart(a: readonly CartLine[], b: readonly CartLine[]): boolean {
  const key = (line: CartLine) => `${line.productId}:${line.quantity}:${line.priceCents}`;
  const left = a.map(key).sort();
  const right = b.map(key).sort();
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
