import type { Metadata } from "next";
import { Bell, FilePlus2, FolderOpen } from "lucide-react";
import { CaseProgress } from "@/components/case-progress";
import { PageHeader } from "@/components/layout/portal-shell";
import { Alert } from "@/components/ui/alert";
import { CaseStatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { CASE_STATUS_DISCLAIMER, CASE_STATUS_INFO, isCaseStatus, propertyTypeLabel } from "@/lib/domain/case-status";
import { formatDate, formatDateTime, formatUSD } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis solicitudes" };

interface CaseRow {
  id: string;
  code: string;
  status: string;
  received_at: string;
  applications: { requested_amount: string | null; desired_term_months: number | null } | null;
  properties: { property_type: string | null; city: string | null; sector: string | null } | null;
}

export default async function OwnerHome() {
  const user = await requireUser("propietario");
  const supabase = await createClient();

  // RLS garantiza que solo se devuelven los registros de este propietario.
  const [{ data: cases }, { data: drafts }, { data: notifications }] = await Promise.all([
    supabase
      .from("case_files")
      .select("id, code, status, received_at, applications(requested_amount, desired_term_months), properties(property_type, city, sector)")
      .order("received_at", { ascending: false })
      .returns<CaseRow[]>(),
    supabase.from("applications").select("id, updated_at, requested_amount").eq("status", "borrador").order("updated_at", { ascending: false }),
    supabase.from("notifications").select("id, title, body, created_at, read_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const firstName = user.fullName.split(" ")[0] || "";

  return (
    <>
      <PageHeader
        eyebrow="Portal de propietarios"
        title={`Bienvenido${firstName ? `, ${firstName}` : ""}`}
        description="Consulte aquí el estado de sus solicitudes de anticresis."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Mis expedientes" description="Solicitudes enviadas a HÁBITAT CAPITAL." />
            {cases && cases.length > 0 ? (
              <ul className="divide-y divide-line">
                {cases.map((c) => {
                  const status = isCaseStatus(c.status) ? c.status : null;
                  return (
                    <li key={c.id} className="space-y-4 px-5 py-5 sm:px-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-sm font-semibold text-navy-900">{c.code}</p>
                          <p className="mt-0.5 text-sm text-muted">
                            {[propertyTypeLabel(c.properties?.property_type), c.properties?.sector, c.properties?.city].filter(Boolean).join(" · ") || "Inmueble"}
                            {" · "}Recibido el {formatDate(c.received_at)}
                          </p>
                        </div>
                        <CaseStatusBadge status={c.status} />
                      </div>
                      {status && (
                        <>
                          <CaseProgress status={status} />
                          <p className="text-sm text-ink">{CASE_STATUS_INFO[status].ownerDescription}</p>
                        </>
                      )}
                      <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
                        <div>
                          <dt className="inline text-muted">Monto solicitado: </dt>
                          <dd className="inline font-semibold">{formatUSD(c.applications?.requested_amount)}</dd>
                        </div>
                        <div>
                          <dt className="inline text-muted">Plazo: </dt>
                          <dd className="inline font-semibold">
                            {c.applications?.desired_term_months ? `${c.applications.desired_term_months} meses` : "—"}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={FolderOpen} title="Aún no tiene expedientes">
                Cuando envíe su solicitud, aquí verá el número de expediente y su avance.
              </EmptyState>
            )}
          </Card>

          {drafts && drafts.length > 0 && (
            <Card>
              <CardHeader title="Borradores guardados" description="Solicitudes que aún no ha enviado." />
              <ul className="divide-y divide-line">
                {drafts.map((d) => (
                  <li key={d.id} className="flex justify-between px-5 py-3 text-sm sm:px-6">
                    <span>Borrador · {formatUSD(d.requested_amount)}</span>
                    <span className="text-muted">Actualizado {formatDate(d.updated_at)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Alert tone="info">{CASE_STATUS_DISCLAIMER}</Alert>
        </div>

        <div className="space-y-6">
          <section className="rounded-[var(--radius-card)] bg-navy-900 text-white shadow-[var(--shadow-card)]">
            <div className="px-5 py-5 sm:px-6">
              <FilePlus2 className="h-7 w-7 text-gold-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-xl font-semibold">Nueva solicitud</h2>
              <p className="mt-2 text-sm text-navy-100/80">
                El formulario en línea con carga de documentos estará disponible en la próxima fase. Mientras tanto,
                nuestro equipo puede registrar su solicitud.
              </p>
              <p className="mt-4 inline-block rounded bg-white/10 px-2 py-1 text-xs uppercase tracking-wide text-gold-400">
                Próximamente
              </p>
            </div>
          </section>

          <Card>
            <CardHeader title="Notificaciones" />
            {notifications && notifications.length > 0 ? (
              <ul className="divide-y divide-line">
                {notifications.map((n) => (
                  <li key={n.id} className="px-5 py-4 text-sm sm:px-6">
                    <p className={`font-semibold ${n.read_at ? "text-muted" : "text-navy-900"}`}>{n.title}</p>
                    {n.body && <p className="mt-1 text-muted">{n.body}</p>}
                    <p className="mt-1 text-xs text-muted">{formatDateTime(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Bell} title="Sin notificaciones" />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
