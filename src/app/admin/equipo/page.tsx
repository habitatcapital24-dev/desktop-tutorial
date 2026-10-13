import type { Metadata } from "next";
import { Check, UserX } from "lucide-react";
import { PageHeader } from "@/components/layout/portal-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { removeRole, setActive } from "./actions";
import { AssignRoleForm } from "./assign-form";

export const metadata: Metadata = { title: "Equipo y permisos" };

interface Member {
  id: string;
  full_name: string;
  email: string;
  kind: string;
  is_active: boolean;
  user_roles: { role_id: number; roles: { code: string; name: string } | null }[];
}

export default async function TeamPage() {
  const me = await requireStaff("users.manage");
  const supabase = await createClient();

  const [{ data: members }, { data: roles }, { data: permissions }, { data: matrix }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, kind, is_active, user_roles!user_roles_user_id_fkey(role_id, roles(code, name))")
      .in("kind", ["interno", "sin_asignar"])
      .order("full_name")
      .returns<Member[]>(),
    supabase.from("roles").select("id, code, name").order("id"),
    supabase.from("permissions").select("code, description").order("code"),
    supabase.from("role_permissions").select("role_id, permission_code"),
  ]);

  const granted = new Set((matrix ?? []).map((m) => `${m.role_id}:${m.permission_code}`));

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Equipo y permisos"
        description="Asigne roles al equipo interno. Cada rol determina qué información puede ver y modificar."
      />

      <div className="space-y-6">
        <Card>
          <CardHeader title="Asignar un rol" description="La persona debe tener una cuenta creada (invitación desde Supabase)." />
          <CardBody>
            <AssignRoleForm />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Miembros del equipo" />
          {members && members.length > 0 ? (
            <ul className="divide-y divide-line">
              {members.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">
                      {m.full_name || "Sin nombre"} {!m.is_active && <Badge tone="danger">Desactivado</Badge>}
                    </p>
                    <p className="text-sm text-muted">{m.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.user_roles.length === 0 && <Badge tone="warning">Sin rol: no puede acceder al panel</Badge>}
                      {m.user_roles.map((ur) => (
                        <form key={ur.role_id} action={removeRole} className="inline-flex">
                          <input type="hidden" name="userId" value={m.id} />
                          <input type="hidden" name="roleId" value={ur.role_id} />
                          <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 py-1 pl-3 pr-1 text-xs font-semibold text-navy-800 ring-1 ring-navy-100">
                            {ur.roles?.name}
                            <button type="submit" className="rounded-full px-1.5 text-navy-500 hover:bg-navy-100 hover:text-red-700" aria-label={`Quitar rol ${ur.roles?.name}`} title="Quitar rol">
                              ×
                            </button>
                          </span>
                        </form>
                      ))}
                    </div>
                  </div>
                  {m.id !== me.id && (
                    <form action={setActive}>
                      <input type="hidden" name="userId" value={m.id} />
                      <input type="hidden" name="active" value={String(!m.is_active)} />
                      <button type="submit" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline">
                        <UserX className="h-4 w-4" aria-hidden="true" />
                        {m.is_active ? "Desactivar cuenta" : "Reactivar cuenta"}
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={UserX} title="Sin miembros" />
          )}
        </Card>

        <Card>
          <CardHeader title="Matriz de permisos" description="Permisos asignados a cada rol. Se aplican en la base de datos." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-sand-50 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 text-left font-semibold">Permiso</th>
                  {roles?.map((r) => (
                    <th key={r.id} scope="col" className="px-3 py-3 text-center font-semibold">{r.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {permissions?.map((p) => (
                  <tr key={p.code}>
                    <th scope="row" className="px-5 py-2.5 text-left font-normal">
                      <span className="block text-ink">{p.description}</span>
                      <span className="font-mono text-[0.7rem] text-muted">{p.code}</span>
                    </th>
                    {roles?.map((r) => (
                      <td key={r.id} className="px-3 py-2.5 text-center">
                        {granted.has(`${r.id}:${p.code}`) ? (
                          <Check className="mx-auto h-4 w-4 text-gold-600" aria-label="Sí" />
                        ) : (
                          <span className="text-line" aria-label="No">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Alert tone="info">
          No es posible retirar el último administrador general. Las cuentas de propietarios e inversionistas no pueden
          recibir roles internos, para mantener separados los datos de clientes y del equipo.
        </Alert>
      </div>
    </>
  );
}
