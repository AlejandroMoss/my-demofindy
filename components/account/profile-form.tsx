"use client";

import { useActionState } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import type { AuthFormState } from "@/lib/auth/form-state";
import { updateProfileAction } from "@/lib/account/actions";

export interface ProfileDefaults {
  name: string;
  shippingName: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
}

const initialState: AuthFormState = {};

export function ProfileForm({ defaults }: { defaults: ProfileDefaults }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="profile-name" name="name" label="Nombre" autoComplete="name" defaultValue={defaults.name} error={state.fieldErrors?.name} />
        <FormField id="profile-ship-name" name="shippingName" label="Nombre del destinatario" defaultValue={defaults.shippingName} error={state.fieldErrors?.shippingName} />
        <div className="md:col-span-2">
          <FormField id="profile-street" name="shippingStreet" label="Calle y número" autoComplete="street-address" defaultValue={defaults.shippingStreet} error={state.fieldErrors?.shippingStreet} />
        </div>
        <FormField id="profile-city" name="shippingCity" label="Ciudad" autoComplete="address-level2" defaultValue={defaults.shippingCity} error={state.fieldErrors?.shippingCity} />
        <FormField id="profile-postal" name="shippingPostalCode" label="Código postal" autoComplete="postal-code" defaultValue={defaults.shippingPostalCode} error={state.fieldErrors?.shippingPostalCode} />
        <FormField id="profile-country" name="shippingCountry" label="País" autoComplete="country-name" defaultValue={defaults.shippingCountry} error={state.fieldErrors?.shippingCountry} />
        <FormField id="profile-phone" name="shippingPhone" label="Teléfono" autoComplete="tel" defaultValue={defaults.shippingPhone} error={state.fieldErrors?.shippingPhone} />
      </div>

      {state.message ? <FormMessage tone={state.success ? "success" : "error"}>{state.message}</FormMessage> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
