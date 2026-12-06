// Acceso directo a PostgreSQL para preparar y limpiar datos de los tests e2e.
// Usa pg en lugar del cliente generado de Prisma, que es ESM y no carga en el runner de Playwright.
import { Pool } from "pg";

let pool: Pool | undefined;

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL no está definida. Revisa .env.local.");
    }
    pool = new Pool({ connectionString, max: 2 });
  }
  return pool;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: "CUSTOMER" | "ADMIN";
}

export async function insertUser(user: NewUser): Promise<string> {
  const result = await getPool().query<{ id: string }>(
    `INSERT INTO users (id, name, email, password_hash, role, updated_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4::"Role", now())
     RETURNING id`,
    [user.name, user.email, user.passwordHash, user.role],
  );
  return result.rows[0].id;
}

export async function findUserIdByEmail(email: string): Promise<{ id: string; role: string } | null> {
  const result = await getPool().query<{ id: string; role: string }>(
    `SELECT id, role::text AS role FROM users WHERE email = $1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function insertResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
  await getPool().query(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
     VALUES (gen_random_uuid(), $1, $2, $3)`,
    [userId, tokenHash, expiresAt],
  );
}

export async function countUnusedResetTokens(userId: string): Promise<number> {
  const result = await getPool().query<{ count: string }>(
    `SELECT count(*)::text AS count FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL`,
    [userId],
  );
  return Number(result.rows[0].count);
}

/** Borra los pedidos de los usuarios de prueba (sus items y eventos se borran en cascada). */
export async function deleteOrdersForUsers(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  await getPool().query(`DELETE FROM orders WHERE user_id = ANY($1::uuid[])`, [userIds]);
}

export async function deleteUsers(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  await getPool().query(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [userIds]);
}

export async function findCategoryIdBySlug(slug: string): Promise<string> {
  const result = await getPool().query<{ id: string }>(`SELECT id FROM categories WHERE slug = $1`, [slug]);
  return result.rows[0].id;
}

export async function insertBrand(name: string, slug: string): Promise<string> {
  const result = await getPool().query<{ id: string }>(
    `INSERT INTO brands (id, name, slug, updated_at) VALUES (gen_random_uuid(), $1, $2, now()) RETURNING id`,
    [name, slug],
  );
  return result.rows[0].id;
}

export interface NewProduct {
  slug: string;
  name: string;
  brandId: string;
  categoryId: string;
  priceCents: number;
  stock: number;
  isFeatured?: boolean;
  deleted?: boolean;
}

export async function insertProduct(product: NewProduct): Promise<string> {
  const result = await getPool().query<{ id: string }>(
    `INSERT INTO products (id, name, slug, description, price_cents, stock, is_featured, brand_id, category_id, deleted_at, updated_at)
     VALUES (gen_random_uuid(), $1, $2, 'Producto de prueba e2e.', $3, $4, $5, $6, $7, $8, now())
     RETURNING id`,
    [
      product.name,
      product.slug,
      product.priceCents,
      product.stock,
      product.isFeatured ?? false,
      product.brandId,
      product.categoryId,
      product.deleted ? new Date() : null,
    ],
  );
  return result.rows[0].id;
}

/** Elimina los productos de una marca de prueba y después la marca. */
export async function deleteBrandAndProducts(brandId: string): Promise<void> {
  await getPool().query(`DELETE FROM products WHERE brand_id = $1`, [brandId]);
  await getPool().query(`DELETE FROM brands WHERE id = $1`, [brandId]);
}

export async function updateProduct(slug: string, changes: { priceCents?: number; stock?: number }): Promise<void> {
  await getPool().query(
    `UPDATE products SET price_cents = COALESCE($2::int, price_cents), stock = COALESCE($3::int, stock), updated_at = now() WHERE slug = $1`,
    [slug, changes.priceCents ?? null, changes.stock ?? null],
  );
}

/** Fuerza el estado de un pedido (por ejemplo, DELIVERED para poder calificar). */
export async function setOrderStatus(orderNumber: string, status: string): Promise<void> {
  await getPool().query(`UPDATE orders SET status = $2::"OrderStatus", updated_at = now() WHERE order_number = $1`, [
    orderNumber,
    status,
  ]);
}

export async function findProductStock(slug: string): Promise<number> {
  const result = await getPool().query<{ stock: number }>(`SELECT stock FROM products WHERE slug = $1`, [slug]);
  return result.rows[0].stock;
}

export interface NewStore {
  name: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  latitude: number;
  longitude: number;
  isActive?: boolean;
}

export async function insertStore(store: NewStore): Promise<string> {
  const result = await getPool().query<{ id: string }>(
    `INSERT INTO stores (id, name, address, city, postal_code, phone, latitude, longitude, is_active, updated_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, now())
     RETURNING id`,
    [
      store.name,
      store.address,
      store.city,
      store.postalCode,
      store.phone,
      store.latitude,
      store.longitude,
      store.isActive ?? true,
    ],
  );
  return result.rows[0].id;
}

export async function insertStoreStock(storeId: string, productId: string, quantity: number): Promise<void> {
  await getPool().query(
    `INSERT INTO store_stocks (id, store_id, product_id, quantity, updated_at) VALUES (gen_random_uuid(), $1, $2, $3, now())`,
    [storeId, productId, quantity],
  );
}

export async function findStoreIdByName(name: string): Promise<string | null> {
  const result = await getPool().query<{ id: string }>(`SELECT id FROM stores WHERE name = $1`, [name]);
  return result.rows[0]?.id ?? null;
}

export async function deleteStores(storeIds: string[]): Promise<void> {
  if (storeIds.length === 0) return;
  await getPool().query(`DELETE FROM stores WHERE id = ANY($1::uuid[])`, [storeIds]);
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
