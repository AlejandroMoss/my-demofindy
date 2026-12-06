import { hash, verify } from "@node-rs/argon2";

// El algoritmo por defecto de @node-rs/argon2 es Argon2id (TS sección 7).
export async function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/**
 * Hash de referencia para igualar el tiempo de respuesta del login cuando el email no existe,
 * de forma que no se pueda deducir qué cuentas están registradas.
 */
export function getDummyPasswordHash(): Promise<string> {
  dummyHash ??= hashPassword("findy-timing-reference");
  return dummyHash;
}
