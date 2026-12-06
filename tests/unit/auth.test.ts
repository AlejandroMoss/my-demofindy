import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../lib/auth/password";
import { safeNextPath } from "../../lib/auth/redirects";
import { generateToken, hashToken } from "../../lib/auth/tokens";
import {
  changePasswordSchema,
  fieldErrorsFromZod,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../../lib/validations/auth";

describe("contraseñas", () => {
  it("guarda un hash Argon2id que no contiene la contraseña", async () => {
    const hash = await hashPassword("clave-segura-123");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(hash).not.toContain("clave-segura-123");
  });

  it("verifica la contraseña correcta y rechaza la incorrecta", async () => {
    const hash = await hashPassword("clave-segura-123");
    expect(await verifyPassword(hash, "clave-segura-123")).toBe(true);
    expect(await verifyPassword(hash, "otra-clave-456")).toBe(false);
  });

  it("no lanza error con un hash mal formado", async () => {
    expect(await verifyPassword("no-es-un-hash", "clave-segura-123")).toBe(false);
  });

  it("genera hashes distintos para la misma contraseña (salt)", async () => {
    const first = await hashPassword("clave-segura-123");
    const second = await hashPassword("clave-segura-123");
    expect(first).not.toBe(second);
  });
});

describe("tokens", () => {
  it("genera tokens aleatorios de 32 bytes en base64url", () => {
    const token = generateToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(token);
  });

  it("hashea el token con SHA-256 de forma determinista", () => {
    const token = generateToken();
    const hash = hashToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).toBe(hash);
    expect(hash).not.toBe(token);
  });
});

describe("safeNextPath", () => {
  it("permite rutas internas", () => {
    expect(safeNextPath("/account")).toBe("/account");
    expect(safeNextPath("/checkout?step=2")).toBe("/checkout?step=2");
  });

  it.each([
    ["https://evil.example"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["javascript:alert(1)"],
    ["/ruta\ncon-salto"],
    [""],
  ])("rechaza %j y usa la ruta por defecto", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });

  it("usa la ruta por defecto si no es texto", () => {
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath(["/a"])).toBe("/");
    expect(safeNextPath(undefined, "/inicio")).toBe("/inicio");
  });
});

describe("validaciones de autenticación", () => {
  it("normaliza el email en el registro", () => {
    const parsed = registerSchema.parse({
      name: "Ana",
      email: "  Ana@Mail.COM ",
      password: "clave-segura-123",
    });
    expect(parsed.email).toBe("ana@mail.com");
  });

  it("exige una contraseña de al menos 8 caracteres", () => {
    const result = registerSchema.safeParse({ name: "Ana", email: "ana@mail.com", password: "corta" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromZod(result.error).password).toContain("8 caracteres");
    }
  });

  it("rechaza un email mal formado", () => {
    expect(loginSchema.safeParse({ email: "no-es-email", password: "x" }).success).toBe(false);
  });

  it("exige contraseña en el login", () => {
    expect(loginSchema.safeParse({ email: "ana@mail.com", password: "" }).success).toBe(false);
  });

  it("detecta contraseñas que no coinciden al restablecer", () => {
    const result = resetPasswordSchema.safeParse({
      token: "a".repeat(43),
      password: "clave-segura-123",
      confirmPassword: "clave-distinta-456",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromZod(result.error).confirmPassword).toBe("Las contraseñas no coinciden");
    }
  });

  it("rechaza reutilizar la contraseña actual al cambiarla", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "clave-segura-123",
      newPassword: "clave-segura-123",
      confirmPassword: "clave-segura-123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromZod(result.error).newPassword).toContain("distinta");
    }
  });
});
