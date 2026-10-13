import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Alert } from "@/components/ui/alert";

export function LegalPage({ title, version, children }: { title: string; version: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">Documento legal</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-navy-900">{title}</h1>
        <p className="mt-2 text-sm text-muted">Versión {version}</p>
        <div className="mt-6">
          <Alert tone="warning" title="Borrador pendiente de revisión jurídica">
            Este texto es un borrador de referencia. Debe ser revisado y aprobado por un abogado ecuatoriano antes de
            utilizar la plataforma con datos reales.
          </Alert>
        </div>
        <div className="mt-10 space-y-8 leading-relaxed text-ink [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:space-y-1">
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
