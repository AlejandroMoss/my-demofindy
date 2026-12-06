import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { safeNextPath } from "@/lib/auth/redirects";

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

async function RegisterContent({ searchParams }: PageProps) {
  const params = await searchParams;
  return <RegisterForm next={safeNextPath(params.next)} />;
}

export default function RegisterPage(props: PageProps) {
  return (
    <AuthCard
      title="Crear cuenta"
      description="Regístrate para comprar en Findy."
      footer={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="underline underline-offset-4">
            Inicia sesión
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <RegisterContent {...props} />
      </Suspense>
    </AuthCard>
  );
}
