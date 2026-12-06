"use client";

import { useActionState } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import type { AuthFormState } from "@/lib/auth/form-state";

export interface ProductFormDefaults {
  id?: string;
  name: string;
  description: string;
  priceEuros: string;
  stock: number;
  brandId: string;
  categoryId: string;
  isFeatured: boolean;
}

interface ProductFormProps {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  brands: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  defaults: ProductFormDefaults;
  submitLabel: string;
}

const SELECT_CLASS = "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function ProductForm({ action, brands, categories, defaults, submitLabel }: ProductFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="max-w-3xl space-y-6" noValidate>
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="product-name" name="name" label="Nombre" defaultValue={defaults.name} error={state.fieldErrors?.name} />
        <FormField id="product-price" name="priceEuros" label="Precio (€, IVA incluido)" defaultValue={defaults.priceEuros} error={state.fieldErrors?.priceEuros} />
        <FormField id="product-stock" name="stock" label="Unidades en stock" defaultValue={String(defaults.stock)} error={state.fieldErrors?.stock} />
        <label className="flex items-center gap-2 self-end text-sm font-medium">
          <input type="checkbox" name="isFeatured" defaultChecked={defaults.isFeatured} className="size-4 accent-brand" />
          Destacado en la portada
        </label>
        <div className="space-y-2">
          <label htmlFor="product-brand" className="text-sm font-medium">Marca</label>
          <select id="product-brand" name="brandId" defaultValue={defaults.brandId} className={SELECT_CLASS} aria-invalid={state.fieldErrors?.brandId ? true : undefined}>
            <option value="">Elige una marca</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
          {state.fieldErrors?.brandId ? <p className="text-sm text-destructive">{state.fieldErrors.brandId}</p> : null}
        </div>
        <div className="space-y-2">
          <label htmlFor="product-category" className="text-sm font-medium">Categoría</label>
          <select id="product-category" name="categoryId" defaultValue={defaults.categoryId} className={SELECT_CLASS} aria-invalid={state.fieldErrors?.categoryId ? true : undefined}>
            <option value="">Elige una categoría</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          {state.fieldErrors?.categoryId ? <p className="text-sm text-destructive">{state.fieldErrors.categoryId}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="product-description" className="text-sm font-medium">Descripción</label>
        <textarea
          id="product-description"
          name="description"
          rows={5}
          defaultValue={defaults.description}
          aria-invalid={state.fieldErrors?.description ? true : undefined}
          aria-describedby={state.fieldErrors?.description ? "product-description-error" : undefined}
          className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {state.fieldErrors?.description ? (
          <p id="product-description-error" className="text-sm text-destructive">{state.fieldErrors.description}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="product-images" className="text-sm font-medium">Imágenes (JPEG, PNG o WebP, 5 MB como máximo)</label>
        <input
          id="product-images"
          type="file"
          name="images"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2"
        />
      </div>

      {state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : submitLabel}
      </Button>
    </form>
  );
}
