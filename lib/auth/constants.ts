// Sin dependencias de base de datos: lo importa proxy.ts, que solo comprueba la presencia de la cookie.

export const SESSION_COOKIE_NAME = "findy_session";

// La caducidad real la controla la base de datos (sesión de 14 días, renovada en uso).
// La cookie dura más para que sea la base de datos quien decida si la sesión sigue activa.
export const SESSION_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const SESSION_TTL_DAYS = 14;
export const SESSION_RENEW_THRESHOLD_DAYS = 7;

export const PASSWORD_RESET_TTL_MINUTES = 60;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
