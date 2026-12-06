import { prisma } from "@/lib/db/client";
import {
  adjustedProductIds,
  applyCartOperation,
  changedPriceIds,
  mergeCartLines,
  sameCart,
  type CartLine,
  type CartOperation,
  type ProductQuote,
} from "@/lib/domain/cart";
import { formatEuroCents } from "@/lib/format";
import type { Prisma } from "@/lib/generated/prisma/client";

export interface CartItemView {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  priceCents: number;
  stock: number;
  quantity: number;
}

/** Aviso ligado a una línea del carrito. */
export interface CartNotice {
  productId: string;
  message: string;
}

export interface CartResult {
  authenticated: boolean;
  items: CartItemView[];
  lines: CartLine[];
  notices: CartNotice[];
  error?: string;
}

/** Productos activos (sin baja lógica) con su stock, precio y primera imagen. */
export async function loadProducts(productIds: string[], db: Prisma.TransactionClient = prisma) {
  if (productIds.length === 0) return [];
  return db.product.findMany({
    where: { id: { in: productIds }, deletedAt: null },
    select: {
      id: true,
      slug: true,
      name: true,
      priceCents: true,
      stock: true,
      images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
    },
  });
}

export type CartProductRow = Awaited<ReturnType<typeof loadProducts>>[number];

export function toQuotes(rows: CartProductRow[]): Map<string, ProductQuote> {
  return new Map(rows.map((row) => [row.id, { stock: row.stock, priceCents: row.priceCents }]));
}

/**
 * Ejecuta la lectura y escritura del carrito de un usuario dentro de una transacción que bloquea
 * su fila de usuario. Así dos acciones simultáneas (por ejemplo, dos pestañas) se ejecutan en orden.
 */
export async function withCartLock<T>(userId: string, work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    return work(tx);
  });
}

export async function loadUserLines(tx: Prisma.TransactionClient, userId: string): Promise<CartLine[]> {
  return tx.cartItem.findMany({
    where: { userId },
    select: { productId: true, quantity: true, priceCents: true },
  });
}

export async function saveUserLines(tx: Prisma.TransactionClient, userId: string, lines: readonly CartLine[]): Promise<void> {
  await tx.cartItem.deleteMany({ where: { userId } });
  await tx.cartItem.createMany({
    data: lines.map((line) => ({
      userId,
      productId: line.productId,
      quantity: line.quantity,
      priceCents: line.priceCents,
    })),
  });
}

/** Fusiona el carrito de visitante con el del usuario al iniciar sesión o registrarse (RN-05). */
export async function mergeGuestCart(userId: string, guestLines: CartLine[]): Promise<void> {
  if (guestLines.length === 0) return;

  await withCartLock(userId, async (tx) => {
    const serverLines = await loadUserLines(tx, userId);
    const productIds = [...new Set([...serverLines, ...guestLines].map((line) => line.productId))];
    const rows = await loadProducts(productIds);
    await saveUserLines(tx, userId, mergeCartLines(serverLines, guestLines, toQuotes(rows)));
  });
}

/** Convierte las líneas válidas en filas para la interfaz, manteniendo el orden del carrito. */
export function toCartItems(rows: CartProductRow[], lines: readonly CartLine[]): CartItemView[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const items: CartItemView[] = [];
  for (const line of lines) {
    const row = byId.get(line.productId);
    if (!row) continue;
    items.push({
      productId: row.id,
      slug: row.slug,
      name: row.name,
      imageUrl: row.images[0]?.url ?? null,
      priceCents: row.priceCents,
      stock: row.stock,
      quantity: line.quantity,
    });
  }
  return items;
}

/** Avisos por línea: stock insuficiente o producto retirado, y cambios de precio desde que se añadió. */
export function buildNotices(
  before: readonly CartLine[],
  operation: CartOperation,
  after: readonly CartLine[],
  rows: CartProductRow[],
): CartNotice[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const afterLines = new Map(after.map((line) => [line.productId, line]));
  const beforeLines = new Map(before.map((line) => [line.productId, line]));
  const notices: CartNotice[] = [];

  for (const productId of adjustedProductIds(before, operation, after)) {
    const row = byId.get(productId);
    const quantity = afterLines.get(productId)?.quantity ?? 0;
    const message =
      row && quantity > 0
        ? `Solo quedan ${quantity} unidades de ${row.name}.`
        : `${row?.name ?? "Un producto"} ya no está disponible.`;
    notices.push({ productId, message });
  }

  for (const productId of changedPriceIds(before, after)) {
    const row = byId.get(productId);
    if (!row) continue;
    const from = beforeLines.get(productId)?.priceCents ?? 0;
    const to = afterLines.get(productId)?.priceCents ?? 0;
    notices.push({
      productId,
      message: `El precio de ${row.name} ha cambiado de ${formatEuroCents(from)} a ${formatEuroCents(to)}.`,
    });
  }

  return notices;
}

/** Carrito del usuario con precios y stock vigentes, persistido y con avisos. Lo usa el checkout. */
export async function syncUserCart(userId: string): Promise<{ items: CartItemView[]; notices: CartNotice[] }> {
  return withCartLock(userId, async (tx) => {
    const before = await loadUserLines(tx, userId);
    const rows = await loadProducts(
      before.map((line) => line.productId),
      tx,
    );
    const sync: CartOperation = { type: "sync" };
    const after = applyCartOperation(before, sync, toQuotes(rows));
    if (!sameCart(before, after)) await saveUserLines(tx, userId, after);
    return { items: toCartItems(rows, after), notices: buildNotices(before, sync, after, rows) };
  });
}
