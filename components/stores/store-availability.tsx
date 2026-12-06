"use client";

import { useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { directionsUrl, sortByDistance, whatsappUrl, type GeoPoint } from "@/lib/domain/stores";
import { formatDate } from "@/lib/format";
import type { ProductStoreAvailability } from "@/lib/stores/queries";

const KM_FORMAT = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });
const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

interface StoreAvailabilityProps {
  productName: string;
  stores: ProductStoreAvailability[];
}

/**
 * Tiendas con el producto. La ubicación se usa solo en el navegador: no se envía ni se guarda.
 * Sin ubicación, se puede filtrar por ciudad; las tiendas se muestran por nombre.
 */
export function StoreAvailability({ productName, stores }: StoreAvailabilityProps) {
  const [origin, setOrigin] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [city, setCity] = useState("");

  const cities = useMemo(() => [...new Set(stores.map((store) => store.city))].sort(), [stores]);

  const rows = useMemo<(ProductStoreAvailability & { distanceKm?: number })[]>(() => {
    const filtered = city ? stores.filter((store) => store.city === city) : stores;
    return origin ? sortByDistance(filtered, origin) : filtered;
  }, [stores, city, origin]);

  function locate() {
    if (!("geolocation" in navigator)) {
      setLocationError("Tu navegador no permite usar tu ubicación. Elige tu ciudad.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError("No hemos podido obtener tu ubicación. Elige tu ciudad para ver las tiendas.");
        setLocating(false);
      },
      { timeout: 10_000, maximumAge: 5 * 60 * 1000 },
    );
  }

  return (
    <section aria-labelledby="stores-heading" className="space-y-4 border-t pt-6">
      <h2 id="stores-heading" className="text-lg font-semibold">
        Disponibilidad en tiendas
      </h2>

      {stores.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay tiendas físicas.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={locate} disabled={locating}>
              {locating ? "Buscando tu ubicación..." : "Usar mi ubicación"}
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <span>Ciudad</span>
              <select value={city} onChange={(event) => setCity(event.target.value)} className={SELECT_CLASS}>
                <option value="">Todas</option>
                {cities.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {locationError ? (
            <p role="status" className="text-sm text-destructive">
              {locationError}
            </p>
          ) : null}

          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay tiendas en esta ciudad.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {rows.map((store) => (
                <li key={store.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="font-medium">{store.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {store.address}, {store.postalCode} {store.city}
                      </p>
                    </div>
                    {store.distanceKm !== undefined ? (
                      <p className="text-sm font-medium">a {KM_FORMAT.format(store.distanceKm)} km</p>
                    ) : null}
                  </div>

                  <p className={store.quantity > 0 ? "text-sm font-medium text-success" : "text-sm font-medium text-destructive"}>
                    {store.quantity > 0
                      ? `Disponible: ${store.quantity} ${store.quantity === 1 ? "unidad" : "unidades"}`
                      : "Agotado en esta tienda"}
                  </p>
                  {store.updatedAt ? (
                    <p className="text-xs text-muted-foreground">
                      Stock actualizado el {formatDate(new Date(store.updatedAt))}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={whatsappUrl(store.phone, `Hola, ¿tenéis ${productName} disponible en ${store.name}?`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ size: "sm" })}
                    >
                      Escribir por WhatsApp
                    </a>
                    <a
                      href={directionsUrl(store)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      Cómo llegar
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
