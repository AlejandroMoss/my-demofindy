import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { hashPassword } from "../../lib/auth/password";
import {
  closeDb,
  deleteBrandAndProducts,
  deleteUsers,
  findCategoryIdBySlug,
  insertBrand,
  insertProduct,
  insertUser,
  updateProduct,
} from "./db";

const suffix = randomUUID().slice(0, 8);
const brandSlug = `marca-cart-${suffix}`;
const PASSWORD = "clave-cart-123";
const productA = { slug: `cart-a-${suffix}`, name: `Producto carrito A ${suffix}`, stock: 5, priceCents: 1500 };
const productB = { slug: `cart-b-${suffix}`, name: `Producto carrito B ${suffix}`, stock: 2, priceCents: 2500 };
const productC = { slug: `cart-c-${suffix}`, name: `Producto carrito C ${suffix}`, stock: 5, priceCents: 1500 };
const productD = { slug: `cart-d-${suffix}`, name: `Producto carrito D ${suffix}`, stock: 3, priceCents: 1500 };

let brandId: string;
const userIds: string[] = [];

test.beforeAll(async () => {
  const calzadoId = await findCategoryIdBySlug("calzado");
  brandId = await insertBrand(`Marca Cart ${suffix}`, brandSlug);
  for (const product of [productA, productB, productC, productD]) {
    await insertProduct({ ...product, brandId, categoryId: calzadoId });
  }
});

test.afterAll(async () => {
  await deleteUsers(userIds);
  await deleteBrandAndProducts(brandId);
  await closeDb();
});

test("un visitante añade, cambia la cantidad y quita un producto", async ({ page }) => {
  await page.goto(`/shop/${productA.slug}`);
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();

  await page.goto("/cart");
  const line = page.getByRole("group", { name: `Cantidad de ${productA.name}` });
  await line.getByRole("button", { name: "Añadir una unidad" }).click();
  await expect(line.getByText("2", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Eliminar ${productA.name}` }).click();
  await expect(page.getByRole("heading", { name: "Tu carrito está vacío" })).toBeVisible();
});

test("el selector no permite superar el stock disponible", async ({ page }) => {
  await page.goto(`/shop/${productB.slug}`);

  await page.getByRole("button", { name: "Añadir una unidad" }).click();
  await expect(page.getByRole("button", { name: "Añadir una unidad" })).toBeDisabled();

  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 2 artículos" })).toBeVisible();
});

test("el carrito de visitante se fusiona al iniciar sesión y deja de guardarse en el navegador", async ({ page }) => {
  const email = `cart-${randomUUID()}@findy.test`;
  userIds.push(await insertUser({ name: "Cliente carrito", email, passwordHash: await hashPassword(PASSWORD), role: "CUSTOMER" }));

  await page.goto(`/shop/${productA.slug}`);
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(page).toHaveURL(/\/account$/);

  // Tras recargar, el contador sale del servidor; el carrito local se vacía cuando la sesión lo confirma.
  await page.reload();
  await expect(page.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem("findy.cart.v1"))).toBeNull();
});

test("un cambio de precio desde que se añadió se avisa al abrir el carrito", async ({ page }) => {
  await page.goto(`/shop/${productC.slug}`);
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();

  await updateProduct(productC.slug, { priceCents: 1800 });
  await page.goto("/cart");

  await expect(page.getByText(/El precio de .* ha cambiado de 15,00\s€ a 18,00\s€\./)).toBeVisible();
});

test("un descenso de stock deja el aviso debajo de la línea afectada", async ({ page }) => {
  await page.goto(`/shop/${productD.slug}`);
  await page.getByRole("button", { name: "Añadir una unidad" }).click();
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("link", { name: "Carrito, 2 artículos" })).toBeVisible();

  await updateProduct(productD.slug, { stock: 1 });
  await page.goto("/cart");

  const line = page.locator("li", { has: page.getByRole("group", { name: `Cantidad de ${productD.name}` }) });
  await expect(line.getByText(`Solo quedan 1 unidades de ${productD.name}.`)).toBeVisible();
});

test("un cambio hecho en otra pestaña se avisa en la página del carrito", async ({ browser }) => {
  const context = await browser.newContext();
  const shop = await context.newPage();
  const cart = await context.newPage();

  await shop.goto(`/shop/${productA.slug}`);
  await shop.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(shop.getByRole("link", { name: "Carrito, 1 artículos" })).toBeVisible();

  await cart.goto("/cart");
  await expect(cart.getByRole("heading", { name: "Carrito", exact: true })).toBeVisible();

  await shop.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(cart.getByText("Tu carrito se ha actualizado en otra pestaña.")).toBeVisible();

  await context.close();
});
