import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusBadge, ORDER_STATUS_LABELS } from "@/components/orders/order-status-badge";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { adminTransitionAction } from "@/lib/orders/actions";
import { allowedNextStatuses, type OrderStatus } from "@/lib/domain/orders";
import { formatDate, formatEuroCents } from "@/lib/format";
import { getOrderForAdmin } from "@/lib/orders/service";

export const instant = false;

const ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  PAID: "Marcar como pagado",
  SHIPPED: "Marcar como enviado",
  DELIVERED: "Marcar como entregado",
  CANCELLED: "Cancelar pedido",
};

interface PageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ error?: string }>;
}

export default async function AdminOrderPage({ params, searchParams }: PageProps) {
  const { orderNumber } = await params;
  const query = await searchParams;
  const order = await getOrderForAdmin(orderNumber);
  if (!order) notFound();

  const status = order.status as OrderStatus;
  const next = allowedNextStatuses(status);

  return (
    <section className="max-w-3xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/admin/orders" className="text-sm text-muted-foreground hover:underline">
            ← Pedidos
          </Link>
          <h1 className="font-mono text-2xl font-semibold">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">
            {formatDate(order.createdAt)} · {order.user.name} ({order.user.email})
          </p>
        </div>
        <OrderStatusBadge status={status} />
      </header>

      {query.error ? <FormMessage tone="error">{query.error}</FormMessage> : null}

      {next.length > 0 ? (
        <section className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">Cambiar estado</h2>
          <div className="flex flex-wrap gap-2">
            {next.map((to) => (
              <form key={to} action={adminTransitionAction}>
                <input type="hidden" name="orderNumber" value={order.orderNumber} />
                <input type="hidden" name="to" value={to} />
                <Button type="submit" variant={to === "CANCELLED" ? "outline" : "default"} className={to === "CANCELLED" ? "text-destructive" : undefined}>
                  {ACTION_LABELS[to] ?? ORDER_STATUS_LABELS[to]}
                </Button>
              </form>
            ))}
          </div>
          {order.paymentMethod === "CASH_ON_DELIVERY" && status === "PENDING" ? (
            <p className="text-xs text-muted-foreground">Contra reembolso: marca el pedido como pagado al cobrarlo.</p>
          ) : null}
        </section>
      ) : null}

      <div className="divide-y rounded-lg border">
        {order.items.map((item) => (
          <div key={item.productName} className="flex justify-between gap-4 p-4 text-sm">
            <span>
              {item.quantity} × {item.productName}
            </span>
            <span>{formatEuroCents(item.unitPriceCents * item.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between p-4 font-semibold">
          <span>Total</span>
          <span>{formatEuroCents(order.totalCents)}</span>
        </div>
      </div>

      <div className="grid gap-6 text-sm md:grid-cols-2">
        <div className="space-y-1">
          <h2 className="font-semibold">Envío a</h2>
          <p>{order.shippingName}</p>
          <p>{order.shippingStreet}</p>
          <p>
            {order.shippingPostalCode} {order.shippingCity}, {order.shippingCountry}
          </p>
          <p>{order.shippingPhone}</p>
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold">Historial</h2>
          <ol className="space-y-1">
            {order.events.map((event, index) => (
              <li key={index} className="text-muted-foreground">
                {formatDate(event.createdAt)}: {event.fromStatus ? `${ORDER_STATUS_LABELS[event.fromStatus as OrderStatus]} → ` : ""}
                {ORDER_STATUS_LABELS[event.toStatus as OrderStatus]}
                {event.actorUserId ? "" : " (sistema)"}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
