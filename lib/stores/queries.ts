import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db/client";

// Valores serializables. Las mutaciones de administración invalidan "stores" y "products".

export interface ProductStoreAvailability {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  latitude: number;
  longitude: number;
  /** Unidades en esta tienda. 0 si la tienda no tiene registro para el producto. */
  quantity: number;
  /** Fecha ISO de la última actualización del stock en la tienda, o null si nunca se ha registrado. */
  updatedAt: string | null;
}

/** Tiendas activas con la cantidad disponible de un producto, ordenadas por nombre. */
export async function getProductStoreAvailability(productId: string): Promise<ProductStoreAvailability[]> {
  "use cache";
  cacheTag("stores");
  cacheTag("products");
  cacheLife("hours");

  const rows = await prisma.store.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      postalCode: true,
      phone: true,
      latitude: true,
      longitude: true,
      stocks: { where: { productId }, select: { quantity: true, updatedAt: true }, take: 1 },
    },
  });

  return rows.map(({ stocks, ...store }) => ({
    ...store,
    quantity: stocks[0]?.quantity ?? 0,
    updatedAt: stocks[0]?.updatedAt.toISOString() ?? null,
  }));
}
