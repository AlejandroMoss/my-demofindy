import Link from "next/link";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";

const LINKS = [
  { href: "/account", label: "Mi perfil" },
  { href: "/account/orders", label: "Mis pedidos" },
  { href: "/account/password", label: "Cambiar contraseña" },
];

export function AccountNav() {
  return (
    <nav aria-label="Cuenta" className="flex flex-col gap-1">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">
          {link.label}
        </Link>
      ))}
      <form action={logoutAction} className="pt-2">
        <Button type="submit" variant="outline" size="sm" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </nav>
  );
}
