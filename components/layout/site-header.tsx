import Link from "next/link";
import { Suspense } from "react";
import { CartCount } from "@/components/cart/cart-count";
import { Button, buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/dal";
import { getCategories } from "@/lib/catalog/queries";
import { SearchForm } from "@/components/layout/search-form";

// Las partes que dependen de la sesión o de datos van en Suspense para que la cabecera se prerenderice.

async function CategoryNav() {
  const categories = await getCategories();
  return (
    <>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/shop?category=${category.slug}`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          {category.name}
        </Link>
      ))}
    </>
  );
}

async function AccountMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Iniciar sesión
        </Link>
        <Link href="/register" className={buttonVariants({ size: "sm" })}>
          Registrarse
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link href="/account" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        Mi cuenta
      </Link>
      {user.role === "ADMIN" ? (
        <Link href="/admin" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Administración
        </Link>
      ) : null}
      <form action={logoutAction}>
        <Button type="submit" variant="outline" size="sm">
          Cerrar sesión
        </Button>
      </form>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-xl font-bold text-brand">
            Findy
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-5 md:flex">
            <Link href="/shop" className="text-sm font-medium hover:underline underline-offset-4">
              Tienda
            </Link>
            <Suspense fallback={null}>
              <CategoryNav />
            </Suspense>
          </nav>
        </div>

        <SearchForm className="hidden max-w-xs flex-1 md:flex" />
        <div className="flex items-center gap-3">
          <CartCount />
          <Suspense fallback={null}>
            <AccountMenu />
          </Suspense>
        </div>
      </div>
      <div className="border-t px-4 py-2 md:hidden">
        <SearchForm />
      </div>
      <nav aria-label="Categorías" className="flex gap-5 overflow-x-auto border-t px-4 py-2 md:hidden">
        <Link href="/shop" className="whitespace-nowrap text-sm font-medium">
          Tienda
        </Link>
        <Suspense fallback={null}>
          <CategoryNav />
        </Suspense>
      </nav>
    </header>
  );
}
