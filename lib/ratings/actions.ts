"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/db/client";

const ratingSchema = z.object({
  orderNumber: z.string().min(1),
  productId: z.string().uuid(),
  stars: z.coerce.number().int().min(1).max(5),
});

/** Califica un producto desde un pedido entregado (RF-PE-06, RN-07, D23, D24). */
export async function rateProductAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orderNumber = String(formData.get("orderNumber") ?? "");
  const parsed = ratingSchema.safeParse({
    orderNumber,
    productId: formData.get("productId"),
    stars: formData.get("stars"),
  });
  if (!parsed.success) redirect(`/account/orders/${orderNumber}?error=${encodeURIComponent("Calificación no válida.")}`);

  const { productId, stars } = parsed.data;
  const delivered = await prisma.order.findFirst({
    where: { orderNumber, userId: user.id, status: "DELIVERED", items: { some: { productId } } },
    select: { id: true },
  });
  if (!delivered) {
    redirect(`/account/orders/${orderNumber}?error=${encodeURIComponent("Solo puedes calificar productos de pedidos entregados.")}`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.rating.upsert({
      where: { userId_productId: { userId: user.id, productId } },
      create: { userId: user.id, productId, stars },
      update: { stars },
    });
    const aggregate = await tx.rating.aggregate({
      where: { productId },
      _avg: { stars: true },
      _count: { _all: true },
    });
    await tx.product.update({
      where: { id: productId },
      data: {
        ratingAvg: aggregate._avg.stars === null ? null : Number(aggregate._avg.stars.toFixed(2)),
        ratingCount: aggregate._count._all,
      },
    });
  });

  // La media cambia: el catálogo debe reflejarla en la siguiente lectura.
  updateTag("products");
  redirect(`/account/orders/${orderNumber}?rated=1`);
}
