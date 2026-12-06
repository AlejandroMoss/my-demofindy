export type ChargeResult = { ok: true } | { ok: false; reason: string };

export interface PaymentProvider {
  charge(input: { reference: string; amountCents: number }): Promise<ChargeResult>;
}

// Pago simulado (D12). No valida tarjetas ni fondos. PAYMENT_SIMULATE_FAILURE=true fuerza un rechazo para probar el error.
export const simulatedPaymentProvider: PaymentProvider = {
  async charge() {
    if (process.env.PAYMENT_SIMULATE_FAILURE === "true") {
      return { ok: false, reason: "El pago ha sido rechazado." };
    }
    return { ok: true };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return simulatedPaymentProvider;
}
