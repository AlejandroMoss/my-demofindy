"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { forgotPasswordAction } from "@/lib/auth/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialAuthFormState);

  if (state.success && state.message) {
    return <FormMessage tone="success">{state.message}</FormMessage>;
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormField
        id="forgot-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={state.fieldErrors?.email}
      />

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Enviando..." : "Enviar enlace"}
      </Button>
    </form>
  );
}
