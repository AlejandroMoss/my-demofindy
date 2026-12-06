import { Star } from "lucide-react";
import { formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  value: number | null;
  count: number;
  className?: string;
}

const STARS = [1, 2, 3, 4, 5];

export function RatingStars({ value, count, className }: RatingStarsProps) {
  if (value === null) {
    return <p className={cn("text-xs text-muted-foreground", className)}>Sin valoraciones</p>;
  }

  const filled = Math.round(value);
  return (
    <div
      role="img"
      aria-label={`Calificación media ${formatRating(value)} de 5 (${count} valoraciones)`}
      className={cn("flex items-center gap-1.5 text-sm", className)}
    >
      <div className="flex" aria-hidden="true">
        {STARS.map((star) => (
          <Star
            key={star}
            className={cn(
              "size-3.5",
              star <= filled ? "fill-current text-foreground" : "text-muted-foreground/40",
            )}
          />
        ))}
      </div>
      <span aria-hidden="true" className="text-muted-foreground">
        {formatRating(value)} ({count})
      </span>
    </div>
  );
}
