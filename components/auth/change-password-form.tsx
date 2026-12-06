"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { changePasswordAction } from "@/lib/auth/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialAuthFormState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormField
        id="change-current-password"
        name="currentPassword"
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.currentPassword}
      />
      <FormField
        id="change-new-password"
        name="newPassword"
        label="Nueva contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.newPassword}
      />
      <FormField
        id="change-confirm-password"
        name="confirmPassword"
        label="Repite la nueva contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
      />

      {state.message ? (
        <FormMessage tone={state.success ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
