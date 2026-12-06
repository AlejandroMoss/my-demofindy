"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { getAppUrl } from "@/lib/config";
import { parseGuestCart } from "@/lib/cart/schemas";
import { mergeGuestCart } from "@/lib/cart/service";
import { getEmailService } from "@/lib/services/email";
import { passwordResetEmail } from "@/lib/services/email-templates";
import {
  changePasswordSchema,
  fieldErrorsFromZod,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import { PASSWORD_RESET_TTL_MINUTES } from "./constants";
import { getCurrentUser } from "./dal";
import type { AuthFormState } from "./form-state";
import { enforceRateLimit, RateLimitExceededError } from "./rate-limit";
import { safeNextPath } from "./redirects";
import { getDummyPasswordHash, hashPassword, verifyPassword } from "./password";
import {
  createSession,
  deleteUserSessions,
  destroyCurrentSession,
  getCurrentSessionTokenHash,
} from "./session";
import { generateToken, hashToken } from "./tokens";

const GENERIC_ERROR = "No hemos podido completar la operación. Inténtalo de nuevo más tarde.";
const INVALID_RESET_LINK = "El enlace no es válido o ha caducado. Solicita uno nuevo.";
const RESET_REQUEST_SENT =
  "Si el email existe, te hemos enviado un enlace para restablecer tu contraseña.";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function clientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
}

/** Traduce un fallo de limitación o de configuración a un mensaje seguro para el usuario. */
function failureMessage(error: unknown): string {
  if (error instanceof RateLimitExceededError) return error.message;
  console.error(error);
  return GENERIC_ERROR;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function registerAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = {
    name: formValue(formData, "name"),
    email: formValue(formData, "email"),
    password: formValue(formData, "password"),
  };
  const values = { name: raw.name, email: raw.email };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFromZod(parsed.error), values };
  }
  const { name, email, password } = parsed.data;
  const duplicateEmail = { fieldErrors: { email: "Ya existe una cuenta con este email" }, values };

  try {
    await enforceRateLimit("register", [await clientIp()]);
  } catch (error) {
    return { message: failureMessage(error), values };
  }

  let userId: string;
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return duplicateEmail;

    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    // Dos registros simultáneos con el mismo email: la restricción única decide.
    if (isUniqueViolation(error)) return duplicateEmail;
    return { message: failureMessage(error), values };
  }

  await createSession(userId);
  await mergeGuestCart(userId, parseGuestCart(formValue(formData, "guestCart")));
  redirect(safeNextPath(formValue(formData, "next")));
}

export async function loginAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = {
    email: formValue(formData, "email"),
    password: formValue(formData, "password"),
  };
  const values = { email: raw.email };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFromZod(parsed.error), values };
  }
  const { email, password } = parsed.data;

  try {
    await enforceRateLimit("login", [`email:${email}`, `ip:${await clientIp()}`]);
  } catch (error) {
    return { message: failureMessage(error), values };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
  // Se verifica siempre un hash, exista o no el usuario, para no revelar qué emails están registrados.
  const passwordMatches = await verifyPassword(
    user?.passwordHash ?? (await getDummyPasswordHash()),
    password,
  );
  if (!user || !passwordMatches) {
    return { message: "Email o contraseña incorrectos.", values };
  }

  await createSession(user.id);
  await mergeGuestCart(user.id, parseGuestCart(formValue(formData, "guestCart")));
  redirect(safeNextPath(formValue(formData, "next")));
}

export async function logoutAction(): Promise<void> {
  await destroyCurrentSession();
  redirect("/");
}

export async function forgotPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formValue(formData, "email") });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFromZod(parsed.error) };
  }
  const { email } = parsed.data;

  try {
    await enforceRateLimit("passwordReset", [`email:${email}`, `ip:${await clientIp()}`]);
  } catch (error) {
    return { message: failureMessage(error) };
  }

  // La respuesta es la misma exista o no la cuenta (RF-AU-03).
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });
  if (user) {
    try {
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });

      const token = generateToken();
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000),
        },
      });

      const resetUrl = `${getAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
      const { subject, text, html } = passwordResetEmail(resetUrl);
      await getEmailService().send({ to: user.email, subject, text, html });
    } catch (error) {
      console.error("No se pudo enviar el email de restablecimiento", error);
    }
  }

  return { success: true, message: RESET_REQUEST_SENT };
}

export async function resetPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formValue(formData, "token"),
    password: formValue(formData, "password"),
    confirmPassword: formValue(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors = fieldErrorsFromZod(parsed.error);
    return fieldErrors.token ? { message: INVALID_RESET_LINK } : { fieldErrors };
  }
  const { token, password } = parsed.data;

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    return { message: INVALID_RESET_LINK };
  }

  const passwordHash = await hashPassword(password);
  const consumed = await prisma.$transaction(async (tx) => {
    // El token se marca como usado solo si sigue sin usar: evita dos restablecimientos simultáneos.
    const marked = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (marked.count !== 1) return false;

    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    // Restablecer la contraseña cierra todas las sesiones abiertas (RF-AU-04).
    await tx.session.deleteMany({ where: { userId: record.userId } });
    return true;
  });
  if (!consumed) {
    return { message: INVALID_RESET_LINK };
  }

  redirect("/login?reset=1");
}

export async function changePasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await getCurrentUser();
  if (!user) {
    return { message: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formValue(formData, "currentPassword"),
    newPassword: formValue(formData, "newPassword"),
    confirmPassword: formValue(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsFromZod(parsed.error) };
  }

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!current || !(await verifyPassword(current.passwordHash, parsed.data.currentPassword))) {
    return { fieldErrors: { currentPassword: "La contraseña actual no es correcta" } };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });
  // Se cierran las demás sesiones y se conserva la actual (RF-PE-05).
  await deleteUserSessions(user.id, await getCurrentSessionTokenHash());

  return { success: true, message: "Tu contraseña se ha actualizado." };
}
