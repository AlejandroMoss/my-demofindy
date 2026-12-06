import { describe, expect, it } from "vitest";
import { clampToStock, mergeCartLines } from "../../lib/domain/cart";

const quotes = new Map([
  ["a", { stock: 10, priceCents: 1000 }],
  ["b", { stock: 3, priceCents: 2000 }],
  ["c", { stock: 0, priceCents: 3000 }],
]);

describe("mergeCartLines", () => {
  it("suma las cantidades del carrito de servidor y del visitante (RN-05)", () => {
    const merged = mergeCartLines(
      [{ productId: "a", quantity: 2, priceCents: 1000 }],
      [{ productId: "a", quantity: 3, priceCents: 1000 }],
      quotes,
    );
    expect(merged).toEqual([{ productId: "a", quantity: 5, priceCents: 1000 }]);
  });

  it("limita la cantidad fusionada al stock y usa el precio actual (RN-02)", () => {
    const merged = mergeCartLines(
      [{ productId: "b", quantity: 2, priceCents: 1500 }],
      [{ productId: "b", quantity: 2, priceCents: 1500 }],
      quotes,
    );
    expect(merged).toEqual([{ productId: "b", quantity: 3, priceCents: 2000 }]);
  });

  it("descarta productos sin stock o inexistentes (RN-06)", () => {
    const merged = mergeCartLines(
      [
        { productId: "c", quantity: 1, priceCents: 3000 },
        { productId: "missing", quantity: 1, priceCents: 100 },
      ],
      [],
      quotes,
    );
    expect(merged).toEqual([]);
  });

  it("ignora líneas con cantidad no válida", () => {
    expect(mergeCartLines([{ productId: "a", quantity: 0, priceCents: 1000 }], [], quotes)).toEqual([]);
  });
});

describe("clampToStock", () => {
  it("mantiene la cantidad dentro de 1 y el stock", () => {
    expect(clampToStock(5, 3)).toBe(3);
    expect(clampToStock(0, 3)).toBe(1);
    expect(clampToStock(2, 3)).toBe(2);
  });

  it("devuelve 0 cuando no hay stock", () => {
    expect(clampToStock(2, 0)).toBe(0);
  });

  it("usa 1 si la cantidad no es un número finito", () => {
    expect(clampToStock(Number.NaN, 3)).toBe(1);
  });
});
