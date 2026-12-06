-- AlterTable
ALTER TABLE "cart_items" ADD COLUMN "price_cents" INTEGER NOT NULL DEFAULT 0;

-- Relleno con el precio actual, para que las filas existentes no generen avisos de cambio de precio falsos.
UPDATE "cart_items" AS ci
SET "price_cents" = p."price_cents"
FROM "products" AS p
WHERE p."id" = ci."product_id";
