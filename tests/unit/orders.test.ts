import { describe, expect, it } from "vitest";
import {
  canCustomerCancel,
  canTransition,
  formatOrderNumber,
  InvalidOrderTransitionError,
  ORDER_STATUSES,
  transitionOrder,
  type OrderStatus,
} from "../../lib/domain/orders";

describe("transiciones de pedido", () => {
  it.each<[OrderStatus, OrderStatus]>([
    ["PENDING", "PAID"],
    ["PENDING", "CANCELLED"],
    ["PAID", "SHIPPED"],
    ["PAID", "CANCELLED"],
    ["SHIPPED", "DELIVERED"],
  ])("permite %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
    expect(transitionOrder(from, to)).toBe(to);
  });

  it.each<[OrderStatus, OrderStatus]>([
    ["PENDING", "SHIPPED"],
    ["PENDING", "DELIVERED"],
    ["PAID", "DELIVERED"],
    ["PAID", "PENDING"],
    ["SHIPPED", "CANCELLED"],
    ["SHIPPED", "PAID"],
  ])("rechaza %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
    expect(() => transitionOrder(from, to)).toThrow(InvalidOrderTransitionError);
  });

  it("trata DELIVERED y CANCELLED como estados finales", () => {
    for (const to of ORDER_STATUSES) {
      expect(canTransition("DELIVERED", to)).toBe(false);
      expect(canTransition("CANCELLED", to)).toBe(false);
    }
  });

  it("no permite transiciones a sí mismo", () => {
    for (const status of ORDER_STATUSES) {
      expect(canTransition(status, status)).toBe(false);
    }
  });
});

describe("cancelación por el cliente", () => {
  it("solo permite cancelar en PENDING y PAID (RF-PE-03)", () => {
    expect(canCustomerCancel("PENDING")).toBe(true);
    expect(canCustomerCancel("PAID")).toBe(true);
    expect(canCustomerCancel("SHIPPED")).toBe(false);
    expect(canCustomerCancel("DELIVERED")).toBe(false);
    expect(canCustomerCancel("CANCELLED")).toBe(false);
  });
});

describe("formatOrderNumber", () => {
  it("formatea la secuencia con seis dígitos", () => {
    expect(formatOrderNumber(1)).toBe("FND-000001");
    expect(formatOrderNumber(123)).toBe("FND-000123");
    expect(formatOrderNumber(123456)).toBe("FND-123456");
  });

  it("rechaza secuencias no válidas", () => {
    expect(() => formatOrderNumber(0)).toThrow(RangeError);
    expect(() => formatOrderNumber(1.5)).toThrow(RangeError);
  });
});
