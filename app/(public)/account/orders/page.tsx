import Link from "next/link";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { verifySession } from "@/lib/auth/dal";
import { formatDate, formatEuroCents } from "@/lib/format";
import { listOrdersForUser } from "@/lib/orders/service";
import { buttonVariants } from "@/components/ui/button";

export const instant = false;

export default async function OrdersPage() {
  const user = await verifySession("/account/orders");
  const orders = await listOrdersForUser(user.id);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Mis pedidos</h1>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">Todavía no tienes pedidos.</p>
          <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
            Ir a la tienda
          </Link>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {orders.map((order) => (
            <li key={order.orderNumber}>
              <Link href={`/account/orders/${order.orderNumber}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/50">
                <div className="space-y-1">
                  <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold">{formatEuroCents(order.totalCents)}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
