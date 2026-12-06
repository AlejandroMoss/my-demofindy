"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { resetPasswordAction } from "@/lib/auth/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialAuthFormState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />

      <FormField
        id="reset-password"
        name="password"
        label="Nueva contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
      />
      <FormField
        id="reset-confirm-password"
        name="confirmPassword"
        label="Repite la nueva contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
      />

      {state.message ? (
        <FormMessage tone="error">
          {state.message}{" "}
          <Link href="/forgot-password" className="underline underline-offset-4">
            Solicitar otro enlace
          </Link>
        </FormMessage>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Guardando..." : "Guardar contraseña"}
      </Button>
    </form>
  );
}
