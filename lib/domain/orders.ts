export const ORDER_STATUSES = [
  "PENDING",
  "PAID",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Transiciones permitidas (especificación funcional, sección 7; D16 y D25).
const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

// Estados desde los que el cliente puede cancelar (RF-PE-03, D15).
const CUSTOMER_CANCELLABLE_STATUSES: readonly OrderStatus[] = ["PENDING", "PAID"];

export class InvalidOrderTransitionError extends Error {
  constructor(
    readonly from: OrderStatus,
    readonly to: OrderStatus,
  ) {
    super(`Transición de pedido no permitida: ${from} → ${to}`);
    this.name = "InvalidOrderTransitionError";
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Valida una transición de estado y devuelve el nuevo estado.
 * Lanza InvalidOrderTransitionError si la transición no está permitida.
 */
export function transitionOrder(from: OrderStatus, to: OrderStatus): OrderStatus {
  if (!canTransition(from, to)) {
    throw new InvalidOrderTransitionError(from, to);
  }
  return to;
}

/** Estados a los que puede pasar un pedido desde `from`. */
export function allowedNextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

export function canCustomerCancel(status: OrderStatus): boolean {
  return CUSTOMER_CANCELLABLE_STATUSES.includes(status);
}

/** Formatea el número de pedido legible, por ejemplo FND-000123 (TS sección 10). */
export function formatOrderNumber(sequence: number): string {
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError(`Secuencia de pedido no válida: ${sequence}`);
  }
  return `FND-${String(sequence).padStart(6, "0")}`;
}
