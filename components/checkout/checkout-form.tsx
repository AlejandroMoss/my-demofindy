"use client";

import { useActionState } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { placeOrderAction } from "@/lib/orders/actions";
import { initialCheckoutState } from "@/lib/orders/form-state";

export interface CheckoutDefaults {
  shippingName: string;
  shippingStreet: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
}

const PAYMENT_OPTIONS = [
  { value: "CARD", label: "Tarjeta", help: "Pago simulado para el MVP." },
  { value: "CASH_ON_DELIVERY", label: "Contra reembolso", help: "Pagas al recibir el pedido." },
] as const;

export function CheckoutForm({ defaults, notices }: { defaults: CheckoutDefaults; notices: string[] }) {
  const [state, formAction, pending] = useActionState(placeOrderAction, initialCheckoutState);
  const allNotices = [...notices, ...(state.notices ?? [])];

  return (
    <form action={formAction} className="space-y-8" noValidate>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Dirección de envío</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField id="ship-name" name="shippingName" label="Nombre del destinatario" autoComplete="name" defaultValue={defaults.shippingName} error={state.fieldErrors?.shippingName} />
          <FormField id="ship-phone" name="shippingPhone" label="Teléfono" autoComplete="tel" defaultValue={defaults.shippingPhone} error={state.fieldErrors?.shippingPhone} />
          <div className="md:col-span-2">
            <FormField id="ship-street" name="shippingStreet" label="Calle y número" autoComplete="street-address" defaultValue={defaults.shippingStreet} error={state.fieldErrors?.shippingStreet} />
          </div>
          <FormField id="ship-city" name="shippingCity" label="Ciudad" autoComplete="address-level2" defaultValue={defaults.shippingCity} error={state.fieldErrors?.shippingCity} />
          <FormField id="ship-postal" name="shippingPostalCode" label="Código postal" autoComplete="postal-code" defaultValue={defaults.shippingPostalCode} error={state.fieldErrors?.shippingPostalCode} />
          <FormField id="ship-country" name="shippingCountry" label="País" autoComplete="country-name" defaultValue={defaults.shippingCountry} error={state.fieldErrors?.shippingCountry} />
        </div>
      </section>

      <fieldset className="space-y-3">
        <legend className="text-lg font-semibold">Método de pago</legend>
        {PAYMENT_OPTIONS.map((option, index) => (
          <label key={option.value} className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-[:checked]:border-brand">
            <input type="radio" name="paymentMethod" value={option.value} defaultChecked={index === 0} className="mt-1 size-4 accent-brand" />
            <span className="space-y-1">
              <span className="block font-medium">{option.label}</span>
              <span className="block text-sm text-muted-foreground">{option.help}</span>
            </span>
          </label>
        ))}
        {state.fieldErrors?.paymentMethod ? <p className="text-sm text-destructive">{state.fieldErrors.paymentMethod}</p> : null}
      </fieldset>

      {allNotices.length > 0 ? (
        <div role="alert" className="space-y-2 rounded-lg border border-warning bg-warning/20 p-4 text-sm">
          <p className="font-medium">Revisa tu carrito antes de confirmar:</p>
          <ul className="list-inside list-disc">
            {allNotices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" size="lg" className="w-full md:w-auto" disabled={pending}>
        {pending ? "Confirmando..." : "Confirmar pedido"}
      </Button>
    </form>
  );
}
