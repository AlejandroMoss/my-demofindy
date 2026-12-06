import Image from "next/image";
import { Package } from "lucide-react";

interface ProductImageProps {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
}

/** Imagen de producto que ocupa su contenedor relativo. Sin imagen muestra un placeholder neutro. */
export function ProductImage({ src, alt, sizes, priority = false }: ProductImageProps) {
  if (!src) {
    return (
      <div className="flex size-full items-center justify-center bg-muted text-muted-foreground" aria-hidden="true">
        <Package className="size-10" />
      </div>
    );
  }

  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />;
}
