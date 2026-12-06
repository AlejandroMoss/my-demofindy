import { StoreForm } from "@/components/admin/store-form";
import { saveStoreAction } from "@/lib/admin/actions";

export const instant = false;

export default function NewStorePage() {
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Nueva tienda</h1>
      <StoreForm
        action={saveStoreAction}
        submitLabel="Crear tienda"
        defaults={{
          name: "",
          address: "",
          city: "",
          postalCode: "",
          phone: "",
          latitude: "",
          longitude: "",
          isActive: true,
        }}
      />
    </section>
  );
}
