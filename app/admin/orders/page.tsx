import Link from "next/link";
import { OrderStatusBadge, ORDER_STATUS_LABELS } from "@/components/orders/order-status-badge";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/domain/orders";
import { formatDate, formatEuroCents } from "@/lib/format";
import { listOrdersForAdmin } from "@/lib/orders/service";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = (ORDER_STATUSES as readonly string[]).includes(status ?? "") ? (status as OrderStatus) : undefined;
  const orders = await listOrdersForAdmin(filter);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Pedidos</h1>

      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        <Link href="/admin/orders" className={cn("rounded-full border px-3 py-1 text-sm", !filter && "bg-muted font-medium")}>
          Todos
        </Link>
        {ORDER_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/admin/orders?status=${value}`}
            className={cn("rounded-full border px-3 py-1 text-sm", filter === value && "bg-muted font-medium")}
          >
            {ORDER_STATUS_LABELS[value]}
          </Link>
        ))}
      </nav>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Pedido</th>
              <th scope="col" className="p-3 font-medium">Cliente</th>
              <th scope="col" className="p-3 font-medium">Fecha</th>
              <th scope="col" className="p-3 font-medium">Total</th>
              <th scope="col" className="p-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((order) => (
              <tr key={order.orderNumber} className="hover:bg-muted/40">
                <td className="p-3">
                  <Link href={`/admin/orders/${order.orderNumber}`} className="font-mono underline underline-offset-4">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="p-3">
                  {order.user.name} <span className="text-muted-foreground">({order.user.email})</span>
                </td>
                <td className="p-3">{formatDate(order.createdAt)}</td>
                <td className="p-3">{formatEuroCents(order.totalCents)}</td>
                <td className="p-3">
                  <OrderStatusBadge status={order.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No hay pedidos con este estado.</p> : null}
      </div>
    </section>
  );
}
