import type { ReactNode } from "react";
import { AccountNav } from "@/components/account/account-nav";
import { verifySession } from "@/lib/auth/dal";

// Toda la sección depende de la sesión: se renderiza en cada petición.
export const instant = false;

export default async function AccountLayout({ children }: { children: ReactNode }) {
  await verifySession("/account");

  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 gap-8 px-4 py-8 md:grid-cols-[200px_1fr] md:px-6">
      <AccountNav />
      <div className="min-w-0 space-y-6">{children}</div>
    </main>
  );
}
