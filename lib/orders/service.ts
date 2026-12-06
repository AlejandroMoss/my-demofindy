import { prisma } from "@/lib/db/client";
import { loadProducts, loadUserLines, withCartLock } from "@/lib/cart/service";
import { canCustomerCancel, formatOrderNumber, transitionOrder, type OrderStatus } from "@/lib/domain/orders";
import { calculateTotalCents } from "@/lib/domain/pricing";
import type { Prisma } from "@/lib/generated/prisma/client";

/** Error esperado del flujo de pedido. El mensaje y los avisos se muestran al usuario tal cual. */
export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly notices: string[] = [],
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

export type PaymentMethod = "CARD" | "CASH_ON_DELIVERY";

export interface ShippingAddress {
  shippingName: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
}

export interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  totalCents: number;
  lines: { name: string; quantity: number; unitPriceCents: number }[];
}

/**
 * Crea el pedido en estado Pendiente: revalida precio y stock con el carrito bloqueado (RN-09),
 * descuenta el stock con una actualización condicionada y guarda la dirección (RF-CH-02, RF-CH-05).
 * El carrito se vacía solo cuando el pago se confirma (completeOrder).
 */
export async function createPendingOrder(
  userId: string,
  address: ShippingAddress,
  paymentMethod: PaymentMethod,
): Promise<PlacedOrder> {
  return withCartLock(userId, async (tx) => {
    const lines = await loadUserLines(tx, userId);
    if (lines.length === 0) throw new CheckoutError("Tu carrito está vacío.");

    const rows = await loadProducts(
      lines.map((line) => line.productId),
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));

    const problems = lines.flatMap((line) => {
      const row = byId.get(line.productId);
      if (!row) return ["Un producto ya no está disponible."];
      if (row.stock < line.quantity) {
        return [row.stock > 0 ? `Solo quedan ${row.stock} unidades de ${row.name}.` : `${row.name} se ha agotado.`];
      }
      return [];
    });
    if (problems.length > 0) {
      throw new CheckoutError("Algunos productos ya no tienen stock suficiente. Revisa tu carrito.", problems);
    }

    const orderLines = lines.flatMap((line) => {
      const row = byId.get(line.productId);
      return row
        ? [{ productId: row.id, name: row.name, unitPriceCents: row.priceCents, quantity: line.quantity }]
        : [];
    });
    const totalCents = calculateTotalCents(orderLines);

    const [{ nextval }] = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval('order_number_seq') AS nextval`;
    const orderNumber = formatOrderNumber(Number(nextval));

    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        status: "PENDING",
        paymentMethod,
        totalCents,
        ...address,
        items: {
          create: orderLines.map((line) => ({
            productId: line.productId,
            productName: line.name,
            unitPriceCents: line.unitPriceCents,
            quantity: line.quantity,
          })),
        },
        events: { create: { fromStatus: null, toStatus: "PENDING", actorUserId: userId } },
      },
      select: { id: true },
    });

    for (const line of orderLines) {
      const reserved = await tx.product.updateMany({
        where: { id: line.productId, stock: { gte: line.quantity } },
        data: { stock: { decrement: line.quantity } },
      });
      if (reserved.count !== 1) {
        throw new CheckoutError("Algún producto se ha agotado mientras completabas el pedido. Revisa tu carrito.");
      }
    }

    await tx.user.update({ where: { id: userId }, data: address });

    return {
      orderId: order.id,
      orderNumber,
      totalCents,
      lines: orderLines.map(({ name, quantity, unitPriceCents }) => ({ name, quantity, unitPriceCents })),
    };
  });
}

/** Tras el pago (o al elegir contra reembolso): confirma el pedido y vacía el carrito. */
export async function completeOrder(orderId: string, userId: string, paymentMethod: PaymentMethod): Promise<void> {
  await withCartLock(userId, async (tx) => {
    if (paymentMethod === "CARD") await transitionOrderTx(tx, orderId, "PAID", userId);
    await tx.cartItem.deleteMany({ where: { userId } });
  });
}

/** Cambia el estado validando la matriz de transiciones y registra el evento (RF-AD-05). */
export async function transitionOrderTx(
  tx: Prisma.TransactionClient,
  orderId: string,
  to: OrderStatus,
  actorId: string | null,
): Promise<void> {
  const current = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!current) throw new CheckoutError("Pedido no encontrado.");

  const from = current.status as OrderStatus;
  transitionOrder(from, to);

  // Condicionada al estado actual: si otro proceso lo cambió antes, no se aplica.
  const updated = await tx.order.updateMany({
    where: { id: orderId, status: from },
    data: { status: to, ...(to === "CANCELLED" ? { cancelledAt: new Date() } : {}) },
  });
  if (updated.count !== 1) {
    throw new CheckoutError("El pedido ha cambiado mientras lo actualizabas. Recarga la página.");
  }
  await tx.orderEvent.create({ data: { orderId, fromStatus: from, toStatus: to, actorUserId: actorId } });
}

/** Devuelve al stock las unidades de un pedido cancelado (RF-PE-03). */
async function restockOrderTx(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  const items = await tx.orderItem.findMany({ where: { orderId }, select: { productId: true, quantity: true } });
  for (const item of items) {
    await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
  }
}

export async function cancelOrderTx(tx: Prisma.TransactionClient, orderId: string, actorId: string | null): Promise<void> {
  await transitionOrderTx(tx, orderId, "CANCELLED", actorId);
  await restockOrderTx(tx, orderId);
}

/** Cancelación del cliente: solo sus pedidos, y solo en Pendiente o Pagado (D15). */
export async function cancelOrderForCustomer(userId: string, orderNumber: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { orderNumber, userId }, select: { id: true, status: true } });
    if (!order) throw new CheckoutError("Pedido no encontrado.");
    if (!canCustomerCancel(order.status as OrderStatus)) {
      throw new CheckoutError("Este pedido ya no se puede cancelar.");
    }
    await cancelOrderTx(tx, order.id, userId);
  });
}

/** Cambio de estado desde administración. Cancelar usa la misma función que el cliente (restaura stock). */
export async function transitionOrderForAdmin(orderNumber: string, to: OrderStatus, actorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { orderNumber }, select: { id: true } });
    if (!order) throw new CheckoutError("Pedido no encontrado.");
    if (to === "CANCELLED") await cancelOrderTx(tx, order.id, actorId);
    else await transitionOrderTx(tx, order.id, to, actorId);
  });
}

/** Cancelación automática cuando el pago es rechazado. */
export async function cancelOrderAfterFailedPayment(orderId: string): Promise<void> {
  await prisma.$transaction((tx) => cancelOrderTx(tx, orderId, null));
}

export function listOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true, status: true, totalCents: true, createdAt: true },
  });
}

export function getOrderForUser(userId: string, orderNumber: string) {
  return prisma.order.findFirst({
    where: { userId, orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentMethod: true,
      totalCents: true,
      createdAt: true,
      shippingName: true,
      shippingStreet: true,
      shippingCity: true,
      shippingPostalCode: true,
      shippingCountry: true,
      shippingPhone: true,
      items: {
        select: { productId: true, productName: true, unitPriceCents: true, quantity: true, product: { select: { slug: true } } },
      },
    },
  });
}

export function listOrdersForAdmin(status?: OrderStatus) {
  return prisma.order.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    select: {
      orderNumber: true,
      status: true,
      totalCents: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
    },
  });
}

export function getOrderForAdmin(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentMethod: true,
      totalCents: true,
      createdAt: true,
      cancelledAt: true,
      shippingName: true,
      shippingStreet: true,
      shippingCity: true,
      shippingPostalCode: true,
      shippingCountry: true,
      shippingPhone: true,
      user: { select: { name: true, email: true } },
      items: { select: { productName: true, unitPriceCents: true, quantity: true } },
      events: {
        orderBy: { createdAt: "asc" },
        select: { fromStatus: true, toStatus: true, createdAt: true, actorUserId: true },
      },
    },
  });
}
