import { ChangePasswordForm } from "@/components/auth/change-password-form";

export default function PasswordPage() {
  return (
    <section className="max-w-md space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Cambiar contraseña</h1>
        <p className="text-sm text-muted-foreground">Al cambiarla se cierran las demás sesiones abiertas.</p>
      </header>
      <ChangePasswordForm />
    </section>
  );
}
