import { z } from "zod";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_PRODUCT = 8;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Slug legible a partir de un nombre: sin acentos, en minúsculas y con guiones. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Convierte un precio escrito en euros ("12,50" o "12.5") a céntimos. Devuelve null si no es válido. */
export function parseEuroCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export const brandSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
});

export const categorySchema = brandSchema;

export const productSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(120),
  description: z.string().trim().min(10, "Describe el producto con al menos 10 caracteres").max(2000),
  priceEuros: z.string().refine((value) => parseEuroCents(value) !== null, "Introduce un precio válido, por ejemplo 12,50"),
  stock: z.coerce.number().int("El stock debe ser un número entero").min(0).max(100000),
  brandId: z.string().uuid("Elige una marca"),
  categoryId: z.string().uuid("Elige una categoría"),
  isFeatured: z.boolean(),
});

export function isAllowedImage(file: File): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type) && file.size <= MAX_IMAGE_BYTES && file.size > 0;
}
