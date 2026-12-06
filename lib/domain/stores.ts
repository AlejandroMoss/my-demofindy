// Lógica de tiendas sin dependencias de Next ni de Prisma. Se usa en servidor y en el navegador.

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;

/** Distancia en km entre dos puntos (fórmula de Haversine). */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(from.latitude)) * Math.cos(toRad(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Ordena las tiendas de la más cercana a la más lejana desde el origen indicado. */
export function sortByDistance<T extends GeoPoint>(items: T[], origin: GeoPoint): (T & { distanceKm: number })[] {
  return items
    .map((item) => ({ ...item, distanceKm: distanceKm(origin, item) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Enlace de WhatsApp con mensaje prellenado. El teléfono debe llegar solo con dígitos, sin "+". */
export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/** Enlace para abrir la ruta hasta la tienda en Google Maps. */
export function directionsUrl(point: GeoPoint): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}`;
}
