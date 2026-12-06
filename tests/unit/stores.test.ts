import { describe, expect, it } from "vitest";
import { directionsUrl, distanceKm, sortByDistance, whatsappUrl } from "../../lib/domain/stores";
import { parseCatalogParams } from "../../lib/validations/catalog";
import { parseCoordinate, storeSchema } from "../../lib/validations/stores";

const MADRID = { latitude: 40.4168, longitude: -3.7038 };
const BARCELONA = { latitude: 41.3874, longitude: 2.1686 };

describe("distancia a tiendas", () => {
  it("calcula la distancia entre Madrid y Barcelona en torno a 505 km", () => {
    expect(distanceKm(MADRID, BARCELONA)).toBeGreaterThan(500);
    expect(distanceKm(MADRID, BARCELONA)).toBeLessThan(510);
  });

  it("devuelve 0 para el mismo punto", () => {
    expect(distanceKm(MADRID, MADRID)).toBe(0);
  });

  it("ordena de la tienda más cercana a la más lejana", () => {
    const sorted = sortByDistance([{ name: "Barcelona", ...BARCELONA }, { name: "Madrid", ...MADRID }], MADRID);
    expect(sorted.map((store) => store.name)).toEqual(["Madrid", "Barcelona"]);
  });
});

describe("enlaces de tienda", () => {
  it("prellena el mensaje de WhatsApp con el texto codificado", () => {
    expect(whatsappUrl("34600123123", "Hola, ¿tenéis botas?")).toBe(
      "https://wa.me/34600123123?text=Hola%2C%20%C2%BFten%C3%A9is%20botas%3F",
    );
  });

  it("genera el enlace de ruta con las coordenadas de la tienda", () => {
    expect(directionsUrl(MADRID)).toBe("https://www.google.com/maps/dir/?api=1&destination=40.4168,-3.7038");
  });
});

describe("validación de tiendas", () => {
  it("convierte coordenadas con coma y rechaza valores fuera de rango", () => {
    expect(parseCoordinate("40,4168", 90)).toBe(40.4168);
    expect(parseCoordinate("91", 90)).toBeNull();
    expect(parseCoordinate("abc", 180)).toBeNull();
  });

  const valid = {
    name: "Tienda Centro",
    address: "Calle Mayor 1",
    city: "Madrid",
    postalCode: "28013",
    phone: "+34 600 123 123",
    latitude: "40.4168",
    longitude: "-3.7038",
    isActive: true,
  };

  it("normaliza el teléfono a solo dígitos", () => {
    expect(storeSchema.parse(valid).phone).toBe("34600123123");
  });

  it("rechaza un código postal o un teléfono no válidos", () => {
    expect(storeSchema.safeParse({ ...valid, postalCode: "2801" }).success).toBe(false);
    expect(storeSchema.safeParse({ ...valid, phone: "12" }).success).toBe(false);
  });
});

describe("parámetro de búsqueda q", () => {
  it("recorta el texto, ignora el vacío y limita la longitud", () => {
    expect(parseCatalogParams({ q: "  botas  " }).q).toBe("botas");
    expect(parseCatalogParams({ q: "   " }).q).toBeUndefined();
    expect(parseCatalogParams({ q: "a".repeat(150) }).q).toHaveLength(100);
  });
});
