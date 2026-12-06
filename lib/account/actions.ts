"use server";

import { prisma } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/dal";
import type { AuthFormState } from "@/lib/auth/form-state";
import { fieldErrorsFromZod } from "@/lib/validations/auth";
import { profileSchema } from "@/lib/validations/checkout";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateProfileAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Tu sesión ha caducado. Vuelve a iniciar sesión." };

  const parsed = profileSchema.safeParse({
    name: formValue(formData, "name"),
    shippingName: formValue(formData, "shippingName"),
    shippingStreet: formValue(formData, "shippingStreet"),
    shippingCity: formValue(formData, "shippingCity"),
    shippingPostalCode: formValue(formData, "shippingPostalCode"),
    shippingCountry: formValue(formData, "shippingCountry"),
    shippingPhone: formValue(formData, "shippingPhone"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      shippingName: parsed.data.shippingName ?? null,
      shippingStreet: parsed.data.shippingStreet ?? null,
      shippingCity: parsed.data.shippingCity ?? null,
      shippingPostalCode: parsed.data.shippingPostalCode ?? null,
      shippingCountry: parsed.data.shippingCountry ?? null,
      shippingPhone: parsed.data.shippingPhone ?? null,
    },
  });

  return { success: true, message: "Tus datos se han guardado." };
}
