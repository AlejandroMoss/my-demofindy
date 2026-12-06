"use client";

import { Button } from "@/components/ui/button";

export default function PublicError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">No hemos podido cargar esta página</h1>
      <p className="text-sm text-muted-foreground">Inténtalo de nuevo en unos segundos.</p>
      <Button onClick={reset}>Reintentar</Button>
    </main>
  );
}
