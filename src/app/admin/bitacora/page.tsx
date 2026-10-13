import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Bitácora de auditoría" };

const ACTIONS: Record<string, string> = { INSERT: "Creación", UPDATE: "Modificación", DELETE: "Eliminación" };

const TABLES: Record<string, string> = {
  profiles: "Perfil",
  user_roles: "Rol de usuario",
  owners: "Propietario",
  investors: "Inversionista",
  properties: "Inmueble",
  property_private_details: "Datos privados del inmueble",
  applications: "Solicitud",
  case_files: "Expediente",
  case_notes: "Nota interna",
  documents: "Documento",
  evaluations: "Evaluación",
  evaluation_items: "Punto de verificación",
  opportunities: "Oportunidad",
  investor_interests: "Interés",
  operations: "Operación",
  powers_of_attorney: "Poder",
  commissions: "Comisión",
  commission_movements: "Factura / cobro",
  tasks: "Tarea",
  consents: "Consentimiento",
  data_subject_requests: "Solicitud de datos personales",
};

export default async function AuditPage() {
  await requireStaff("audit.read");
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id, occurred_at, actor_id, action, table_name, record_id, changed_fields, metadata")
    .order("id", { ascending: false })
    .limit(150);

  const actorIds = [...new Set((logs ?? []).map((l) => l.actor_id).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds)
    : { data: [] };
  const actorName = new Map((actors ?? []).map((a) => [a.id, a.full_name || a.email]));

  return (
    <>
      <PageHeader
        eyebrow="Seguridad"
        title="Bitácora de auditoría"
        description="Registro de cambios relevantes. Solo se guardan los nombres de los campos modificados, nunca contenidos de documentos ni contraseñas."
      />
      <Card>
        {logs && logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-sand-50 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Fecha</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Usuario</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Acción</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Registro</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Campos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((l) => (
                  <tr key={l.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDateTime(l.occurred_at)}</td>
                    <td className="px-5 py-3">
                      {l.actor_id ? actorName.get(l.actor_id) ?? <span className="font-mono text-xs">{l.actor_id.slice(0, 8)}</span> : <span className="text-muted">Sistema</span>}
                    </td>
                    <td className="px-5 py-3">{ACTIONS[l.action] ?? l.action}</td>
                    <td className="px-5 py-3">
                      {TABLES[l.table_name] ?? l.table_name}
                      {l.record_id && <span className="block font-mono text-[0.7rem] text-muted">{String(l.record_id).slice(0, 8)}</span>}
                    </td>
                    <td className="px-5 py-3 text-xs text-muted">
                      {(l.changed_fields as string[]).join(", ") || "—"}
                      {l.metadata && Object.keys(l.metadata).length > 0 && (
                        <code className="mt-1 block break-all text-[0.7rem] text-navy-700">{JSON.stringify(l.metadata)}</code>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={ScrollText} title="Sin registros todavía" />
        )}
      </Card>
    </>
  );
}
