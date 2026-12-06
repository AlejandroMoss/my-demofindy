import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";

export const instant = false;

export default async function AdminPage() {
  await requireAdmin();
  redirect("/admin/products");
}
