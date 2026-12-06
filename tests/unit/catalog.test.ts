import { describe, expect, it } from "vitest";
import {
  clampPage,
  pageOffset,
  PAGE_SIZE,
  resolveSort,
  totalPages,
} from "../../lib/domain/catalog";
import { parseCatalogParams } from "../../lib/validations/catalog";

describe("resolveSort", () => {
  it("ordena por fecha descendente cuando no hay orden explícito", () => {
    expect(resolveSort(undefined)).toEqual({ field: "createdAt", direction: "desc" });
  });

  it("mapea cada opción de orden de la especificación", () => {
    expect(resolveSort("price_asc")).toEqual({ field: "priceCents", direction: "asc" });
    expect(resolveSort("price_desc")).toEqual({ field: "priceCents", direction: "desc" });
    expect(resolveSort("rating_desc")).toEqual({ field: "ratingAvg", direction: "desc" });
    expect(resolveSort("rating_asc")).toEqual({ field: "ratingAvg", direction: "asc" });
    expect(resolveSort("brand_asc")).toEqual({ field: "brandName", direction: "asc" });
    expect(resolveSort("brand_desc")).toEqual({ field: "brandName", direction: "desc" });
  });
});

describe("paginación", () => {
  it("usa 12 productos por página (RF-TI-01)", () => {
    expect(PAGE_SIZE).toBe(12);
  });

  it("calcula el número de páginas, con mínimo 1", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(12)).toBe(1);
    expect(totalPages(13)).toBe(2);
  });

  it("ajusta la página solicitada al rango válido", () => {
    expect(clampPage(99, 3)).toBe(3);
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(2, 3)).toBe(2);
  });

  it("calcula el desplazamiento de cada página", () => {
    expect(pageOffset(1)).toBe(0);
    expect(pageOffset(2)).toBe(12);
  });
});

describe("parseCatalogParams", () => {
  it("acepta parámetros válidos", () => {
    const params = parseCatalogParams({
      category: "calzado",
      brand: ["nexo", "aurora"],
      minPrice: "10",
      maxPrice: "99.5",
      minRating: "4",
      sort: "price_asc",
      page: "2",
    });
    expect(params).toEqual({
      category: "calzado",
      brand: ["nexo", "aurora"],
      minPrice: 10,
      maxPrice: 99.5,
      minRating: 4,
      sort: "price_asc",
      page: 2,
    });
  });

  it("ignora los valores no válidos sin fallar", () => {
    const params = parseCatalogParams({
      category: "Calzado Deportivo",
      minPrice: "abc",
      minRating: "9",
      sort: "precio_inventado",
      page: "0",
    });
    expect(params.category).toBeUndefined();
    expect(params.minPrice).toBeUndefined();
    expect(params.minRating).toBeUndefined();
    expect(params.sort).toBeUndefined();
    expect(params.page).toBeUndefined();
  });

  it("trata parámetros vacíos como ausentes", () => {
    const params = parseCatalogParams({ category: "", minPrice: "", page: "" });
    expect(params).toEqual({ brand: [] });
  });

  it("acepta una marca en formato de texto simple", () => {
    expect(parseCatalogParams({ brand: "nexo" }).brand).toEqual(["nexo"]);
  });
});
