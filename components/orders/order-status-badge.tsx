import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/domain/orders";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const STYLES: Record<OrderStatus, string> = {
  PENDING: "bg-warning text-warning-foreground",
  PAID: "bg-brand text-brand-foreground",
  SHIPPED: "bg-brand/20 text-foreground",
  DELIVERED: "bg-success text-success-foreground",
  CANCELLED: "bg-destructive text-white",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return <Badge className={cn("border-transparent", STYLES[status], className)}>{ORDER_STATUS_LABELS[status]}</Badge>;
}
