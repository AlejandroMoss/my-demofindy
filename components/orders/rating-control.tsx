import { Star } from "lucide-react";
import { rateProductAction } from "@/lib/ratings/actions";
import { cn } from "@/lib/utils";

interface RatingControlProps {
  orderNumber: string;
  productId: string;
  current: number | null;
}

const STARS = [1, 2, 3, 4, 5];

export function RatingControl({ orderNumber, productId, current }: RatingControlProps) {
  return (
    <form action={rateProductAction} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="productId" value={productId} />
      <span>{current ? `Tu calificación: ${current} de 5` : "Califica este producto:"}</span>
      <div role="group" aria-label="Calificación de 1 a 5 estrellas" className="flex">
        {STARS.map((value) => (
          <button
            key={value}
            type="submit"
            name="stars"
            value={value}
            aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
            className="flex size-11 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 outline-none"
          >
            <Star className={cn("size-5", current !== null && value <= current ? "fill-current text-foreground" : "text-muted-foreground")} aria-hidden="true" />
          </button>
        ))}
      </div>
    </form>
  );
}
