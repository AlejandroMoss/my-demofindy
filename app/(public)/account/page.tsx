import { ProfileForm } from "@/components/account/profile-form";
import { verifySession } from "@/lib/auth/dal";
import { prisma } from "@/lib/db/client";

export default async function ProfilePage() {
  const user = await verifySession("/account");
  const data = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      name: true,
      shippingName: true,
      shippingStreet: true,
      shippingCity: true,
      shippingPostalCode: true,
      shippingCountry: true,
      shippingPhone: true,
    },
  });

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Mi perfil</h1>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </header>
      <ProfileForm
        defaults={{
          name: data?.name ?? "",
          shippingName: data?.shippingName ?? "",
          shippingStreet: data?.shippingStreet ?? "",
          shippingCity: data?.shippingCity ?? "",
          shippingPostalCode: data?.shippingPostalCode ?? "",
          shippingCountry: data?.shippingCountry ?? "",
          shippingPhone: data?.shippingPhone ?? "",
        }}
      />
    </section>
  );
}
