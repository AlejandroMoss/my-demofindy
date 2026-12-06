export interface PricedLine {
  unitPriceCents: number;
  quantity: number;
}

/**
 * Calcula el total de un pedido en céntimos. El precio ya incluye IVA y el envío
 * es gratuito, así que no hay impuestos ni cargos adicionales (RN-01).
 */
export function calculateTotalCents(lines: readonly PricedLine[]): number {
  let total = 0;
  for (const line of lines) {
    if (!Number.isSafeInteger(line.unitPriceCents) || line.unitPriceCents < 0) {
      throw new RangeError(`Precio unitario no válido: ${line.unitPriceCents}`);
    }
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) {
      throw new RangeError(`Cantidad no válida: ${line.quantity}`);
    }
    total += line.unitPriceCents * line.quantity;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("El total excede el rango seguro de enteros");
  }
  return total;
}

/** Convierte euros (por ejemplo 12.5) a céntimos enteros (1250). */
export function eurosToCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`Importe no válido: ${amount}`);
  }
  return Math.round(amount * 100);
}
