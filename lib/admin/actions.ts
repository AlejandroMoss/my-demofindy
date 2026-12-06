"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/dal";
import type { AuthFormState } from "@/lib/auth/form-state";
import { prisma } from "@/lib/db/client";
import { deleteProductImage, uploadProductImage } from "@/lib/storage/images";
import { fieldErrorsFromZod } from "@/lib/validations/auth";
import { parseCoordinate, storeSchema } from "@/lib/validations/stores";
import {
  brandSchema,
  categorySchema,
  isAllowedImage,
  MAX_IMAGES_PER_PRODUCT,
  parseEuroCents,
  productSchema,
  slugify,
} from "@/lib/validations/admin";

const GENERIC_ERROR = "No hemos podido guardar los cambios. Inténtalo de nuevo.";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function isForeignKeyViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2003";
}

function back(path: string, key: "saved" | "error", message: string): never {
  redirect(`${path}?${key}=${encodeURIComponent(message)}`);
}

// --- Marcas y categorías (RF-AD-06, RF-AD-07) ---

export async function saveBrandAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  const parsed = brandSchema.safeParse({ name: text(formData, "name") });
  if (!parsed.success) back("/admin/brands", "error", parsed.error.issues[0].message);

  const name = parsed.data.name;
  const slug = slugify(name);
  if (!slug) back("/admin/brands", "error", "El nombre debe contener letras o números.");

  try {
    if (id) await prisma.brand.update({ where: { id }, data: { name, slug } });
    else await prisma.brand.create({ data: { name, slug } });
  } catch (error) {
    if (isUniqueViolation(error)) back("/admin/brands", "error", "Ya existe una marca con ese nombre.");
    console.error(error);
    back("/admin/brands", "error", GENERIC_ERROR);
  }
  updateTag("products");
  redirect("/admin/brands?saved=1");
}

export async function deleteBrandAction(formData: FormData): Promise<void> {
  await requireAdmin();
  try {
    await prisma.brand.delete({ where: { id: text(formData, "id") } });
  } catch (error) {
    if (isForeignKeyViolation(error)) back("/admin/brands", "error", "No se puede eliminar una marca con productos.");
    console.error(error);
    back("/admin/brands", "error", GENERIC_ERROR);
  }
  updateTag("products");
  redirect("/admin/brands?saved=1");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  const parsed = categorySchema.safeParse({ name: text(formData, "name") });
  if (!parsed.success) back("/admin/categories", "error", parsed.error.issues[0].message);

  const name = parsed.data.name;
  const slug = slugify(name);
  if (!slug) back("/admin/categories", "error", "El nombre debe contener letras o números.");

  try {
    if (id) await prisma.category.update({ where: { id }, data: { name, slug } });
    else await prisma.category.create({ data: { name, slug } });
  } catch (error) {
    if (isUniqueViolation(error)) back("/admin/categories", "error", "Ya existe una categoría con ese nombre.");
    console.error(error);
    back("/admin/categories", "error", GENERIC_ERROR);
  }
  updateTag("products");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  try {
    await prisma.category.delete({ where: { id: text(formData, "id") } });
  } catch (error) {
    if (isForeignKeyViolation(error)) back("/admin/categories", "error", "No se puede eliminar una categoría con productos.");
    console.error(error);
    back("/admin/categories", "error", GENERIC_ERROR);
  }
  updateTag("products");
  redirect("/admin/categories?saved=1");
}

// --- Productos (RF-AD-01 a RF-AD-03) ---

function productInput(formData: FormData) {
  return {
    name: text(formData, "name"),
    description: text(formData, "description"),
    priceEuros: text(formData, "priceEuros"),
    stock: text(formData, "stock"),
    brandId: text(formData, "brandId"),
    categoryId: text(formData, "categoryId"),
    isFeatured: formData.get("isFeatured") === "on",
  };
}

function imageFiles(formData: FormData): File[] {
  return formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
}

/** Sube las imágenes nuevas y las añade al final de la lista del producto. */
async function addImages(productId: string, files: File[]): Promise<void> {
  if (files.length === 0) return;
  const existing = await prisma.productImage.count({ where: { productId } });
  if (existing + files.length > MAX_IMAGES_PER_PRODUCT) {
    throw new Error(`Un producto admite como máximo ${MAX_IMAGES_PER_PRODUCT} imágenes.`);
  }
  for (const [index, file] of files.entries()) {
    const url = await uploadProductImage(file);
    await prisma.productImage.create({ data: { productId, url, position: existing + index } });
  }
}

export type ProductActionState = AuthFormState;

