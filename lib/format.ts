const euroFormatter = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const ratingFormatter = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Formatea céntimos enteros como euros, por ejemplo 1250 -> "12,50 €". */
export function formatEuroCents(cents: number): string {
  return euroFormatter.format(cents / 100);
}

/** Formatea una media de calificación con un decimal, por ejemplo 4.5 -> "4,5". */
export function formatRating(value: number): string {
  return ratingFormatter.format(value);
}

const dateFormatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" });

/** Fecha corta en español, por ejemplo "6 dic 2026". */
export function formatDate(value: Date): string {
  return dateFormatter.format(value);
}
