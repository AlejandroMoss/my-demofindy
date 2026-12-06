import { describe, expect, it } from "vitest";
import {
  adjustedProductIds,
  applyCartOperation,
  changedPriceIds,
  sameCart,
} from "../../lib/domain/cart";
import { parseGuestCart } from "../../lib/cart/schemas";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const quotes = new Map([
  [A, { stock: 10, priceCents: 1000 }],
  [B, { stock: 3, priceCents: 2000 }],
]);

describe("applyCartOperation", () => {
  it("suma la cantidad al añadir y usa el precio actual", () => {
    expect(
      applyCartOperation([{ productId: A, quantity: 2, priceCents: 900 }], { type: "add", productId: A, quantity: 3 }, quotes),
    ).toEqual([{ productId: A, quantity: 5, priceCents: 1000 }]);
  });

  it("no supera el stock al añadir", () => {
    expect(applyCartOperation([], { type: "add", productId: B, quantity: 5 }, quotes)).toEqual([
      { productId: B, quantity: 3, priceCents: 2000 },
    ]);
  });

  it("fija la cantidad y elimina la línea con cantidad 0", () => {
    const lines = [{ productId: A, quantity: 2, priceCents: 1000 }];
    expect(applyCartOperation(lines, { type: "set", productId: A, quantity: 7 }, quotes)).toEqual([
      { productId: A, quantity: 7, priceCents: 1000 },
    ]);
    expect(applyCartOperation(lines, { type: "set", productId: A, quantity: 0 }, quotes)).toEqual([]);
  });

  it("quita un producto", () => {
    const lines = [
      { productId: A, quantity: 2, priceCents: 1000 },
      { productId: B, quantity: 1, priceCents: 2000 },
    ];
    expect(applyCartOperation(lines, { type: "remove", productId: A }, quotes)).toEqual([
      { productId: B, quantity: 1, priceCents: 2000 },
    ]);
  });

  it("descarta productos que ya no existen y deja la lectura sin cambios", () => {
    const lines = [
      { productId: "no-existe", quantity: 1, priceCents: 100 },
      { productId: A, quantity: 1, priceCents: 1000 },
    ];
    expect(applyCartOperation(lines, { type: "view" }, quotes)).toEqual([{ productId: A, quantity: 1, priceCents: 1000 }]);
  });
});

describe("adjustedProductIds", () => {
  it("marca el producto cuando se pide más de lo disponible", () => {
    expect(adjustedProductIds([], { type: "add", productId: B, quantity: 5 }, [{ productId: B, quantity: 3, priceCents: 2000 }])).toEqual([B]);
  });

  it("no marca la bajada voluntaria de cantidad", () => {
    const before = [{ productId: A, quantity: 4, priceCents: 1000 }];
    expect(adjustedProductIds(before, { type: "set", productId: A, quantity: 2 }, [{ productId: A, quantity: 2, priceCents: 1000 }])).toEqual([]);
  });

  it("marca el producto cuyo stock bajó mientras el carrito estaba guardado", () => {
    const before = [{ productId: B, quantity: 3, priceCents: 2000 }];
    expect(adjustedProductIds(before, { type: "sync" }, [{ productId: B, quantity: 1, priceCents: 2000 }])).toEqual([B]);
  });

  it("marca el producto que ya no está disponible", () => {
    const before = [{ productId: A, quantity: 1, priceCents: 1000 }];
    expect(adjustedProductIds(before, { type: "sync" }, [])).toEqual([A]);
  });
});

describe("changedPriceIds", () => {
  it("devuelve los productos cuyo precio cambió", () => {
    const before = [
      { productId: A, quantity: 1, priceCents: 900 },
      { productId: B, quantity: 1, priceCents: 2000 },
    ];
    const after = [
      { productId: A, quantity: 1, priceCents: 1000 },
      { productId: B, quantity: 1, priceCents: 2000 },
    ];
    expect(changedPriceIds(before, after)).toEqual([A]);
  });

  it("no avisa de productos nuevos en el carrito", () => {
    expect(changedPriceIds([], [{ productId: A, quantity: 1, priceCents: 1000 }])).toEqual([]);
  });
});

describe("sameCart", () => {
  it("ignora el orden de las líneas", () => {
    const x = { productId: A, quantity: 1, priceCents: 1000 };
    const y = { productId: B, quantity: 2, priceCents: 2000 };
    expect(sameCart([x, y], [y, x])).toBe(true);
  });

  it("detecta cambios de cantidad o de precio", () => {
    const line = { productId: A, quantity: 1, priceCents: 1000 };
    expect(sameCart([line], [{ ...line, quantity: 2 }])).toBe(false);
    expect(sameCart([line], [{ ...line, priceCents: 900 }])).toBe(false);
  });
});

describe("parseGuestCart", () => {
  it("acepta líneas válidas y asume precio 0 si falta el precio guardado", () => {
    expect(parseGuestCart(JSON.stringify([{ productId: A, quantity: 2, priceCents: 1000 }]))).toEqual([
      { productId: A, quantity: 2, priceCents: 1000 },
    ]);
    expect(parseGuestCart(JSON.stringify([{ productId: A, quantity: 2 }]))).toEqual([
      { productId: A, quantity: 2, priceCents: 0 },
    ]);
  });

  it("trata como vacío un JSON roto o líneas no válidas", () => {
    expect(parseGuestCart("{roto")).toEqual([]);
    expect(parseGuestCart(JSON.stringify([{ productId: "x", quantity: 2 }]))).toEqual([]);
    expect(parseGuestCart(JSON.stringify([{ productId: A, quantity: 0 }]))).toEqual([]);
  });
});
