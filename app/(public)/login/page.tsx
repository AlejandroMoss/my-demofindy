import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/auth/redirects";

interface PageProps {
  searchParams: Promise<{ next?: string; reset?: string }>;
}

async function LoginContent({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <LoginForm
      next={safeNextPath(params.next)}
      notice={params.reset ? "Tu contraseña se ha actualizado. Inicia sesión con la nueva." : undefined}
    />
  );
}

export default function LoginPage(props: PageProps) {
  return (
    <AuthCard
      title="Iniciar sesión"
      description="Accede a tu cuenta de Findy."
      footer={
        <>
          ¿No tienes cuenta?{" "}
          <Link href="/register" className="underline underline-offset-4">
            Regístrate
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <LoginContent {...props} />
      </Suspense>
    </AuthCard>
  );
}
