import { del, put } from "@vercel/blob";

function safeFileName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").slice(-80);
}

/** Sube una imagen de producto a Vercel Blob y devuelve su URL pública. */
export async function uploadProductImage(file: File): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Subida de imágenes no configurada (BLOB_READ_WRITE_TOKEN).");
  }
  const blob = await put(`products/${crypto.randomUUID()}-${safeFileName(file.name)}`, file, {
    access: "public",
    contentType: file.type,
  });
  return blob.url;
}

export async function deleteProductImage(url: string): Promise<void> {
  await del(url);
}
