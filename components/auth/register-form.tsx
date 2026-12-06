"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { registerAction } from "@/lib/auth/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { readGuestCartRaw } from "@/lib/cart/guest-storage";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";

interface RegisterFormProps {
  next: string;
}

export function RegisterForm({ next }: RegisterFormProps) {
  const [state, formAction, pending] = useActionState(registerAction, initialAuthFormState);

  return (
    <form
      action={(formData) => {
        formData.set("guestCart", readGuestCartRaw());
        formAction(formData);
      }}
      className="space-y-4"
      noValidate
    >
      <input type="hidden" name="next" value={next} />

      <FormField
        id="register-name"
        name="name"
        label="Nombre"
        autoComplete="name"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <FormField
        id="register-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <FormField
        id="register-password"
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
      />
      <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creando cuenta..." : "Crear cuenta"}
      </Button>
    </form>
  );
}
