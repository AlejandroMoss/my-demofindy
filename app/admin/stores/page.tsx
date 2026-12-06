import Link from "next/link";
import { FormMessage } from "@/components/auth/form-message";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/db/client";

export const instant = false;

export default async function StoresPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const query = await searchParams;
  const stores = await prisma.store.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, city: true, phone: true, isActive: true },
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Tiendas</h1>
        <Link href="/admin/stores/new" className={buttonVariants()}>
          Nueva tienda
        </Link>
      </div>
      {query.saved ? <FormMessage tone="success">Cambios guardados.</FormMessage> : null}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Tienda</th>
              <th scope="col" className="p-3 font-medium">Ciudad</th>
              <th scope="col" className="p-3 font-medium">WhatsApp</th>
              <th scope="col" className="p-3 font-medium">Estado</th>
              <th scope="col" className="p-3"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {stores.map((store) => (
              <tr key={store.id}>
                <td className="p-3 font-medium">{store.name}</td>
                <td className="p-3 text-muted-foreground">{store.city}</td>
                <td className="p-3">+{store.phone}</td>
                <td className="p-3">{store.isActive ? "Activa" : "Inactiva"}</td>
                <td className="p-3 text-right">
                  <Link href={`/admin/stores/${store.id}`} className="underline underline-offset-4">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
