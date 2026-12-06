import { z } from "zod";
import { SORT_OPTIONS } from "../domain/catalog";

// Cadena vacía equivale a parámetro ausente.
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/);

// Cada parámetro usa .catch(): un valor no válido se ignora en lugar de fallar la página.
export const catalogParamsSchema = z.object({
  category: z.preprocess(emptyToUndefined, slugSchema.optional()).catch(undefined),
  brand: z
    .preprocess(
      (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]),
      z.array(slugSchema).max(20),
    )
    .catch([]),
  minPrice: z
    .preprocess(emptyToUndefined, z.coerce.number().finite().min(0).optional())
    .catch(undefined),
  maxPrice: z
    .preprocess(emptyToUndefined, z.coerce.number().finite().min(0).optional())
    .catch(undefined),
  minRating: z
    .preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(5).optional())
    .catch(undefined),
  // Búsqueda libre: se recorta y se limita a 100 caracteres. Vacío equivale a sin búsqueda.
  q: z
    .preprocess(
      (value) => (typeof value === "string" ? value.trim().slice(0, 100) : undefined),
      z.string().min(1).optional(),
    )
    .catch(undefined),
  sort: z.preprocess(emptyToUndefined, z.enum(SORT_OPTIONS).optional()).catch(undefined),
  page: z
    .preprocess(emptyToUndefined, z.coerce.number().int().min(1).optional())
    .catch(undefined),
});

export type CatalogParams = z.infer<typeof catalogParamsSchema>;

export function parseCatalogParams(
  searchParams: Record<string, string | string[] | undefined>,
): CatalogParams {
  return catalogParamsSchema.parse(searchParams);
}
