import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  closeDb,
  deleteBrandAndProducts,
  findCategoryIdBySlug,
  insertBrand,
  insertProduct,
} from "./db";

// Datos propios de esta suite: una marca con 13 productos (dos páginas) y un producto con baja lógica.
const suffix = randomUUID().slice(0, 8);
const brandSlug = `marca-e2e-${suffix}`;
const deletedSlug = `eliminado-e2e-${suffix}`;
const deletedName = `Producto eliminado ${suffix}`;

let brandId: string;

test.beforeAll(async () => {
  const calzadoId = await findCategoryIdBySlug("calzado");
  brandId = await insertBrand(`Marca E2E ${suffix}`, brandSlug);

  for (let index = 1; index <= 13; index += 1) {
    await insertProduct({
      slug: `e2e-${suffix}-${index}`,
      name: `Producto E2E ${index}`,
      brandId,
      categoryId: calzadoId,
      priceCents: 1000 + index * 100,
      stock: 5,
    });
  }

  await insertProduct({
    slug: deletedSlug,
    name: deletedName,
    brandId,
    categoryId: calzadoId,
    priceCents: 500,
    stock: 5,
    deleted: true,
  });
});

test.afterAll(async () => {
  await deleteBrandAndProducts(brandId);
  await closeDb();
});

test("la portada muestra el banner, las categorías y los destacados", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Equipamiento para tu próxima aventura" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Explora por categoría" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Calzado" }).first()).toHaveAttribute("href", "/shop?category=calzado");
  await expect(page.getByRole("heading", { name: "Destacados" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
});

test("el listado pagina de 12 en 12 y excluye los productos con baja lógica", async ({ page }) => {
  await page.goto(`/shop?brand=${brandSlug}`);

  await expect(page.getByText("13 productos")).toBeVisible();
  await expect(page.locator("article")).toHaveCount(12);
  await expect(page.getByText(deletedName)).toHaveCount(0);

  await page.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(new RegExp(`brand=${brandSlug}&page=2$`));
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByText("Página 2 de 2")).toBeVisible();
});

test("ordenar por precio ascendente pone primero el producto más barato", async ({ page }) => {
  await page.goto(`/shop?brand=${brandSlug}&sort=price_asc`);

  await expect(page.locator("article").first()).toContainText("Producto E2E 1");
});

test("los filtros de categoría y marca reducen el listado", async ({ page }) => {
  await page.goto("/shop?category=ropa&brand=monte-verde");

  await expect(page.getByText("Chaqueta Cortavientos")).toBeVisible();
  await expect(page.getByText("Botas Monte Alta")).toHaveCount(0);
});

test("un producto agotado aparece como agotado y no se puede comprar", async ({ page }) => {
  await page.goto("/shop/sandalias-playa");

  await expect(page.getByRole("heading", { name: "Sandalias Playa" })).toBeVisible();
  await expect(page.getByText("Sin unidades disponibles")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sin stock" })).toBeDisabled();
});

test("la ficha muestra precio, unidades y valoración sin valoraciones", async ({ page }) => {
  await page.goto("/shop/botas-monte-alta");

  await expect(page.getByRole("heading", { name: "Botas Monte Alta" })).toBeVisible();
  // La barra de compra móvil repite el precio en el DOM oculto: se comprueba solo el visible.
  await expect(page.getByText(/129,50/).filter({ visible: true })).toBeVisible();
  await expect(page.getByText("4 unidades disponibles")).toBeVisible();
  await expect(page.getByText("Sin valoraciones")).toBeVisible();
});

test("un producto inexistente o con baja lógica devuelve 404", async ({ page }) => {
  const missing = await page.goto("/shop/no-existe-e2e");
  expect(missing?.status()).toBe(404);

  const deleted = await page.goto(`/shop/${deletedSlug}`);
  expect(deleted?.status()).toBe(404);
});
