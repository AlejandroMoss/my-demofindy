import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { hashPassword } from "../../lib/auth/password";
import {
  closeDb,
  deleteBrandAndProducts,
  deleteStores,
  deleteUsers,
  findCategoryIdBySlug,
  findStoreIdByName,
  insertBrand,
  insertProduct,
  insertStore,
  insertStoreStock,
  insertUser,
} from "./db";

const suffix = randomUUID().slice(0, 8);
const PASSWORD = "clave-tiendas-123";
const product = { slug: `tiendas-${suffix}`, name: `Producto tiendas ${suffix}`, stock: 5, priceCents: 4990 };
const madrid = {
  name: `Tienda Madrid ${suffix}`,
  address: "Calle Mayor 1",
  city: "Madrid",
  postalCode: "28013",
  phone: "34600111222",
  latitude: 40.4168,
  longitude: -3.7038,
};
const barcelona = {
  name: `Tienda Barcelona ${suffix}`,
  address: "Passeig de Gràcia 1",
  city: "Barcelona",
  postalCode: "08007",
  phone: "34600333444",
  latitude: 41.3874,
  longitude: 2.1686,
};
const adminStoreName = `Tienda admin ${suffix}`;

let brandId: string;
const storeIds: string[] = [];
const userIds: string[] = [];

test.beforeAll(async () => {
  const categoryId = await findCategoryIdBySlug("calzado");
  brandId = await insertBrand(`Marca Tiendas ${suffix}`, `marca-tiendas-${suffix}`);
  const productId = await insertProduct({ ...product, brandId, categoryId });

  const madridId = await insertStore({ ...madrid });
  const barcelonaId = await insertStore({ ...barcelona });
  storeIds.push(madridId, barcelonaId);
  await insertStoreStock(madridId, productId, 3);
  await insertStoreStock(barcelonaId, productId, 0);
});

test.afterAll(async () => {
  const adminStoreId = await findStoreIdByName(adminStoreName);
  await deleteStores([...storeIds, ...(adminStoreId ? [adminStoreId] : [])]);
  await deleteBrandAndProducts(brandId);
  await deleteUsers(userIds);
  await closeDb();
});

test("buscar desde la cabecera lleva a los resultados de la tienda", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("searchbox", { name: "Buscar productos" }).fill(suffix);
  await page.getByRole("button", { name: "Buscar" }).click();

  await expect(page).toHaveURL(new RegExp(`/shop\\?q=${suffix}$`));
  // La tarjeta tiene dos enlaces al producto (imagen y título): basta con comprobar el primero.
  await expect(page.getByRole("link", { name: product.name }).first()).toBeVisible();
});

test.describe("con permiso de ubicación", () => {
  test.use({ geolocation: { latitude: madrid.latitude, longitude: madrid.longitude }, permissions: ["geolocation"] });

  test("la ficha ordena las tiendas por distancia y enlaza WhatsApp y cómo llegar", async ({ page }) => {
    await page.goto(`/shop/${product.slug}`);
    const section = page.getByRole("region", { name: "Disponibilidad en tiendas" });

    await section.getByRole("button", { name: "Usar mi ubicación" }).click();

    await expect(section.getByRole("listitem").first()).toContainText(madrid.name);
    await expect(section.getByText("a 0 km")).toBeVisible();
    await expect(section.getByText("Disponible: 3 unidades")).toBeVisible();
    await expect(section.getByText("Agotado en esta tienda")).toBeVisible();
    await expect(section.getByRole("link", { name: "Escribir por WhatsApp" }).first()).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/34600111222\?text=/,
    );
    await expect(section.getByRole("link", { name: "Cómo llegar" }).first()).toHaveAttribute(
      "href",
      /destination=40\.4168,-3\.7038$/,
    );
  });
});

test.describe("sin permiso de ubicación", () => {
  test("sin ubicación se puede filtrar las tiendas por ciudad", async ({ page }) => {
    await page.goto(`/shop/${product.slug}`);
    const section = page.getByRole("region", { name: "Disponibilidad en tiendas" });

    await section.getByRole("button", { name: "Usar mi ubicación" }).click();
    await expect(section.getByRole("status")).toContainText("Elige tu ciudad");

    await section.getByLabel("Ciudad").selectOption("Barcelona");
    await expect(section.getByRole("listitem")).toHaveCount(1);
    await expect(section.getByText(barcelona.name)).toBeVisible();
  });
});

test("un administrador da de alta una tienda", async ({ page }) => {
  const email = `tiendas-admin-${randomUUID()}@findy.test`;
  userIds.push(await insertUser({ name: "Admin tiendas", email, passwordHash: await hashPassword(PASSWORD), role: "ADMIN" }));

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto("/admin/stores/new");
  await page.getByLabel("Nombre", { exact: true }).fill(adminStoreName);
  await page.getByLabel("Teléfono de WhatsApp").fill("+34 600 555 666");
  await page.getByLabel("Dirección", { exact: true }).fill("Calle Admin 5");
  await page.getByLabel("Ciudad", { exact: true }).fill("Valencia");
  await page.getByLabel("Código postal", { exact: true }).fill("46001");
  await page.getByLabel("Latitud").fill("39,4699");
  await page.getByLabel("Longitud").fill("-0.3763");
  await page.getByRole("button", { name: "Crear tienda" }).click();

  await expect(page).toHaveURL(/\/admin\/stores\?saved=1$/);
  await expect(page.getByRole("cell", { name: adminStoreName })).toBeVisible();
});
