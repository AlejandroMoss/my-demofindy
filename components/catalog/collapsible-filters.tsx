"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Muestra los filtros siempre en escritorio y plegados con un botón en móvil. Un solo grupo de campos. */
export function CollapsibleFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="shop-filters-panel"
        onClick={() => setOpen((value) => !value)}
        className="mb-4 flex h-11 w-full items-center justify-between rounded-lg border px-4 text-sm font-medium lg:hidden"
      >
        Filtros
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      <div id="shop-filters-panel" className={cn(open ? "block" : "hidden", "lg:block")}>
        {children}
      </div>
    </div>
  );
}
