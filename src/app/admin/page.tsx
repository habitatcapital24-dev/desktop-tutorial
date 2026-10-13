import type { Metadata } from "next";
import Link from "next/link";
import {
  Briefcase,
  ClipboardCheck,
  Coins,
  FileWarning,
  FolderOpen,
  Handshake,
  ListChecks,
  ScrollText,
  UserCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/portal-shell";
import { Alert } from "@/components/ui/alert";
import { CaseStatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat";
import { can, requireStaff } from "@/lib/auth";
import { CASE_STATUSES, CASE_STATUS_INFO } from "@/lib/domain/case-status";
import { formatDate, formatInteger, formatUSD } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Panel administrativo" };

type Metrics = Partial<Record<string, number | null>> & { cases_by_status?: Record<string, number> | null };

interface RecentCase {
  id: string;
  code: string;
  status: string;
  received_at: string;
  owners: { full_name: string } | null;
  properties: { city: string | null; property_type: string | null } | null;
  applications: { requested_amount: string | null } | null;
}

const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : formatInteger(Number(v)));

export default async function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireStaff();
  const { "sin-permiso": noPermission } = await searchParams;
  const supabase = await createClient();

  const [{ data: metricsData }, { data: recent }] = await Promise.all([
    supabase.rpc("dashboard_metrics"),
    supabase
      .from("case_files")
      .select("id, code, status, received_at, owners(full_name), properties(city, property_type), applications(requested_amount)")
      .order("received_at", { ascending: false })
      .limit(8)
      .returns<RecentCase[]>(),
  ]);
  const m = (metricsData ?? {}) as Metrics;
  const byStatus = m.cases_by_status ?? null;
  const maxCount = byStatus ? Math.max(1, ...Object.values(byStatus)) : 1;

  return (
    <>
      <PageHeader
        eyebrow="Centro operativo"
        title="Panel administrativo"
        description={`Hola, ${user.fullName || user.email}. Este es el estado general de las operaciones.`}
      />

      {noPermission && (
        <div className="mb-6">
          <Alert tone="warning">No tiene permiso para acceder a esa sección.</Alert>
        </div>
      )}

      <section aria-label="Indicadores de expedientes" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Propietarios registrados" value={n(m.owners_total)} icon={Users} />
        <StatCard label="Solicitudes recibidas" value={n(m.cases_total)} hint={m.applications_draft != null ? `${n(m.applications_draft)} borradores sin enviar` : undefined} icon={FolderOpen} />
        <StatCard label="Pendientes de documentación" value={n(m.cases_pending_docs)} icon={FileWarning} />
        <StatCard label="Propiedades en evaluación" value={n(m.cases_in_evaluation)} icon={ClipboardCheck} />
      </section>

      <section aria-label="Indicadores comerciales" className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Inversionistas registrados" value={n(m.investors_total)} hint={m.investors_in_review != null ? `${n(m.investors_in_review)} en revisión` : undefined} icon={Users} />
        <StatCard label="Inversionistas aprobados" value={n(m.investors_approved)} icon={UserCheck} />
        <StatCard label="Oportunidades publicadas" value={n(m.opportunities_published)} hint={m.interests_total != null ? `${n(m.interests_total)} intereses activos` : undefined} icon={Handshake} accent />
        <StatCard label="Mis tareas pendientes" value={n(m.my_open_tasks)} hint={m.team_open_tasks != null ? `${n(m.team_open_tasks)} del equipo` : undefined} icon={ListChecks} />
      </section>

      <section aria-label="Indicadores de operaciones" className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="En negociación" value={n(m.operations_negotiation)} icon={Briefcase} />
        <StatCard label="En formalización" value={n(m.operations_formalization)} icon={ScrollText} />
        <StatCard label="Operaciones concluidas" value={n(m.operations_concluded)} icon={UserCheck} />
        <StatCard
          label="Comisiones acordadas o facturadas"
          value={m.commissions_generated != null ? formatUSD(m.commissions_generated) : "—"}
          hint={m.commissions_pending != null ? `Pendiente de cobro: ${formatUSD(m.commissions_pending)}` : undefined}
          icon={Coins}
          accent
        />
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Expedientes recientes" description="Últimas solicitudes recibidas." />
          {recent && recent.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-sand-50 text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Expediente</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Propietario</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Ciudad</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">Monto</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((c) => (
                    <tr key={c.id} className="hover:bg-sand-50">
                      <td className="px-5 py-3">
                        <span className="whitespace-nowrap font-mono font-semibold text-navy-900">{c.code}</span>
                        <span className="block text-xs text-muted">{formatDate(c.received_at)}</span>
                      </td>
                      <td className="px-5 py-3">{c.owners?.full_name ?? <span className="text-muted">Restringido</span>}</td>
                      <td className="px-5 py-3">{c.properties?.city ?? "—"}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{formatUSD(c.applications?.requested_amount)}</td>
                      <td className="px-5 py-3"><CaseStatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={FolderOpen} title="Sin expedientes todavía">
              Los expedientes aparecerán aquí cuando los propietarios envíen sus solicitudes.
            </EmptyState>
          )}
        </Card>

        <Card>
          <CardHeader title="Expedientes por estado" />
          {byStatus ? (
            <ul className="space-y-2.5 px-5 py-5 sm:px-6">
              {CASE_STATUSES.map((s) => {
                const count = byStatus[s] ?? 0;
                return (
                  <li key={s} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                    <span className="truncate text-ink">{CASE_STATUS_INFO[s].label}</span>
                    <span className="tabular-nums font-semibold text-navy-900">{count}</span>
                    <span className="col-span-2 h-1.5 rounded-full bg-sand-100" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-navy-700"
                        style={{ width: `${(count / maxCount) * 100}%` }}
                      />
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={ClipboardCheck} title="Sin permiso para este indicador" />
          )}
        </Card>
      </div>

      {can(user, "users.manage") && (
        <p className="mt-8 text-sm text-muted">
          Para habilitar a un nuevo miembro del equipo, vaya a{" "}
          <Link href="/admin/equipo" className="font-semibold text-navy-700 hover:underline">Equipo y permisos</Link>.
        </p>
      )}
    </>
  );
}
