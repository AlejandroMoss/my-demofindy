// Tipos planos y serializables: se pueden devolver desde funciones con "use cache".

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogBrand {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  stock: number;
  isFeatured: boolean;
  ratingAvg: number | null;
  ratingCount: number;
  brand: { name: string; slug: string };
  category: { name: string; slug: string };
  imageUrl: string | null;
}

export interface CatalogProductDetail extends CatalogProduct {
  description: string;
  imageUrls: string[];
}

/** Fila de Prisma para un producto con sus relaciones y la lista de imágenes ordenada. */
export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  isFeatured: boolean;
  ratingAvg: { toString(): string } | null;
  ratingCount: number;
  brand: { name: string; slug: string };
  category: { name: string; slug: string };
  images: { url: string }[];
}

export function toCatalogProduct(row: ProductRow): CatalogProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    priceCents: row.priceCents,
    stock: row.stock,
    isFeatured: row.isFeatured,
    ratingAvg: row.ratingAvg === null ? null : Number(row.ratingAvg.toString()),
    ratingCount: row.ratingCount,
    brand: { name: row.brand.name, slug: row.brand.slug },
    category: { name: row.category.name, slug: row.category.slug },
    imageUrl: row.images[0]?.url ?? null,
  };
}

export function toCatalogProductDetail(row: ProductRow): CatalogProductDetail {
  return {
    ...toCatalogProduct(row),
    description: row.description,
    imageUrls: row.images.map((image) => image.url),
  };
}
