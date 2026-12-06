import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import {
  clampPage,
  PAGE_SIZE,
  pageOffset,
  resolveSort,
  totalPages,
  type CatalogOrderBy,
} from "@/lib/domain/catalog";
import { eurosToCents } from "@/lib/domain/pricing";
import type { CatalogParams } from "@/lib/validations/catalog";
import {
  toCatalogProduct,
  toCatalogProductDetail,
  type CatalogBrand,
  type CatalogCategory,
  type CatalogProduct,
  type CatalogProductDetail,
} from "./types";

// Todas las lecturas del catálogo se etiquetan con "products". Las mutaciones de administración
// (fase 7) invalidan esa etiqueta. Los argumentos y valores devueltos deben ser serializables.

export interface CatalogPage {
  items: CatalogProduct[];
  total: number;
  page: number;
  pages: number;
}

const productSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  priceCents: true,
  stock: true,
  isFeatured: true,
  ratingAvg: true,
  ratingCount: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: { orderBy: { position: "asc" }, select: { url: true } },
} as const;

function buildWhere(params: CatalogParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { deletedAt: null };

  if (params.q) {
    // La búsqueda coincide con el nombre del producto, su marca o su categoría.
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { brand: { name: { contains: params.q, mode: "insensitive" } } },
      { category: { name: { contains: params.q, mode: "insensitive" } } },
    ];
  }
  if (params.category) {
    where.category = { slug: params.category };
  }
  if (params.brand.length > 0) {
    where.brand = { slug: { in: params.brand } };
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    where.priceCents = {
      gte: params.minPrice !== undefined ? eurosToCents(params.minPrice) : undefined,
      lte: params.maxPrice !== undefined ? eurosToCents(params.maxPrice) : undefined,
    };
  }
  if (params.minRating !== undefined) {
    where.ratingAvg = { gte: params.minRating };
  }
  return where;
}

function buildOrderBy(order: CatalogOrderBy): Prisma.ProductOrderByWithRelationInput[] {
  let primary: Prisma.ProductOrderByWithRelationInput;
  switch (order.field) {
    case "priceCents":
      primary = { priceCents: order.direction };
      break;
    case "ratingAvg":
      // Los productos sin valoraciones van al final en ambos sentidos.
      primary = { ratingAvg: { sort: order.direction, nulls: "last" } };
      break;
    case "brandName":
      primary = { brand: { name: order.direction } };
      break;
    default:
      primary = { createdAt: order.direction };
  }
  // El id como desempate hace estable la paginación.
  return [primary, { id: "asc" }];
}

export async function getCategories(): Promise<CatalogCategory[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export async function getBrands(): Promise<CatalogBrand[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  return prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export async function getFeaturedProducts(limit: number): Promise<CatalogProduct[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const rows = await prisma.product.findMany({
    where: { isFeatured: true, deletedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit,
    select: productSelect,
  });
  return rows.map(toCatalogProduct);
}

export async function getCatalogPage(params: CatalogParams): Promise<CatalogPage> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const where = buildWhere(params);
  const total = await prisma.product.count({ where });
  const pages = totalPages(total);
  const page = clampPage(params.page ?? 1, pages);

  const rows = await prisma.product.findMany({
    where,
    orderBy: buildOrderBy(resolveSort(params.sort)),
    skip: pageOffset(page),
    take: PAGE_SIZE,
    select: productSelect,
  });

  return { items: rows.map(toCatalogProduct), total, page, pages };
}

export async function getProductBySlug(slug: string): Promise<CatalogProductDetail | null> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const row = await prisma.product.findFirst({
    where: { slug, deletedAt: null },
    select: productSelect,
  });
  return row ? toCatalogProductDetail(row) : null;
}
