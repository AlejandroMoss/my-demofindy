import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { stockStatus, type StockStatus } from "@/lib/domain/stock";

const LABELS: Record<StockStatus, string> = {
  OUT_OF_STOCK: "Agotado",
  LOW_STOCK: "Últimas unidades",
  IN_STOCK: "En stock",
};

const STYLES: Record<StockStatus, string> = {
  OUT_OF_STOCK: "bg-destructive text-white",
  LOW_STOCK: "bg-warning text-warning-foreground",
  IN_STOCK: "bg-success text-success-foreground",
};

interface StockBadgeProps {
  stock: number;
  className?: string;
}

export function StockBadge({ stock, className }: StockBadgeProps) {
  const status = stockStatus(stock);
  return (
    <Badge className={cn("border-transparent", STYLES[status], className)}>{LABELS[status]}</Badge>
  );
}
