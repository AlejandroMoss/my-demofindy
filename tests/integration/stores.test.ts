import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";

const suffix = randomUUID().slice(0, 8);
let brandId: string;
let categoryId: string;
let productId: string;
const storeIds: string[] = [];

function storeData(label: string, latitude = 40.4168) {
  return {
    name: `Tienda int ${label} ${suffix}`,
    address: "Calle de prueba 1",
    city: "Madrid",
    postalCode: "28001",
    phone: "34600123123",
    latitude,
    longitude: -3.7038,
  };
}

async function createStore(label: string, latitude?: number): Promise<string> {
  const store = await prisma.store.create({ data: storeData(label, latitude), select: { id: true } });
  storeIds.push(store.id);
  return store.id;
}

beforeAll(async () => {
  const brand = await prisma.brand.create({
    data: { name: `Marca tiendas int ${suffix}`, slug: `marca-tiendas-int-${suffix}` },
    select: { id: true },
  });
  brandId = brand.id;
  const category = await prisma.category.create({
    data: { name: `Categoría tiendas int ${suffix}`, slug: `categoria-tiendas-int-${suffix}` },
    select: { id: true },
  });
  categoryId = category.id;
  const product = await prisma.product.create({
    data: {
      name: `Producto tiendas int ${suffix}`,
      slug: `producto-tiendas-int-${suffix}`,
      description: "Producto de prueba de integración de tiendas.",
      priceCents: 2500,
      stock: 5,
      brandId,
      categoryId,
    },
    select: { id: true },
  });
  productId = product.id;
});

afterAll(async () => {
  // El stock por tienda se borra en cascada con la tienda y con el producto.
  await prisma.store.deleteMany({ where: { id: { in: storeIds } } });
  await prisma.product.deleteMany({ where: { id: productId } });
  await prisma.brand.deleteMany({ where: { id: brandId } });
  await prisma.category.deleteMany({ where: { id: categoryId } });
});

describe("inventario por tienda", () => {
  it("solo guarda un registro de stock por tienda y producto", async () => {
    const storeId = await createStore("unico");
    await prisma.storeStock.create({ data: { storeId, productId, quantity: 2 } });

    await expect(prisma.storeStock.create({ data: { storeId, productId, quantity: 3 } })).rejects.toMatchObject({
      code: "P2002",
    });
  });

  it("no admite cantidades negativas en una tienda", async () => {
    const storeId = await createStore("negativa");

    await expect(prisma.storeStock.create({ data: { storeId, productId, quantity: -1 } })).rejects.toThrow();
  });

  it("rechaza una latitud fuera de rango", async () => {
    await expect(createStore("latitud", 91)).rejects.toThrow();
  });
});
