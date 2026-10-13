import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-navy-950 text-navy-200">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo tone="light" />
            <p className="max-w-sm text-sm leading-relaxed text-navy-200/80">
              Plataforma de gestión de operaciones inmobiliarias y anticresis. Ecuador.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">Plataforma</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/registro?tipo=propietario" className="hover:text-white">Soy propietario</Link></li>
              <li><Link href="/registro?tipo=inversionista" className="hover:text-white">Soy inversionista</Link></li>
              <li><Link href="/ingresar" className="hover:text-white">Ingresar</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">Legal</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/privacidad" className="hover:text-white">Aviso de privacidad</Link></li>
              <li><Link href="/terminos" className="hover:text-white">Términos de uso</Link></li>
            </ul>
          </div>
        </div>
        <div className="gold-rule my-8 opacity-40" />
        <p className="text-xs leading-relaxed text-navy-200/70">
          HÁBITAT CAPITAL S.A.S. gestiona y coordina operaciones inmobiliarias. No es una entidad financiera, no capta
          recursos del público, no recibe ni custodia el dinero de las operaciones y no garantiza rentabilidad. El capital
          se entrega directamente entre las partes. Toda operación está sujeta a evaluación, negociación, revisión
          jurídica y formalización ante notario.
        </p>
        <p className="mt-4 text-xs text-navy-200/60">© {new Date().getFullYear()} HÁBITAT CAPITAL S.A.S.</p>
      </div>
    </footer>
  );
}
