const DEFAULT_APP_URL = "http://localhost:3000";

/** URL base de la aplicación, sin barra final. Se usa en los enlaces de los emails. */
export function getAppUrl(): string {
  const url = process.env.APP_URL?.trim() || DEFAULT_APP_URL;
  return url.replace(/\/+$/, "");
}
