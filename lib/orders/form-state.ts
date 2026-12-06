export interface CheckoutFormState {
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Productos que han cambiado de stock o precio desde el carrito (RF-CH-05). */
  notices?: string[];
  values?: Record<string, string>;
}

export const initialCheckoutState: CheckoutFormState = {};