export async function createProductAction(_previous: ProductActionState, formData: FormData): Promise<ProductActionState> {
  await requireAdmin();
  const parsed = productSchema.safeParse(productInput(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const priceCents = parseEuroCents(parsed.data.priceEuros);
  const slug = slugify(parsed.data.name);
  if (priceCents === null || !slug) return { message: "Revisa el precio y el nombre del producto." };

  const files = imageFiles(formData);
  if (files.length > MAX_IMAGES_PER_PRODUCT) return { message: `Puedes subir hasta ${MAX_IMAGES_PER_PRODUCT} imágenes.` };
  if (!files.every(isAllowedImage)) return { message: "Las imágenes deben ser JPEG, PNG o WebP de 5 MB como máximo." };

  let productId: string;
  try {
    const product = await prisma.product.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        priceCents,
        stock: parsed.data.stock,
        isFeatured: parsed.data.isFeatured,
        brandId: parsed.data.brandId,
        categoryId: parsed.data.categoryId,
      },
      select: { id: true },
    });
    productId = product.id;
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: "Ya existe un producto con este nombre." } };
    console.error(error);
    return { message: GENERIC_ERROR };
  }

  try {
    await addImages(productId, files);
  } catch (error) {
    console.error(error);
    updateTag("products");
    return { message: "El producto se ha guardado, pero alguna imagen no se ha podido subir. Súbela desde la edición." };
  }

  updateTag("products");
  redirect(`/admin/products/${productId}?saved=1`);
}

export async function updateProductAction(_previous: ProductActionState, formData: FormData): Promise<ProductActionState> {
  await requireAdmin();
  const id = text(formData, "id");
  const parsed = productSchema.safeParse(productInput(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const priceCents = parseEuroCents(parsed.data.priceEuros);
  if (priceCents === null) return { fieldErrors: { priceEuros: "Introduce un precio válido, por ejemplo 12,50" } };

  const files = imageFiles(formData);
  if (!files.every(isAllowedImage)) return { message: "Las imágenes deben ser JPEG, PNG o WebP de 5 MB como máximo." };

  try {
    await prisma.product.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        priceCents,
        stock: parsed.data.stock,
        isFeatured: parsed.data.isFeatured,
        brandId: parsed.data.brandId,
        categoryId: parsed.data.categoryId,
      },
    });
    await addImages(id, files);
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: "Ya existe un producto con este nombre." } };
    console.error(error);
    return { message: GENERIC_ERROR };
  }

  updateTag("products");
  redirect(`/admin/products/${id}?saved=1`);
}

export async function deleteProductImageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const image = await prisma.productImage.findUnique({ where: { id: text(formData, "imageId") }, select: { id: true, url: true, productId: true } });
  if (!image) redirect("/admin/products");

  try {
    await deleteProductImage(image.url);
  } catch (error) {
    console.error("No se pudo borrar el archivo de la imagen", error);
  }
  await prisma.productImage.delete({ where: { id: image.id } });
  updateTag("products");
  redirect(`/admin/products/${image.productId}?saved=1`);
}

/** Baja lógica del producto (RF-AD-03, D19): deja de mostrarse, pero conserva los pedidos. */
export async function archiveProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await prisma.product.update({ where: { id: text(formData, "id") }, data: { deletedAt: new Date() } });
  updateTag("products");
  redirect("/admin/products?saved=1");
}

// --- Tiendas (RF-AD-08) e inventario por tienda (RF-AD-09) ---

function storeInput(formData: FormData) {
  return {
    name: text(formData, "name"),
    address: text(formData, "address"),
    city: text(formData, "city"),
    postalCode: text(formData, "postalCode"),
    phone: text(formData, "phone"),
    latitude: text(formData, "latitude"),
    longitude: text(formData, "longitude"),
    isActive: formData.get("isActive") === "on",
  };
}

export async function saveStoreAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  await requireAdmin();
  const id = text(formData, "id");
  const parsed = storeSchema.safeParse(storeInput(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const latitude = parseCoordinate(parsed.data.latitude, 90);
  const longitude = parseCoordinate(parsed.data.longitude, 180);
  if (latitude === null || longitude === null) return { message: "Revisa las coordenadas de la tienda." };

  const data = { ...parsed.data, latitude, longitude };
  try {
    if (id) await prisma.store.update({ where: { id }, data });
    else await prisma.store.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: "Ya existe una tienda con este nombre." } };
    console.error(error);
    return { message: GENERIC_ERROR };
  }

  // Las tiendas aparecen en la ficha de cada producto, por eso se invalidan ambas etiquetas.
  updateTag("stores");
  updateTag("products");
  redirect("/admin/stores?saved=1");
}

/** Guarda las unidades de un producto en cada tienda. Los campos vacíos cuentan como 0. */
export async function updateProductStoreStockAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const productId = text(formData, "productId");
  const rows = [...formData.entries()]
    .filter(([key]) => key.startsWith("stock-"))
    .map(([key, value]) => ({
      storeId: key.slice("stock-".length),
      quantity: typeof value === "string" && value.trim() !== "" ? Number(value) : 0,
    }));

  if (rows.some(({ quantity }) => !Number.isInteger(quantity) || quantity < 0 || quantity > 100000)) {
    back(`/admin/products/${productId}`, "error", "Las cantidades deben ser números enteros entre 0 y 100000.");
  }

  try {
    await prisma.$transaction(
      rows.map(({ storeId, quantity }) =>
        prisma.storeStock.upsert({
          where: { storeId_productId: { storeId, productId } },
          create: { storeId, productId, quantity },
          update: { quantity },
        }),
      ),
    );
  } catch (error) {
    console.error(error);
    back(`/admin/products/${productId}`, "error", GENERIC_ERROR);
  }

  updateTag("stores");
  updateTag("products");
  redirect(`/admin/products/${productId}?saved=1`);
}
