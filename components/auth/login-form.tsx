"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { loginAction } from "@/lib/auth/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { readGuestCartRaw } from "@/lib/cart/guest-storage";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";

interface LoginFormProps {
  next: string;
  notice?: string;
}

export function LoginForm({ next, notice }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initialAuthFormState);

  return (
    <form
      action={(formData) => {
        formData.set("guestCart", readGuestCartRaw());
        formAction(formData);
      }}
      className="space-y-4"
      noValidate
    >
      {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}
      <input type="hidden" name="next" value={next} />

      <FormField
        id="login-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <FormField
        id="login-password"
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
      />

      <div className="text-right text-sm">
        <Link href="/forgot-password" className="underline underline-offset-4">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Entrando..." : "Iniciar sesión"}
      </Button>
    </form>
  );
}
