import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { verifySession } from "@/lib/auth/dal";
import { getOrderForUser } from "@/lib/orders/service";
import { formatEuroCents } from "@/lib/format";

export const instant = false;

export default async function ConfirmationPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await verifySession(`/checkout/confirmation/${orderNumber}`);
  const order = await getOrderForUser(user.id, orderNumber);
  if (!order) notFound();

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-12 text-center">
      <CheckCircle2 className="mx-auto size-14 text-success" aria-hidden="true" />
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">¡Gracias por tu pedido!</h1>
        <p className="text-sm text-muted-foreground">
          Número de pedido <span className="font-mono font-medium text-foreground">{order.orderNumber}</span>
        </p>
      </div>

      <div className="space-y-3 rounded-lg border p-6 text-left text-sm">
        {order.items.map((item) => (
          <div key={item.productId} className="flex justify-between gap-4">
            <span>
              {item.quantity} × {item.productName}
            </span>
            <span>{formatEuroCents(item.unitPriceCents * item.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t pt-3 font-semibold">
          <span>Total</span>
          <span>{formatEuroCents(order.totalCents)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {order.paymentMethod === "CARD" ? "Pagado con tarjeta (pago simulado)." : "Pagarás al recibir el pedido."}
        </p>
      </div>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={`/account/orders/${order.orderNumber}`} className={buttonVariants()}>
          Ver mi pedido
        </Link>
        <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
          Seguir comprando
        </Link>
      </div>
    </main>
  );
}
