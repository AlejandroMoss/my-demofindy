import { createHash, randomBytes } from "node:crypto";

/** Token aleatorio de 32 bytes, codificado en base64url. Solo se entrega al cliente. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Hash SHA-256 del token. Es lo único que se guarda en la base de datos. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
