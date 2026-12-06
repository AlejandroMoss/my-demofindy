/**
 * Devuelve la ruta de retorno solo si es una ruta interna segura.
 * Rechaza URLs absolutas, rutas de red (//host) y caracteres de control, para evitar open redirects.
 */
export function safeNextPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}
