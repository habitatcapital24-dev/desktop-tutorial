import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  FileSearch,
  Handshake,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";

const steps = [
  {
    icon: FileSearch,
    title: "Solicitud",
    text: "El propietario registra su inmueble, el capital que necesita y su documentación desde el portal.",
  },
  {
    icon: ClipboardCheck,
    title: "Evaluación profesional",
    text: "Revisión documental, registral, física, arquitectónica, financiera y jurídica, con responsables identificados.",
  },
  {
    icon: Users,
    title: "Conexión con inversionistas",
    text: "Presentamos la oportunidad a inversionistas aprobados, sin revelar datos personales del propietario.",
  },
  {
    icon: Handshake,
    title: "Formalización y seguimiento",
    text: "Acompañamos la negociación, la escritura ante notario y el seguimiento durante la vigencia.",
  },
];

const pipeline = [
  { label: "Solicitud recibida", done: true },
  { label: "Revisión documental", done: true },
  { label: "Evaluación técnica y financiera", done: true },
  { label: "Búsqueda de inversionistas", current: true },
  { label: "Formalización", done: false },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Presentación */}
        <section className="relative overflow-hidden bg-navy-950 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" /> Anticresis · Ecuador
              </p>
              <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
                Operaciones inmobiliarias en anticresis, gestionadas con rigor.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-navy-100/85">
                Conectamos a propietarios que necesitan capital con inversionistas que buscan respaldo inmobiliario.
                Evaluamos cada inmueble, estructuramos la operación y la acompañamos hasta su formalización.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/registro?tipo=propietario" variant="gold" size="lg">
                  Soy propietario <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink
                  href="/registro?tipo=inversionista"
                  size="lg"
                  className="border border-white/25 bg-transparent hover:bg-white/10"
                >
                  Soy inversionista
                </ButtonLink>
              </div>
              <p className="mt-6 flex items-center gap-2 text-sm text-navy-100/70">
                <Wallet className="h-4 w-4 text-gold-400" aria-hidden="true" />
                No manejamos su dinero: el capital va directamente del inversionista al propietario.
              </p>
            </div>

            {/* Vista ilustrativa de un expediente */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-sm" aria-hidden="true">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-navy-200/70">Expediente</p>
                  <p className="mt-1 font-mono text-sm text-white">HC-2026-000128</p>
                </div>
                <span className="rounded-full bg-gold-500/15 px-2.5 py-1 text-xs font-semibold text-gold-400">
                  En búsqueda de inversionistas
                </span>
              </div>
              <div className="gold-rule my-5 opacity-50" />
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-navy-200/70">Inmueble</dt>
                  <dd className="mt-0.5 font-medium">Casa · Cumbayá</dd>
                </div>
                <div>
                  <dt className="text-navy-200/70">Plazo propuesto</dt>
                  <dd className="mt-0.5 font-medium">24 meses</dd>
                </div>
              </dl>
              <ol className="mt-6 space-y-3">
                {pipeline.map((p) => (
                  <li key={p.label} className="flex items-center gap-3 text-sm">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        p.done
                          ? "border-gold-400 bg-gold-400 text-navy-950"
                          : p.current
                            ? "border-gold-400 text-gold-400"
                            : "border-white/25 text-transparent"
                      }`}
                    >
                      {p.done ? <BadgeCheck className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    <span className={p.done || p.current ? "text-white" : "text-navy-200/60"}>{p.label}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-[0.7rem] leading-relaxed text-navy-200/60">Ejemplo ilustrativo.</p>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">Cómo funciona</p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
              Un proceso claro, documentado y acompañado en cada etapa.
            </h2>
            <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.title} className="relative rounded-2xl border border-line bg-white p-6 shadow-[var(--shadow-card)]">
                  <span className="font-display text-sm font-semibold text-gold-600">0{i + 1}</span>
                  <s.icon className="mt-4 h-7 w-7 text-navy-700" aria-hidden="true" />
                  <h3 className="mt-4 font-semibold text-navy-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Audiencias */}
        <section className="border-y border-line bg-white py-20">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
            <article id="propietarios" className="scroll-mt-20 rounded-2xl bg-sand-100 p-8 sm:p-10">
              <Building2 className="h-8 w-8 text-navy-700" aria-hidden="true" />
              <h2 className="mt-5 font-display text-2xl font-semibold text-navy-900">Para propietarios</h2>
              <p className="mt-3 leading-relaxed text-muted">
                Obtenga capital a partir de su inmueble, con un proceso transparente y sin perder la propiedad.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-ink">
                {[
                  "Solicitud en línea que puede guardar y completar después.",
                  "Carga segura de fotografías y documentos.",
                  "Consulta del estado de su expediente en todo momento.",
                  "Sus datos personales no se publican a los inversionistas.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/registro?tipo=propietario" className="mt-8">
                Presentar mi inmueble <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </article>

            <article id="inversionistas" className="scroll-mt-20 rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
              <Landmark className="h-8 w-8 text-gold-400" aria-hidden="true" />
              <h2 className="mt-5 font-display text-2xl font-semibold">Para inversionistas</h2>
              <p className="mt-3 leading-relaxed text-navy-100/80">
                Acceda a oportunidades inmobiliarias previamente evaluadas por nuestro equipo.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-navy-50">
                {[
                  "Perfil revisado y aprobado antes de ver oportunidades.",
                  "Información técnica, documental y financiera preliminar.",
                  "Registre su interés sin compromiso.",
                  "Representación en notaría mediante poder, si lo prefiere.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/registro?tipo=inversionista" variant="gold" className="mt-8">
                Solicitar acceso <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </article>
          </div>
        </section>

        {/* Principios */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-10 md:grid-cols-3">
              {[
                {
                  icon: Wallet,
                  title: "No custodiamos dinero",
                  text: "El capital se entrega directamente entre inversionista y propietario. HÁBITAT CAPITAL cobra únicamente por su gestión.",
                },
                {
                  icon: ShieldCheck,
                  title: "Evaluación antes de publicar",
                  text: "Ningún inmueble se presenta como verificado solo por haber cargado documentos. Cada revisión queda registrada.",
                },
                {
                  icon: Lock,
                  title: "Datos protegidos",
                  text: "Acceso por roles, documentos en almacenamiento privado y registro de actividad, conforme a la LOPDP.",
                },
              ].map((p) => (
                <div key={p.title}>
                  <p.icon className="h-7 w-7 text-gold-600" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-xl font-semibold text-navy-900">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Anticresis */}
        <section id="anticresis" className="scroll-mt-20 bg-sand-100 py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <Scale className="h-8 w-8 text-navy-700" aria-hidden="true" />
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-navy-900">¿Qué es la anticresis?</h2>
            </div>
            <div className="space-y-4 leading-relaxed text-ink">
              <p>
                La anticresis es un contrato previsto en el Código Civil ecuatoriano por el cual se entrega un inmueble a
                quien aporta el capital, para que este se pague con los frutos del bien, como el uso o la renta.
              </p>
              <p>
                En la práctica, el inversionista entrega un capital al propietario y, a cambio, usa el inmueble durante
                el plazo acordado. Al terminar, el propietario devuelve el capital y recupera el uso de su propiedad, según
                lo pactado en la escritura.
              </p>
              <p className="text-sm text-muted">
                Las condiciones de cada operación se establecen en el contrato, deben otorgarse ante notario y requieren
                asesoría legal. Esta información es general y no constituye asesoría jurídica.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
