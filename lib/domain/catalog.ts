export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  "price_asc",
  "price_desc",
  "rating_desc",
  "rating_asc",
  "brand_asc",
  "brand_desc",
] as const;

export type CatalogSort = (typeof SORT_OPTIONS)[number];

export interface CatalogOrderBy {
  field: "priceCents" | "ratingAvg" | "brandName" | "createdAt";
  direction: "asc" | "desc";
}

/** Orden de la tienda. Sin orden explícito, los productos más recientes primero (propuesta). */
export function resolveSort(sort: CatalogSort | undefined): CatalogOrderBy {
  switch (sort) {
    case "price_asc":
      return { field: "priceCents", direction: "asc" };
    case "price_desc":
      return { field: "priceCents", direction: "desc" };
    case "rating_desc":
      return { field: "ratingAvg", direction: "desc" };
    case "rating_asc":
      return { field: "ratingAvg", direction: "asc" };
    case "brand_asc":
      return { field: "brandName", direction: "asc" };
    case "brand_desc":
      return { field: "brandName", direction: "desc" };
    default:
      return { field: "createdAt", direction: "desc" };
  }
}

/** Número de páginas. Un catálogo vacío cuenta como una página vacía. */
export function totalPages(totalItems: number): number {
  return Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
}

/** Página solicitada ajustada al rango válido. Si se pide una página mayor, se devuelve la última. */
export function clampPage(requestedPage: number, pages: number): number {
  const page = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  return Math.min(Math.max(1, page), pages);
}

/** Desplazamiento para la consulta paginada por offset. */
export function pageOffset(page: number): number {
  return (page - 1) * PAGE_SIZE;
}
