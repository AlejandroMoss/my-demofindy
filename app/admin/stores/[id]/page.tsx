import { notFound } from "next/navigation";
import { StoreForm } from "@/components/admin/store-form";
import { saveStoreAction } from "@/lib/admin/actions";
import { prisma } from "@/lib/db/client";

export const instant = false;

export default async function EditStorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store) notFound();

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">{store.name}</h1>
      <StoreForm
        action={saveStoreAction}
        submitLabel="Guardar cambios"
        defaults={{
          id: store.id,
          name: store.name,
          address: store.address,
          city: store.city,
          postalCode: store.postalCode,
          phone: store.phone,
          latitude: String(store.latitude),
          longitude: String(store.longitude),
          isActive: store.isActive,
        }}
      />
    </section>
  );
}
