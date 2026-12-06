import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { RatingControl } from "@/components/orders/rating-control";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { cancelOrderAction } from "@/lib/orders/actions";
import { verifySession } from "@/lib/auth/dal";
import { prisma } from "@/lib/db/client";
import { canCustomerCancel, type OrderStatus } from "@/lib/domain/orders";
import { formatDate, formatEuroCents } from "@/lib/format";
import { getOrderForUser } from "@/lib/orders/service";

export const instant = false;

interface PageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ error?: string; cancelled?: string; rated?: string }>;
}

export default async function OrderDetailPage({ params, searchParams }: PageProps) {
  const { orderNumber } = await params;
  const query = await searchParams;
  const user = await verifySession(`/account/orders/${orderNumber}`);

  const order = await getOrderForUser(user.id, orderNumber);
  if (!order) notFound();

  const status = order.status as OrderStatus;
  const productIds = order.items.map((item) => item.productId);
  const ratings =
    status === "DELIVERED"
      ? await prisma.rating.findMany({ where: { userId: user.id, productId: { in: productIds } }, select: { productId: true, stars: true } })
      : [];
  const myRating = new Map(ratings.map((rating) => [rating.productId, rating.stars]));

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/account/orders" className="text-sm text-muted-foreground hover:underline">
            ← Mis pedidos
          </Link>
          <h1 className="font-mono text-2xl font-semibold">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">Realizado el {formatDate(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={status} />
      </header>

      {query.error ? <FormMessage tone="error">{query.error}</FormMessage> : null}
      {query.cancelled ? <FormMessage tone="success">Tu pedido se ha cancelado y el stock se ha devuelto.</FormMessage> : null}
      {query.rated ? <FormMessage tone="success">Gracias por tu calificación.</FormMessage> : null}

      <div className="divide-y rounded-lg border">
        {order.items.map((item) => (
          <div key={item.productId} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-1">
              <p className="font-medium">{item.productName}</p>
              <p className="text-sm text-muted-foreground">
                {item.quantity} × {formatEuroCents(item.unitPriceCents)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="font-semibold">{formatEuroCents(item.unitPriceCents * item.quantity)}</span>
              {status === "DELIVERED" ? (
                <RatingControl orderNumber={order.orderNumber} productId={item.productId} current={myRating.get(item.productId) ?? null} />
              ) : null}
            </div>
          </div>
        ))}
        <div className="flex justify-between p-4 font-semibold">
          <span>Total (IVA incluido)</span>
          <span>{formatEuroCents(order.totalCents)}</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-1 text-sm">
          <h2 className="font-semibold">Envío a</h2>
          <p>{order.shippingName}</p>
          <p>{order.shippingStreet}</p>
          <p>
            {order.shippingPostalCode} {order.shippingCity}
          </p>
          <p>{order.shippingCountry}</p>
          <p>{order.shippingPhone}</p>
        </div>
        <div className="space-y-1 text-sm">
          <h2 className="font-semibold">Pago</h2>
          <p>{order.paymentMethod === "CARD" ? "Tarjeta (pago simulado)" : "Contra reembolso"}</p>
        </div>
      </div>

      {canCustomerCancel(status) ? (
        <details className="rounded-lg border p-4">
          <summary className="cursor-pointer font-medium text-destructive">Cancelar pedido</summary>
          <form action={cancelOrderAction} className="mt-4 space-y-3 text-sm">
            <input type="hidden" name="orderNumber" value={order.orderNumber} />
            <p>Se cancelará el pedido y el stock volverá a estar disponible. Los reembolsos se gestionan fuera de la tienda.</p>
            <Button type="submit" className="bg-destructive text-white hover:bg-destructive/90">
              Confirmar cancelación
            </Button>
          </form>
        </details>
      ) : null}
    </section>
  );
}
