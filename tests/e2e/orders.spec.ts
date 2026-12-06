import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { hashPassword } from "../../lib/auth/password";
import {
  closeDb,
  deleteBrandAndProducts,
  deleteOrdersForUsers,
  deleteUsers,
  findCategoryIdBySlug,
  findProductStock,
  insertBrand,
  insertProduct,
  insertUser,
  setOrderStatus,
} from "./db";

const suffix = randomUUID().slice(0, 8);
const PASSWORD = "clave-pedidos-123";
const brandSlug = `marca-pedidos-${suffix}`;
const confirmProduct = { slug: `pedido-a-${suffix}`, name: `Producto pedido A ${suffix}`, stock: 5, priceCents: 1990 };
const cancelProduct = { slug: `pedido-b-${suffix}`, name: `Producto pedido B ${suffix}`, stock: 3, priceCents: 2990 };
const ratedProduct = { slug: `pedido-c-${suffix}`, name: `Producto pedido C ${suffix}`, stock: 5, priceCents: 1500 };
const adminProductName = `Producto admin ${suffix}`;

const ADDRESS = {
  name: "Ana Prueba",
  phone: "600111222",
  street: "Calle Mayor 1",
  city: "Madrid",
  postal: "28013",
  country: "España",
};

let brandId: string;
let categoryId: string;
const userIds: string[] = [];

test.beforeAll(async () => {
  categoryId = await findCategoryIdBySlug("calzado");
  brandId = await insertBrand(`Marca Pedidos ${suffix}`, brandSlug);
  for (const product of [confirmProduct, cancelProduct, ratedProduct]) {
    await insertProduct({ ...product, brandId, categoryId });
  }
});

test.afterAll(async () => {
  await deleteOrdersForUsers(userIds);
  await deleteUsers(userIds);
  await deleteBrandAndProducts(brandId);
  await closeDb();
});

async function createUser(label: string, role: "CUSTOMER" | "ADMIN" = "CUSTOMER"): Promise<string> {
  const email = `pedidos-${label}-${randomUUID()}@findy.test`;
  userIds.push(await insertUser({ name: `Usuario ${label}`, email, passwordHash: await hashPassword(PASSWORD), role }));
  return email;
}

async function login(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Añade un producto, rellena la dirección y paga contra reembolso. Devuelve el número de pedido. */
async function placeCashOnDeliveryOrder(page: Page, slug: string): Promise<string> {
  await page.goto(`/shop/${slug}`);
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();

  await page.goto("/checkout");
  await page.getByLabel("Nombre del destinatario").fill(ADDRESS.name);
  await page.getByLabel("Teléfono").fill(ADDRESS.phone);
  await page.getByLabel("Calle y número").fill(ADDRESS.street);
  await page.getByLabel("Ciudad").fill(ADDRESS.city);
  await page.getByLabel("Código postal").fill(ADDRESS.postal);
  await page.getByLabel("País").fill(ADDRESS.country);
  await page.getByLabel("Contra reembolso").check();
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  await expect(page.getByRole("heading", { name: "¡Gracias por tu pedido!" })).toBeVisible();
  return decodeURIComponent(new URL(page.url()).pathname.split("/").pop() ?? "");
}

test("un cliente completa un pedido contra reembolso y ve la confirmación", async ({ page }) => {
  await login(page, await createUser("confirm"));

  const orderNumber = await placeCashOnDeliveryOrder(page, confirmProduct.slug);

  expect(orderNumber).not.toBe("");
  await expect(page.getByText("Pagarás al recibir el pedido.")).toBeVisible();
  expect(await findProductStock(confirmProduct.slug)).toBe(confirmProduct.stock - 1);
});

test("un cliente cancela su pedido y el stock vuelve a estar disponible", async ({ page }) => {
  await login(page, await createUser("cancel"));

  const orderNumber = await placeCashOnDeliveryOrder(page, cancelProduct.slug);
  expect(await findProductStock(cancelProduct.slug)).toBe(cancelProduct.stock - 1);

  await page.goto(`/account/orders/${orderNumber}`);
  await page.getByText("Cancelar pedido", { exact: true }).click();
  await page.getByRole("button", { name: "Confirmar cancelación" }).click();

  await expect(page.getByText("Tu pedido se ha cancelado y el stock se ha devuelto.")).toBeVisible();
  expect(await findProductStock(cancelProduct.slug)).toBe(cancelProduct.stock);
});

test("un cliente califica un producto de un pedido entregado", async ({ page }) => {
  await login(page, await createUser("rate"));

  const orderNumber = await placeCashOnDeliveryOrder(page, ratedProduct.slug);
  await setOrderStatus(orderNumber, "DELIVERED");

  await page.goto(`/account/orders/${orderNumber}`);
  await page.getByRole("button", { name: "4 estrellas" }).click();

  await expect(page.getByText("Tu calificación: 4 de 5")).toBeVisible();
});

test("un administrador crea un producto desde el panel", async ({ page }) => {
  await login(page, await createUser("admin", "ADMIN"));

  await page.goto("/admin/products/new");
  await page.getByLabel("Nombre", { exact: true }).fill(adminProductName);
  await page.getByLabel("Precio (€, IVA incluido)", { exact: true }).fill("19,90");
  await page.getByLabel("Unidades en stock", { exact: true }).fill("7");
  await page.getByLabel("Marca", { exact: true }).selectOption({ value: brandId });
  await page.getByLabel("Categoría", { exact: true }).selectOption({ value: categoryId });
  await page.getByLabel("Descripción", { exact: true }).fill("Descripción de prueba creada desde el panel.");
  await page.getByRole("button", { name: "Crear producto" }).click();

  await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]+\?saved=1$/);
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue(adminProductName);
});
