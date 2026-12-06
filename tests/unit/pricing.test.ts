import { describe, expect, it } from "vitest";
import { calculateTotalCents, eurosToCents } from "../../lib/domain/pricing";

describe("calculateTotalCents", () => {
  it("suma precio por cantidad de cada línea", () => {
    expect(
      calculateTotalCents([
        { unitPriceCents: 8990, quantity: 2 },
        { unitPriceCents: 1290, quantity: 1 },
      ]),
    ).toBe(19270);
  });

  it("devuelve 0 para un pedido sin líneas", () => {
    expect(calculateTotalCents([])).toBe(0);
  });

  it("rechaza cantidades menores que 1", () => {
    expect(() => calculateTotalCents([{ unitPriceCents: 100, quantity: 0 }])).toThrow(RangeError);
  });

  it("rechaza precios negativos o no enteros", () => {
    expect(() => calculateTotalCents([{ unitPriceCents: -1, quantity: 1 }])).toThrow(RangeError);
    expect(() => calculateTotalCents([{ unitPriceCents: 9.5, quantity: 1 }])).toThrow(RangeError);
  });
});

describe("eurosToCents", () => {
  it("convierte euros a céntimos enteros", () => {
    expect(eurosToCents(12.5)).toBe(1250);
    expect(eurosToCents(19.99)).toBe(1999);
    expect(eurosToCents(0)).toBe(0);
  });

  it("rechaza importes negativos o no finitos", () => {
    expect(() => eurosToCents(-1)).toThrow(RangeError);
    expect(() => eurosToCents(Number.NaN)).toThrow(RangeError);
  });
});
