import { cartAction, type CartActionInput } from "@/lib/cart/actions";
import { notifyCartChanged, persistCartResult, readGuestLines } from "@/lib/cart/guest-storage";

export async function performCartAction(operation: CartActionInput["operation"]) {
  const result = await cartAction({ operation, guestLines: readGuestLines() });
  persistCartResult(result, true);
  notifyCartChanged();
  return result;
}
