import { describe, expect, it } from "vitest";
import { buildPageHref } from "../../lib/catalog/page-href";
import { toCatalogProduct, toCatalogProductDetail, type ProductRow } from "../../lib/catalog/types";
import { formatEuroCents, formatRating } from "../../lib/format";
import { LOW_STOCK_THRESHOLD, stockStatus } from "../../lib/domain/stock";

const baseRow: ProductRow = {
  id: "p1",
  slug: "botas-monte-alta",
  name: "Botas Monte Alta",
  description: "Botas para montaña.",
  priceCents: 12950,
  stock: 4,
  isFeatured: true,
  ratingAvg: { toString: () => "4.50" },
  ratingCount: 2,
  brand: { name: "Monte Verde", slug: "monte-verde" },
  category: { name: "Calzado", slug: "calzado" },
  images: [{ url: "https://cdn.example/a.webp" }, { url: "https://cdn.example/b.webp" }],
};

describe("stockStatus", () => {
  it("marca como agotado el stock de 0", () => {
    expect(stockStatus(0)).toBe("OUT_OF_STOCK");
  });

  it(`marca como últimas unidades hasta ${LOW_STOCK_THRESHOLD} unidades`, () => {
    expect(stockStatus(1)).toBe("LOW_STOCK");
    expect(stockStatus(LOW_STOCK_THRESHOLD)).toBe("LOW_STOCK");
  });

  it("marca como en stock a partir de 4 unidades", () => {
    expect(stockStatus(LOW_STOCK_THRESHOLD + 1)).toBe("IN_STOCK");
  });
});

describe("formato", () => {
  it("formatea céntimos como euros en español", () => {
    const formatted = formatEuroCents(1250);
    expect(formatted).toContain("12,50");
    expect(formatted).toContain("€");
  });

  it("formatea la valoración con un decimal", () => {
    expect(formatRating(4.5)).toBe("4,5");
    expect(formatRating(4)).toBe("4,0");
  });
});

describe("mapeo de filas del catálogo", () => {
  it("convierte la calificación Decimal a número y toma la primera imagen", () => {
    const product = toCatalogProduct(baseRow);
    expect(product.ratingAvg).toBe(4.5);
    expect(product.imageUrl).toBe("https://cdn.example/a.webp");
    expect(product.brand).toEqual({ name: "Monte Verde", slug: "monte-verde" });
  });

  it("deja la calificación en null cuando no hay valoraciones y la imagen en null sin fotos", () => {
    const product = toCatalogProduct({ ...baseRow, ratingAvg: null, ratingCount: 0, images: [] });
    expect(product.ratingAvg).toBeNull();
    expect(product.imageUrl).toBeNull();
  });

  it("incluye la descripción y todas las imágenes en la ficha", () => {
    const detail = toCatalogProductDetail(baseRow);
    expect(detail.description).toBe("Botas para montaña.");
    expect(detail.imageUrls).toHaveLength(2);
  });
});

describe("buildPageHref", () => {
  it("conserva filtros y orden y cambia la página", () => {
    const href = buildPageHref("/shop", { category: "calzado", brand: ["nexo", "aurora"], sort: "price_asc" }, 2);
    expect(href).toBe("/shop?category=calzado&brand=nexo&brand=aurora&sort=price_asc&page=2");
  });

  it("omite la página 1 y los valores vacíos", () => {
    expect(buildPageHref("/shop", { category: "", page: "3", sort: "rating_desc" }, 1)).toBe(
      "/shop?sort=rating_desc",
    );
  });

  it("devuelve la ruta base cuando no hay parámetros", () => {
    expect(buildPageHref("/shop", {}, 1)).toBe("/shop");
  });
});
