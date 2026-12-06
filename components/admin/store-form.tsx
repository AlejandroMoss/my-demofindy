"use client";

import { useActionState } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import type { AuthFormState } from "@/lib/auth/form-state";

export interface StoreFormDefaults {
  id?: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  latitude: string;
  longitude: string;
  isActive: boolean;
}

interface StoreFormProps {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  defaults: StoreFormDefaults;
  submitLabel: string;
}

export function StoreForm({ action, defaults, submitLabel }: StoreFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="max-w-3xl space-y-6" noValidate>
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="store-name" name="name" label="Nombre" defaultValue={defaults.name} error={state.fieldErrors?.name} />
        <FormField
          id="store-phone"
          name="phone"
          label="Teléfono de WhatsApp (con prefijo, por ejemplo +34 600 123 123)"
          defaultValue={defaults.phone}
          error={state.fieldErrors?.phone}
          inputMode="tel"
        />
        <div className="md:col-span-2">
          <FormField id="store-address" name="address" label="Dirección" defaultValue={defaults.address} error={state.fieldErrors?.address} />
        </div>
        <FormField id="store-city" name="city" label="Ciudad" defaultValue={defaults.city} error={state.fieldErrors?.city} />
        <FormField
          id="store-postal"
          name="postalCode"
          label="Código postal"
          defaultValue={defaults.postalCode}
          error={state.fieldErrors?.postalCode}
        />
        <FormField
          id="store-latitude"
          name="latitude"
          label="Latitud (por ejemplo 40.4168)"
          defaultValue={defaults.latitude}
          error={state.fieldErrors?.latitude}
          inputMode="decimal"
        />
        <FormField
          id="store-longitude"
          name="longitude"
          label="Longitud (por ejemplo -3.7038)"
          defaultValue={defaults.longitude}
          error={state.fieldErrors?.longitude}
          inputMode="decimal"
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="isActive" defaultChecked={defaults.isActive} className="size-4 accent-brand" />
        Tienda activa (visible para los clientes)
      </label>

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : submitLabel}
      </Button>
    </form>
  );
}
