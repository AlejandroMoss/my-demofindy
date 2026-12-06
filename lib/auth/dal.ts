import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { getCurrentSessionTokenHash } from "./session";
import { SESSION_RENEW_THRESHOLD_DAYS, SESSION_TTL_DAYS } from "./constants";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

/**
 * Usuario de la sesión actual, o null. Consulta la base de datos en cada petición
 * (no confía solo en la cookie) y se memoriza durante el render de la misma petición.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const tokenHash = await getCurrentSessionTokenHash();
  if (!tokenHash) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  const now = new Date();
  if (!session || session.expiresAt <= now) return null;

  // Renovación en uso: si a la sesión le quedan menos de SESSION_RENEW_THRESHOLD_DAYS, se extiende.
  const renewBefore = new Date(now.getTime() + (SESSION_TTL_DAYS - SESSION_RENEW_THRESHOLD_DAYS) * DAY_MS);
  if (session.expiresAt < renewBefore) {
    await prisma.session.updateMany({
      where: { id: session.id },
      data: { expiresAt: new Date(now.getTime() + SESSION_TTL_DAYS * DAY_MS) },
    });
  }

  return session.user;
});

/**
 * Exige una sesión válida. Si no existe, redirige a login y deja la ruta de retorno.
 * Usar en páginas y layouts fuera de Suspense para que la redirección sea un 307 real.
 */
export async function verifySession(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }
  return user;
}

/**
 * Exige una sesión de administrador. Un cliente recibe 404 para no revelar
 * que el área de administración existe (RNF de acceso restringido).
 */
export async function requireAdmin(returnTo = "/admin"): Promise<CurrentUser> {
  const user = await verifySession(returnTo);
  if (user.role !== "ADMIN") {
    notFound();
  }
  return user;
}
