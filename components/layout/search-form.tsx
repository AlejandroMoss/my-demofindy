import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Formulario GET a /shop: funciona sin JavaScript. */
export function SearchForm({ className }: { className?: string }) {
  return (
    <form action="/shop" method="get" role="search" className={cn("flex gap-2", className)}>
      <Input type="search" name="q" placeholder="Buscar productos" aria-label="Buscar productos" className="h-9" />
      <Button type="submit" variant="outline" size="icon" aria-label="Buscar">
        <Search aria-hidden="true" />
      </Button>
    </form>
  );
}
