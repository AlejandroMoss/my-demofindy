import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { CheckoutError, cancelOrderForCustomer, completeOrder, createPendingOrder } from "@/lib/orders/service";

const suffix = randomUUID().slice(0, 8);
const address = {
  shippingName: "Prueba Integración",
  shippingStreet: "Calle de prueba 1",
  shippingCity: "Madrid",
  shippingPostalCode: "28001",
  shippingCountry: "España",
  shippingPhone: "600123123",
};

let brandId: string;
let categoryId: string;
const userIds: string[] = [];
const productIds: string[] = [];

async function createUser(label: string): Promise<string> {
  const user = await prisma.user.create({
    data: { name: `Integración ${label}`, email: `int-${label}-${suffix}@findy.test`, passwordHash: "no-login" },
    select: { id: true },
  });
  userIds.push(user.id);
  return user.id;
}

async function createProduct(stock: number): Promise<{ id: string; priceCents: number }> {
  const product = await prisma.product.create({
    data: {
      name: `Integración ${stock} ${randomUUID().slice(0, 6)}`,
      slug: `int-${randomUUID()}`,
      description: "Producto de prueba de integración.",
      priceCents: 2500,
      stock,
      brandId,
      categoryId,
    },
    select: { id: true, priceCents: true },
  });
  productIds.push(product.id);
  return product;
}

async function addToCart(userId: string, productId: string, priceCents: number, quantity: number) {
  await prisma.cartItem.create({ data: { userId, productId, quantity, priceCents } });
}

async function stockOf(productId: string): Promise<number> {
  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { stock: true } });
  return product.stock;
}

beforeAll(async () => {
  const brand = await prisma.brand.create({
    data: { name: `Marca int ${suffix}`, slug: `marca-int-${suffix}` },
    select: { id: true },
  });
  brandId = brand.id;
  const category = await prisma.category.create({
    data: { name: `Categoría int ${suffix}`, slug: `categoria-int-${suffix}` },
    select: { id: true },
  });
  categoryId = category.id;
});

afterAll(async () => {
  // Los pedidos referencian productos y usuarios: se borran primero (los eventos e items se borran en cascada).
  await prisma.order.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.cartItem.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.product.deleteMany({ where: { id: { in: productIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.brand.deleteMany({ where: { id: brandId } });
  await prisma.category.deleteMany({ where: { id: categoryId } });
});

describe("reserva de stock en pedidos", () => {
  it("solo un cliente completa el pedido cuando dos compiten por la última unidad", async () => {
    const product = await createProduct(1);
    const first = await createUser("a");
    const second = await createUser("b");
    await addToCart(first, product.id, product.priceCents, 1);
    await addToCart(second, product.id, product.priceCents, 1);

    const results = await Promise.allSettled([
      createPendingOrder(first, address, "CASH_ON_DELIVERY"),
      createPendingOrder(second, address, "CASH_ON_DELIVERY"),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(CheckoutError);
    expect(await stockOf(product.id)).toBe(0);
  });

  it("avisa de los productos sin stock suficiente y no crea el pedido", async () => {
    const product = await createProduct(1);
    const buyer = await createUser("c");
    await addToCart(buyer, product.id, product.priceCents, 3);

    const error = await createPendingOrder(buyer, address, "CARD").catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(CheckoutError);
    expect((error as CheckoutError).notices).toEqual([expect.stringContaining("Solo quedan 1 unidades")]);
    expect(await prisma.order.count({ where: { userId: buyer } })).toBe(0);
    expect(await stockOf(product.id)).toBe(1);
  });

  it("al cancelar un pedido pagado se devuelve el stock", async () => {
    const product = await createProduct(4);
    const buyer = await createUser("d");
    await addToCart(buyer, product.id, product.priceCents, 2);

    const placed = await createPendingOrder(buyer, address, "CARD");
    await completeOrder(placed.orderId, buyer, "CARD");
    expect(await stockOf(product.id)).toBe(2);

    await cancelOrderForCustomer(buyer, placed.orderNumber);
    expect(await stockOf(product.id)).toBe(4);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: placed.orderId }, select: { status: true } });
    expect(order.status).toBe("CANCELLED");
  });
});
