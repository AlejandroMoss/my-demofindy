import { z } from "zod";

const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, message);

export const addressSchema = z.object({
  shippingName: text(2, 100, "Introduce el nombre del destinatario"),
  shippingStreet: text(3, 150, "Introduce la calle y el número"),
  shippingCity: text(2, 100, "Introduce la ciudad"),
  shippingPostalCode: z.string().trim().regex(/^\d{5}$/, "El código postal debe tener 5 cifras"),
  shippingCountry: text(2, 100, "Introduce el país"),
  shippingPhone: z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, "Introduce un teléfono válido"),
});

export const checkoutSchema = addressSchema.extend({
  paymentMethod: z.enum(["CARD", "CASH_ON_DELIVERY"], { error: "Elige un método de pago" }),
});

/** Campo opcional en el formulario de perfil: una cadena vacía equivale a no rellenarlo. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const profileSchema = z.object({
  name: text(2, 100, "Introduce tu nombre"),
  shippingName: optional(text(2, 100, "Introduce el nombre del destinatario")),
  shippingStreet: optional(text(3, 150, "Introduce la calle y el número")),
  shippingCity: optional(text(2, 100, "Introduce la ciudad")),
  shippingPostalCode: optional(z.string().trim().regex(/^\d{5}$/, "El código postal debe tener 5 cifras")),
  shippingCountry: optional(text(2, 100, "Introduce el país")),
  shippingPhone: optional(z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, "Introduce un teléfono válido")),
});
