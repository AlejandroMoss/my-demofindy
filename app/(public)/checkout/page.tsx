import Link from "next/link";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PriceTag } from "@/components/catalog/price-tag";
import { buttonVariants } from "@/components/ui/button";
import { verifySession } from "@/lib/auth/dal";
import { prisma } from "@/lib/db/client";
import { syncUserCart } from "@/lib/cart/service";
import { formatEuroCents } from "@/lib/format";

// Depende de la sesión y del carrito: se renderiza en cada petición.
export const instant = false;

export default async function CheckoutPage() {
  const user = await verifySession("/checkout");
  const [cart, profile] = await Promise.all([
    syncUserCart(user.id),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        shippingName: true,
        shippingStreet: true,
        shippingCity: true,
        shippingPostalCode: true,
        shippingCountry: true,
        shippingPhone: true,
      },
    }),
  ]);

  if (cart.items.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Tu carrito está vacío</h1>
        <Link href="/shop" className={buttonVariants()}>
          Ir a la tienda
        </Link>
      </main>
    );
  }

  const subtotal = cart.items.reduce((total, item) => total + item.priceCents * item.quantity, 0);

  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 gap-8 px-4 py-8 md:grid-cols-[1fr_320px] md:px-6">
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Finalizar compra</h1>
        <CheckoutForm
          defaults={{
            shippingName: profile?.shippingName ?? user.name,
            shippingStreet: profile?.shippingStreet ?? "",
            shippingCity: profile?.shippingCity ?? "",
            shippingPostalCode: profile?.shippingPostalCode ?? "",
            shippingCountry: profile?.shippingCountry ?? "España",
            shippingPhone: profile?.shippingPhone ?? "",
          }}
          notices={cart.notices.map((notice) => notice.message)}
        />
      </div>

      <aside className="h-fit space-y-4 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Tu pedido</h2>
        <ul className="space-y-3 text-sm">
          {cart.items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-4">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{formatEuroCents(item.priceCents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Envío</span>
            <span>Gratuito</span>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <PriceTag priceCents={subtotal} />
          </div>
          <p className="text-xs text-muted-foreground">IVA incluido</p>
        </div>
      </aside>
    </main>
  );
}
