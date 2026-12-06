import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogBrand, CatalogCategory } from "@/lib/catalog/types";
import type { CatalogParams } from "@/lib/validations/catalog";

interface ShopFiltersProps {
  categories: CatalogCategory[];
  brands: CatalogBrand[];
  params: CatalogParams;
}

const RATING_OPTIONS = [
  { value: "4", label: "4 estrellas o más" },
  { value: "3", label: "3 estrellas o más" },
  { value: "2", label: "2 estrellas o más" },
  { value: "1", label: "1 estrella o más" },
];

const CHECKBOX_CLASS = "size-4 accent-brand";
const LABEL_CLASS = "flex items-center gap-2 text-sm";

/** Campos de filtro. Deben estar dentro de un <form method="get"> que apunta a /shop. */
export function ShopFilters({ categories, brands, params }: ShopFiltersProps) {
  return (
    <aside className="space-y-6" aria-label="Filtros">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Categoría</legend>
        <label className={LABEL_CLASS}>
          <input
            type="radio"
            name="category"
            value=""
            defaultChecked={!params.category}
            className={CHECKBOX_CLASS}
          />
          Todas
        </label>
        {categories.map((category) => (
          <label key={category.id} className={LABEL_CLASS}>
            <input
              type="radio"
              name="category"
              value={category.slug}
              defaultChecked={params.category === category.slug}
              className={CHECKBOX_CLASS}
            />
            {category.name}
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Marca</legend>
        {brands.map((brand) => (
          <label key={brand.id} className={LABEL_CLASS}>
            <input
              type="checkbox"
              name="brand"
              value={brand.slug}
              defaultChecked={params.brand.includes(brand.slug)}
              className={CHECKBOX_CLASS}
            />
            {brand.name}
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Precio (€)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            name="minPrice"
            min={0}
            step="0.01"
            placeholder="Mín."
            aria-label="Precio mínimo en euros"
            defaultValue={params.minPrice}
          />
          <Input
            type="number"
            name="maxPrice"
            min={0}
            step="0.01"
            placeholder="Máx."
            aria-label="Precio máximo en euros"
            defaultValue={params.maxPrice}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Calificación mínima</legend>
        <label className={LABEL_CLASS}>
          <input
            type="radio"
            name="minRating"
            value=""
            defaultChecked={params.minRating === undefined}
            className={CHECKBOX_CLASS}
          />
          Cualquiera
        </label>
        {RATING_OPTIONS.map((option) => (
          <label key={option.value} className={LABEL_CLASS}>
            <input
              type="radio"
              name="minRating"
              value={option.value}
              defaultChecked={params.minRating === Number(option.value)}
              className={CHECKBOX_CLASS}
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      <Link href="/shop" className={buttonVariants({ variant: "outline", className: "w-full" })}>
        Limpiar filtros
      </Link>
    </aside>
  );
}
