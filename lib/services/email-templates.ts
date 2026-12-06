import { PASSWORD_RESET_TTL_MINUTES } from "../auth/constants";
import { formatEuroCents } from "../format";

export function passwordResetEmail(resetUrl: string) {
  const subject = "Restablece tu contraseña de Findy";
  const text = [
    "Hemos recibido una solicitud para restablecer tu contraseña de Findy.",
    "",
    `Usa este enlace para elegir una nueva contraseña (caduca en ${PASSWORD_RESET_TTL_MINUTES} minutos):`,
    resetUrl,
    "",
    "Si no has solicitado el cambio, puedes ignorar este mensaje. Tu contraseña no cambiará.",
  ].join("\n");
  const html = `<p>Hemos recibido una solicitud para restablecer tu contraseña de Findy.</p>
<p>Usa este enlace para elegir una nueva contraseña (caduca en ${PASSWORD_RESET_TTL_MINUTES} minutos):</p>
<p><a href="${resetUrl}">Restablecer contraseña</a></p>
<p>Si no has solicitado el cambio, puedes ignorar este mensaje. Tu contraseña no cambiará.</p>`;
  return { subject, text, html };
}

export function orderConfirmationEmail(order: {
  orderNumber: string;
  totalCents: number;
  paymentMethod: "CARD" | "CASH_ON_DELIVERY";
  lines: { name: string; quantity: number; unitPriceCents: number }[];
}) {
  const subject = `Pedido ${order.orderNumber} confirmado`;
  const lines = order.lines.map(
    (line) => `${line.quantity} × ${line.name} — ${formatEuroCents(line.unitPriceCents * line.quantity)}`,
  );
  const payment = order.paymentMethod === "CARD" ? "Tarjeta (pago simulado)" : "Contra reembolso";
  const text = [
    `Gracias por tu pedido ${order.orderNumber}.`,
    "",
    ...lines,
    "",
    `Total: ${formatEuroCents(order.totalCents)} (IVA incluido, envío gratuito)`,
    `Método de pago: ${payment}`,
  ].join("\n");
  const html = `<p>Gracias por tu pedido <strong>${order.orderNumber}</strong>.</p>
<ul>${lines.map((line) => `<li>${line}</li>`).join("")}</ul>
<p>Total: <strong>${formatEuroCents(order.totalCents)}</strong> (IVA incluido, envío gratuito)</p>
<p>Método de pago: ${payment}</p>`;
  return { subject, text, html };
}
