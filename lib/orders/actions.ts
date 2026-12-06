"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, requireAdmin } from "@/lib/auth/dal";
import { InvalidOrderTransitionError, ORDER_STATUSES, type OrderStatus } from "@/lib/domain/orders";
import { fieldErrorsFromZod } from "@/lib/validations/auth";
import { checkoutSchema } from "@/lib/validations/checkout";
import { getPaymentProvider } from "@/lib/payments/provider";
import { getEmailService } from "@/lib/services/email";
import { orderConfirmationEmail } from "@/lib/services/email-templates";
import type { CheckoutFormState } from "./form-state";
import {
  cancelOrderAfterFailedPayment,
  cancelOrderForCustomer,
  CheckoutError,
  completeOrder,
  createPendingOrder,
  transitionOrderForAdmin,
  type PlacedOrder,
} from "./service";

const GENERIC_ERROR = "No hemos podido completar el pedido. Inténtalo de nuevo más tarde.";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function failure(error: unknown): CheckoutFormState {
  if (error instanceof CheckoutError) return { message: error.message, notices: error.notices };
  if (error instanceof InvalidOrderTransitionError) return { message: error.message };
  console.error(error);
  return { message: GENERIC_ERROR };
}

export async function placeOrderAction(_previous: CheckoutFormState, formData: FormData): Promise<CheckoutFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Tu sesión ha caducado. Vuelve a iniciar sesión." };

  const parsed = checkoutSchema.safeParse({
    shippingName: formValue(formData, "shippingName"),
    shippingStreet: formValue(formData, "shippingStreet"),
    shippingCity: formValue(formData, "shippingCity"),
    shippingPostalCode: formValue(formData, "shippingPostalCode"),
    shippingCountry: formValue(formData, "shippingCountry"),
    shippingPhone: formValue(formData, "shippingPhone"),
    paymentMethod: formValue(formData, "paymentMethod"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };
  const { paymentMethod, ...address } = parsed.data;

  let placed: PlacedOrder;
  try {
    placed = await createPendingOrder(user.id, address, paymentMethod);
  } catch (error) {
    return failure(error);
  }

  if (paymentMethod === "CARD") {
    const payment = await getPaymentProvider().charge({ reference: placed.orderNumber, amountCents: placed.totalCents });
    if (!payment.ok) {
      await cancelOrderAfterFailedPayment(placed.orderId);
      return { message: `${payment.reason} Tu carrito sigue guardado; puedes intentarlo de nuevo.` };
    }
  }

  try {
    await completeOrder(placed.orderId, user.id, paymentMethod);
  } catch (error) {
    return failure(error);
  }

  try {
    const email = orderConfirmationEmail({ ...placed, paymentMethod });
    await getEmailService().send({ to: user.email, ...email });
  } catch (error) {
    // El pedido ya está creado: un fallo de email no lo revierte (D17).
    console.error("No se pudo enviar la confirmación de pedido", error);
  }

  redirect(`/checkout/confirmation/${placed.orderNumber}`);
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orderNumber = formValue(formData, "orderNumber");
  try {
    await cancelOrderForCustomer(user.id, orderNumber);
  } catch (error) {
    const message = error instanceof CheckoutError ? error.message : GENERIC_ERROR;
    redirect(`/account/orders/${orderNumber}?error=${encodeURIComponent(message)}`);
  }
  redirect(`/account/orders/${orderNumber}?cancelled=1`);
}

export async function adminTransitionAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const orderNumber = formValue(formData, "orderNumber");
  const to = formValue(formData, "to");

  if (!(ORDER_STATUSES as readonly string[]).includes(to)) {
    redirect(`/admin/orders/${orderNumber}?error=${encodeURIComponent("Estado no válido.")}`);
  }

  try {
    await transitionOrderForAdmin(orderNumber, to as OrderStatus, admin.id);
  } catch (error) {
    const message = error instanceof CheckoutError || error instanceof InvalidOrderTransitionError ? error.message : GENERIC_ERROR;
    if (!(error instanceof CheckoutError || error instanceof InvalidOrderTransitionError)) console.error(error);
    redirect(`/admin/orders/${orderNumber}?error=${encodeURIComponent(message)}`);
  }
  redirect(`/admin/orders/${orderNumber}`);
}
