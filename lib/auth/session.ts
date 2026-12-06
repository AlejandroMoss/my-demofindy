import { cookies } from "next/headers";
import { prisma } from "@/lib/db/client";
import {
  SESSION_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_DAYS,
} from "./constants";
import { generateToken, hashToken } from "./tokens";

const DAY_MS = 24 * 60 * 60 * 1000;

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  };
}

/** Crea una sesión en la base de datos y guarda su token en la cookie. Solo usar en Server Actions o Route Handlers. */
export async function createSession(userId: string): Promise<void> {
  const token = generateToken();
  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_DAYS * DAY_MS),
    },
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
}

/** Devuelve el hash del token de la sesión actual, o null si no hay cookie. */
export async function getCurrentSessionTokenHash(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE_NAME)?.value;
  return token ? hashToken(token) : null;
}

/** Cierra la sesión actual: borra el registro y la cookie. */
export async function destroyCurrentSession(): Promise<void> {
  const tokenHash = await getCurrentSessionTokenHash();
  if (tokenHash) {
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  const jar = await cookies();
  jar.delete(SESSION_COOKIE_NAME);
}

/**
 * Cierra todas las sesiones de un usuario, salvo la indicada.
 * Se usa al cambiar o restablecer la contraseña.
 */
export async function deleteUserSessions(userId: string, keepTokenHash?: string | null): Promise<void> {
  await prisma.session.deleteMany({
    where: {
      userId,
      ...(keepTokenHash ? { NOT: { tokenHash: keepTokenHash } } : {}),
    },
  });
}
