import { createHash, randomBytes, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { hashPassword } from "../../lib/auth/password";
import {
  closeDb,
  countUnusedResetTokens,
  deleteUsers,
  findUserIdByEmail,
  insertResetToken,
  insertUser,
} from "./db";

const PASSWORD = "clave-e2e-123";
const createdUserIds: string[] = [];

async function createUser(role: "CUSTOMER" | "ADMIN" = "CUSTOMER", password = PASSWORD) {
  const email = `e2e-${randomUUID()}@findy.test`;
  const id = await insertUser({
    name: "Usuario E2E",
    email,
    passwordHash: await hashPassword(password),
    role,
  });
  createdUserIds.push(id);
  return { id, email };
}

/** Inserta un token de recuperación con valor conocido y devuelve el token en claro. */
async function createResetToken(userId: string, expiresInMs: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await insertResetToken(
    userId,
    createHash("sha256").update(token).digest("hex"),
    new Date(Date.now() + expiresInMs),
  );
  return token;
}

async function login(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/** Entra por una ruta protegida para que el login vuelva a ella. */
async function loginFromAccount(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto("/account");
  await login(page, email, password);
  await expect(page).toHaveURL(/\/account$/);
}

test.afterAll(async () => {
  await deleteUsers(createdUserIds);
  await closeDb();
});

test("el registro crea la cuenta, inicia sesión y permite ver la cuenta", async ({ page }) => {
  const email = `e2e-${randomUUID()}@findy.test`;

  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Ana Prueba");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL("/");
  const created = await findUserIdByEmail(email);
  expect(created?.role).toBe("CUSTOMER");
  if (created) createdUserIds.push(created.id);

  await page.goto("/account");
  await expect(page.getByRole("heading", { name: "Mi perfil" })).toBeVisible();
});

test("una ruta protegida redirige a login y vuelve a ella tras iniciar sesión", async ({ page }) => {
  const user = await createUser();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);

  await login(page, user.email);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "Mi perfil" })).toBeVisible();
});

test("el login sin ruta de retorno lleva a la portada", async ({ page }) => {
  const user = await createUser();

  await page.goto("/login");
  await login(page, user.email);
  await expect(page).toHaveURL("/");
});

test("las credenciales incorrectas muestran un error genérico", async ({ page }) => {
  const user = await createUser();

  await page.goto("/login");
  await login(page, user.email, "contraseña-equivocada");

  await expect(page.getByText("Email o contraseña incorrectos.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("cerrar sesión impide volver a la cuenta sin iniciar sesión", async ({ page }) => {
  const user = await createUser();

  await loginFromAccount(page, user.email);

  await page.getByRole("main").getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
});

test("un cliente no puede acceder al área de administración", async ({ page }) => {
  const customer = await createUser("CUSTOMER");

  await loginFromAccount(page, customer.email);

  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Administración" })).toHaveCount(0);
});

test("un administrador accede al área de administración", async ({ page }) => {
  const admin = await createUser("ADMIN");

  await loginFromAccount(page, admin.email);

  // /admin redirige a la sección de productos (fase 7).
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
});

test("la solicitud de recuperación responde igual y guarda un token de un solo uso", async ({ page }) => {
  const user = await createUser();

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Enviar enlace" }).click();

  await expect(page.getByText("Si el email existe, te hemos enviado un enlace")).toBeVisible();
  expect(await countUnusedResetTokens(user.id)).toBe(1);
});

test("restablecer la contraseña cambia la clave, cierra sesiones y el enlace no se puede reutilizar", async ({ page }) => {
  const user = await createUser();
  const token = await createResetToken(user.id, 60 * 60 * 1000);
  const newPassword = "nueva-clave-e2e-456";

  await loginFromAccount(page, user.email);

  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.getByLabel("Nueva contraseña", { exact: true }).fill(newPassword);
  await page.getByLabel("Repite la nueva contraseña").fill(newPassword);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();

  await expect(page).toHaveURL(/\/login\?reset=1$/);
  await expect(page.getByText("Tu contraseña se ha actualizado")).toBeVisible();

  // La sesión anterior queda cerrada.
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);

  // La contraseña anterior ya no funciona y la nueva sí.
  await login(page, user.email, PASSWORD);
  await expect(page.getByText("Email o contraseña incorrectos.")).toBeVisible();
  await login(page, user.email, newPassword);
  await expect(page).toHaveURL(/\/account$/);

  // Reutilizar el mismo enlace falla.
  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("otra-clave-e2e-789");
  await page.getByLabel("Repite la nueva contraseña").fill("otra-clave-e2e-789");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText("El enlace no es válido o ha caducado.")).toBeVisible();
});

test("un enlace de recuperación caducado no permite cambiar la contraseña", async ({ page }) => {
  const user = await createUser();
  const token = await createResetToken(user.id, -1000);

  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("nueva-clave-e2e-456");
  await page.getByLabel("Repite la nueva contraseña").fill("nueva-clave-e2e-456");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();

  await expect(page.getByText("El enlace no es válido o ha caducado.")).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password/);
});
