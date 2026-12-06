import Link from "next/link";

const COLUMNS = [
  {
    title: "Ayuda",
    links: [
      { label: "Envíos y devoluciones", href: "#" },
      { label: "Contacto", href: "#" },
    ],
  },
  {
    title: "Findy",
    links: [
      { label: "Sobre Findy", href: "#" },
      { label: "Tienda", href: "/shop" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Términos y condiciones", href: "#" },
      { label: "Privacidad", href: "#" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3 md:px-6">
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className="space-y-3">
            <h2 className="text-sm font-semibold">{column.title}</h2>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="border-t py-4 text-center text-xs text-muted-foreground">
        © Findy. Todos los derechos reservados.
      </p>
    </footer>
  );
}
