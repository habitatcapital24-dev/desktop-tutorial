import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { PageHeader, PortalShell } from "@/components/layout/portal-shell";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { portalConfig } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { DataRequestForm, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Mi cuenta" };

const CONSENT_LABEL: Record<string, string> = {
  aviso_privacidad: "Aviso de privacidad",
  terminos_uso: "Términos de uso",
  comunicaciones_comerciales: "Comunicaciones comerciales",
};

const DSR_LABEL: Record<string, string> = {
  acceso: "Acceso",
  rectificacion: "Rectificación",
  eliminacion: "Eliminación",
  oposicion: "Oposición",
  portabilidad: "Portabilidad",
  suspension: "Suspensión",
};

const DSR_STATUS: Record<string, { label: string; tone: "info" | "progress" | "success" | "danger" }> = {
  recibida: { label: "Recibida", tone: "info" },
  en_proceso: { label: "En proceso", tone: "progress" },
  atendida: { label: "Atendida", tone: "success" },
  rechazada: { label: "Rechazada", tone: "danger" },
};

export default async function AccountPage() {
  const user = await requireUser();
  if (user.kind === "sin_asignar" || (user.kind === "interno" && user.roles.length === 0)) {
    // Cuentas sin habilitar no tienen portal.
    redirect("/panel");
  }
  const supabase = await createClient();
  const [{ data: consents }, { data: requests }] = await Promise.all([
    supabase.from("consents").select("id, consent_type, policy_version, granted, created_at").order("created_at", { ascending: false }),
    supabase.from("data_subject_requests").select("id, request_type, status, due_date, created_at, response").order("created_at", { ascending: false }),
  ]);
  const cfg = portalConfig(user);

  return (
    <PortalShell portalName={cfg.portalName} homeHref={cfg.homeHref} userName={user.fullName || user.email} userDetail={cfg.userDetail} nav={cfg.nav}>
      <PageHeader eyebrow="Mi cuenta" title="Datos y privacidad" description={user.email} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Datos de contacto" />
          <CardBody>
            <ProfileForm fullName={user.fullName} phone={user.phone ?? ""} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Seguridad" />
          <CardBody className="space-y-4">
            <p className="text-sm text-muted">Puede cambiar su contraseña en cualquier momento.</p>
            <Link href="/restablecer" className={buttonClass("outline")}>
              <KeyRound className="h-4 w-4" aria-hidden="true" /> Cambiar contraseña
            </Link>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Consentimientos otorgados" />
          {consents && consents.length > 0 ? (
            <ul className="divide-y divide-line text-sm">
              {consents.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                  <span>
                    {CONSENT_LABEL[c.consent_type] ?? c.consent_type}
                    <span className="block text-xs text-muted">Versión {c.policy_version} · {formatDateTime(c.created_at)}</span>
                  </span>
                  <Badge tone={c.granted ? "success" : "neutral"}>{c.granted ? "Aceptado" : "No aceptado"}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <CardBody><p className="text-sm text-muted">Sin registros.</p></CardBody>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Mis derechos sobre mis datos"
            description="Ejerza sus derechos de acceso, rectificación, eliminación, oposición, portabilidad o suspensión (LOPDP)."
          />
          <CardBody className="space-y-6">
            <DataRequestForm />
            {requests && requests.length > 0 && (
              <ul className="divide-y divide-line rounded-lg border border-line text-sm">
                {requests.map((r) => (
                  <li key={r.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{DSR_LABEL[r.request_type] ?? r.request_type}</span>
                      <Badge tone={DSR_STATUS[r.status]?.tone ?? "info"}>{DSR_STATUS[r.status]?.label ?? r.status}</Badge>
                    </div>
                    <p className="text-xs text-muted">Enviada {formatDate(r.created_at)} · Plazo de respuesta {formatDate(r.due_date)}</p>
                    {r.response && <p className="mt-2">{r.response}</p>}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </PortalShell>
  );
}
