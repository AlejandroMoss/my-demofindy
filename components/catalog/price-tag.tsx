import { formatEuroCents } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PriceTagProps {
  priceCents: number;
  large?: boolean;
  className?: string;
}

export function PriceTag({ priceCents, large = false, className }: PriceTagProps) {
  return (
    <span className={cn("font-semibold", large ? "text-3xl font-bold" : "text-lg", className)}>
      {formatEuroCents(priceCents)}
    </span>
  );
}
