export const LOW_STOCK_THRESHOLD = 3;

export type StockStatus = "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK";

/** Clasifica el stock para mostrar la etiqueta del producto (RF-TI-09, DR sección 4.3). */
export function stockStatus(stock: number): StockStatus {
  if (stock <= 0) return "OUT_OF_STOCK";
  if (stock <= LOW_STOCK_THRESHOLD) return "LOW_STOCK";
  return "IN_STOCK";
}
