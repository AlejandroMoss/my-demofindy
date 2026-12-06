import { config as loadEnv } from "dotenv";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

loadEnv({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL no está definida. Revisa .env.local.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Crea el administrador o le asigna el rol si ya existe. No cambia la contraseña de una cuenta existente (D10).
async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.log("Administrador omitido: define ADMIN_EMAIL y ADMIN_PASSWORD en .env.local.");
    return;
  }

  const passwordHash = await hash(password);
  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { name: "Administrador", email, passwordHash, role: "ADMIN" },
  });
  console.log(`Administrador listo: ${email}`);
}

// Datos de demostración solo para desarrollo. Son idempotentes: se identifican por slug o nombre.
async function seedDemoCatalog(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    console.log("Datos de demostración omitidos en producción.");
    return;
  }

  const brands = [
    { name: "Nexo", slug: "nexo" },
    { name: "Monte Verde", slug: "monte-verde" },
    { name: "Aurora", slug: "aurora" },
  ];
  for (const brand of brands) {
    await prisma.brand.upsert({ where: { name: brand.name }, update: {}, create: brand });
  }

  const categories = [
    { name: "Calzado", slug: "calzado" },
    { name: "Ropa", slug: "ropa" },
    { name: "Accesorios", slug: "accesorios" },
  ];
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  const brandId = async (name: string) =>
    (await prisma.brand.findUniqueOrThrow({ where: { name } })).id;
  const categoryId = async (slug: string) =>
    (await prisma.category.findUniqueOrThrow({ where: { slug } })).id;

  const products = [
    { slug: "zapatillas-runner-pro", name: "Zapatillas Runner Pro", brand: "Nexo", category: "calzado", priceCents: 8990, stock: 12, isFeatured: true, description: "Zapatillas ligeras para correr por asfalto, con amortiguación reactiva." },
    { slug: "botas-monte-alta", name: "Botas Monte Alta", brand: "Monte Verde", category: "calzado", priceCents: 12950, stock: 4, isFeatured: true, description: "Botas impermeables para senderismo de media montaña." },
    { slug: "sandalias-playa", name: "Sandalias Playa", brand: "Aurora", category: "calzado", priceCents: 2490, stock: 0, isFeatured: false, description: "Sandalias ligeras de secado rápido para la playa." },
    { slug: "chaqueta-cortavientos", name: "Chaqueta Cortavientos", brand: "Monte Verde", category: "ropa", priceCents: 6990, stock: 8, isFeatured: true, description: "Chaqueta cortavientos plegable con capucha ajustable." },
    { slug: "camiseta-tecnica", name: "Camiseta Técnica", brand: "Nexo", category: "ropa", priceCents: 2490, stock: 25, isFeatured: false, description: "Camiseta transpirable de tejido técnico." },
    { slug: "pantalon-trekking", name: "Pantalón Trekking", brand: "Monte Verde", category: "ropa", priceCents: 5490, stock: 2, isFeatured: false, description: "Pantalón resistente con bolsillos laterales y tejido elástico." },
    { slug: "mochila-20l", name: "Mochila 20 L", brand: "Aurora", category: "accesorios", priceCents: 3990, stock: 15, isFeatured: false, description: "Mochila de 20 litros con funda para la lluvia." },
    { slug: "gorra-sol", name: "Gorra Sol", brand: "Aurora", category: "accesorios", priceCents: 1290, stock: 30, isFeatured: false, description: "Gorra ligera con protección UV." },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: {
        slug: product.slug,
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        stock: product.stock,
        isFeatured: product.isFeatured,
        brandId: await brandId(product.brand),
        categoryId: await categoryId(product.category),
      },
    });
  }
  console.log(`Catálogo de demostración listo: ${products.length} productos.`);
}

async function main(): Promise<void> {
  await seedAdmin();
  await seedDemoCatalog();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
