export type RawSearchParams = Record<string, string | string[] | undefined>;

/**
 * Construye la URL de una página del listado conservando el resto de parámetros.
 * Los valores vacíos y el parámetro page se omiten; la página 1 no lleva parámetro.
 */
export function buildPageHref(basePath: string, searchParams: RawSearchParams, page: number): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== "") query.append(key, item);
    }
  }
  if (page > 1) query.set("page", String(page));
  const search = query.toString();
  return search ? `${basePath}?${search}` : basePath;
}
