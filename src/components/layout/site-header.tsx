import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";

const links = [
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#propietarios", label: "Propietarios" },
  { href: "/#inversionistas", label: "Inversionistas" },
  { href: "/#anticresis", label: "¿Qué es la anticresis?" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-sand-50/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-7 text-sm font-medium text-navy-800 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-gold-600">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/ingresar" className={buttonClass("ghost", "sm")}>
            Ingresar
          </Link>
          <Link href="/registro" className={buttonClass("primary", "sm", "hidden sm:inline-flex")}>
            Crear cuenta
          </Link>
          <details className="relative lg:hidden">
            <summary className={buttonClass("outline", "sm", "list-none [&::-webkit-details-marker]:hidden")} aria-label="Abrir menú">
              <Menu className="h-4 w-4" aria-hidden="true" />
            </summary>
            <nav aria-label="Menú móvil" className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-white p-2 shadow-lg">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm text-navy-900 hover:bg-navy-50">
                  {l.label}
                </Link>
              ))}
              <Link href="/registro" className="mt-1 block rounded-lg bg-navy-900 px-3 py-2.5 text-center text-sm font-semibold text-white">
                Crear cuenta
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
