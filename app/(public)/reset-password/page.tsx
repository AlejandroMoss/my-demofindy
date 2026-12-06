import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormMessage } from "@/components/auth/form-message";

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

async function ResetPasswordContent({ searchParams }: PageProps) {
  const params = await searchParams;
  if (!params.token) {
    return (
      <FormMessage tone="error">
        El enlace no es válido o ha caducado.{" "}
        <Link href="/forgot-password" className="underline underline-offset-4">
          Solicitar otro enlace
        </Link>
      </FormMessage>
    );
  }
  return <ResetPasswordForm token={params.token} />;
}

export default function ResetPasswordPage(props: PageProps) {
  return (
    <AuthCard title="Nueva contraseña" description="Elige una contraseña nueva para tu cuenta.">
      <Suspense fallback={null}>
        <ResetPasswordContent {...props} />
      </Suspense>
    </AuthCard>
  );
}
