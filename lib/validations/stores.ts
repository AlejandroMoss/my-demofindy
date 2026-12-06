import { z } from "zod";

/** Convierte una coordenada escrita (\"40,4168\" o \"40.4168\") en número. Devuelve null si está fuera de rango. */
export function parseCoordinate(value: string, limit: number): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const number = Number(normalized);
  return Math.abs(number) <= limit ? number : null;
}

export const storeSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  address: z.string().trim().min(5, "La dirección debe tener al menos 5 caracteres").max(160),
  city: z.string().trim().min(2, "Indica la ciudad").max(80),
  postalCode: z.string().trim().regex(/^\d{5}$/, "El código postal debe tener 5 cifras"),
  // Se guarda solo con dígitos, con prefijo de país, para el enlace de wa.me.
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{8,20}$/, "Escribe el teléfono con prefijo, por ejemplo +34 600 123 123")
    .transform((value) => value.replace(/\D/g, ""))
    .refine((digits) => digits.length >= 8 && digits.length <= 15, "El teléfono debe tener entre 8 y 15 cifras"),
  latitude: z.string().refine((value) => parseCoordinate(value, 90) !== null, "Latitud entre -90 y 90, por ejemplo 40.4168"),
  longitude: z
    .string()
    .refine((value) => parseCoordinate(value, 180) !== null, "Longitud entre -180 y 180, por ejemplo -3.7038"),
  isActive: z.boolean(),
});
