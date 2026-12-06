-- AlterTable: la columna se añade nullable para poder rellenar las filas existentes.
ALTER TABLE "brands" ADD COLUMN "slug" TEXT;

-- Relleno a partir del nombre: minúsculas y guiones (por ejemplo "Monte Verde" -> "monte-verde").
UPDATE "brands"
SET "slug" = trim(both '-' from lower(regexp_replace("name", '[^a-zA-Z0-9]+', '-', 'g')));

-- Tras el relleno, la columna pasa a ser obligatoria y única.
ALTER TABLE "brands" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");
