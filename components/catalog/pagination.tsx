import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { buildPageHref, type RawSearchParams } from "@/lib/catalog/page-href";
import { cn } from "@/lib/utils";

interface PaginationProps {
  basePath: string;
  page: number;
  pages: number;
  searchParams: RawSearchParams;
}

export function Pagination({ basePath, page, pages, searchParams }: PaginationProps) {
  if (pages <= 1) return null;

  const hasPrevious = page > 1;
  const hasNext = page < pages;

  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-4">
      {hasPrevious ? (
        <Link
          href={buildPageHref(basePath, searchParams, page - 1)}
          rel="prev"
          className={buttonVariants({ variant: "outline" })}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Anterior
        </Link>
      ) : (
        <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")} aria-disabled="true">
          <ChevronLeft className="size-4" aria-hidden="true" />
          Anterior
        </span>
      )}

      <p className="text-sm text-muted-foreground" aria-current="page">
        Página {page} de {pages}
      </p>

      {hasNext ? (
        <Link
          href={buildPageHref(basePath, searchParams, page + 1)}
          rel="next"
          className={buttonVariants({ variant: "outline" })}
        >
          Siguiente
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")} aria-disabled="true">
          Siguiente
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
