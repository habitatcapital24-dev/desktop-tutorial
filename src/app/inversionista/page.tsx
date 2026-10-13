import type { Metadata } from "next";
import { Clock, Handshake, Lock, ShieldCheck, XCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/portal-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { propertyTypeLabel } from "@/lib/domain/case-status";
import { formatUSD } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Portal de inversionistas" };

const STATUS = {
  perfil_incompleto: {
    tone: "warning" as const,
    label: "Perfil incompleto",
    icon: Clock,
    text: "Complete su perfil de inversión para que nuestro equipo pueda revisarlo. El formulario estará disponible en la próxima fase; mientras tanto, un asesor puede contactarle.",
  },
  en_revision: {
    tone: "progress" as const,
    label: "En revisión",
    icon: Clock,
    text: "Nuestro equipo está revisando su perfil. Le notificaremos cuando tenga acceso a las oportunidades.",
  },
  aprobado: {
    tone: "success" as const,
    label: "Aprobado",
    icon: ShieldCheck,
    text: "Su perfil está aprobado. Puede consultar las oportunidades evaluadas por HÁBITAT CAPITAL.",
  },
  rechazado: {
    tone: "danger" as const,
    label: "No aprobado",
    icon: XCircle,
    text: "Por ahora su perfil no fue aprobado. Comuníquese con nosotros si desea más información.",
  },
  suspendido: {
    tone: "neutral" as const,
    label: "Suspendido",
    icon: Lock,
    text: "Su acceso a oportunidades está suspendido temporalmente.",
  },
};

export default async function InvestorHome() {
  const user = await requireUser("inversionista");
  const supabase = await createClient();

  const { data: investor } = await supabase.from("investors").select("status").eq("profile_id", user.id).maybeSingle();
  const status = (investor?.status ?? "perfil_incompleto") as keyof typeof STATUS;
  const info = STATUS[status];

  // RLS: solo devuelve oportunidades PUBLICADAS y solo a inversionistas APROBADOS.
  const { data: opportunities } =
    status === "aprobado"
      ? await supabase
          .from("opportunities")
          .select("id, code, title, city, sector, property_type, requested_capital, estimated_value, proposed_term_months")
          .eq("status", "publicada")
          .order("published_at", { ascending: false })
      : { data: [] };

  return (
    <>
      <PageHeader
        eyebrow="Portal de inversionistas"
        title="Oportunidades evaluadas"
        description="Acceda a oportunidades inmobiliarias revisadas por el equipo de HÁBITAT CAPITAL."
      />

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-navy-900">Estado de su perfil</h2>
              <Badge tone={info.tone}>{info.label}</Badge>
            </div>
            <info.icon className="mt-5 h-8 w-8 text-gold-600" aria-hidden="true" />
            <p className="mt-3 text-sm leading-relaxed text-ink">{info.text}</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Oportunidades disponibles" />
          {status !== "aprobado" ? (
            <EmptyState icon={Lock} title="Acceso restringido">
              Las oportunidades se muestran únicamente a inversionistas con perfil aprobado.
            </EmptyState>
          ) : opportunities && opportunities.length > 0 ? (
            <ul className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              {opportunities.map((o) => (
                <li key={o.id} className="rounded-xl border border-line p-5">
                  <p className="font-mono text-xs text-gold-700">{o.code}</p>
                  <p className="mt-1 font-semibold text-navy-900">{o.title}</p>
                  <p className="text-sm text-muted">{[propertyTypeLabel(o.property_type), o.sector, o.city].filter(Boolean).join(" · ")}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <dt className="text-muted">Capital solicitado</dt>
                    <dd className="text-right font-semibold">{formatUSD(o.requested_capital)}</dd>
                    <dt className="text-muted">Valor estimado</dt>
                    <dd className="text-right font-semibold">{formatUSD(o.estimated_value)}</dd>
                    <dt className="text-muted">Plazo propuesto</dt>
                    <dd className="text-right font-semibold">{o.proposed_term_months ? `${o.proposed_term_months} meses` : "—"}</dd>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Handshake} title="No hay oportunidades publicadas por ahora">
              Le notificaremos cuando existan nuevas oportunidades.
            </EmptyState>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Alert tone="info" title="Información importante">
          La información de las oportunidades es preliminar. Registrar interés no constituye una inversión, reserva de
          capital, compromiso contractual ni garantía de rentabilidad. La participación está sujeta a evaluación,
          negociación, revisión jurídica y formalización ante notario. HÁBITAT CAPITAL no recibe ni custodia el capital:
          este se entrega directamente al propietario.
        </Alert>
      </div>
    </>
  );
}
