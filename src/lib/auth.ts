import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Permission, UserKind } from "@/lib/domain/roles";
import { homePathFor } from "@/lib/domain/roles";

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  kind: UserKind;
  isActive: boolean;
  roles: { code: string; name: string }[];
  permissions: Set<Permission>;
}

/**
 * Capa de acceso a datos de sesión. Valida el token con Supabase en el
 * servidor (no confía en datos del navegador) y carga perfil y permisos.
 * Se memoriza por solicitud.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Las páginas privadas siempre se generan por solicitud, nunca en caché.
  await connection();
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const [{ data: profile }, { data: perms }, { data: roleRows }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, phone, kind, is_active").eq("id", userId).maybeSingle(),
    supabase.rpc("my_permissions"),
    supabase.from("user_roles").select("roles(code, name)").eq("user_id", userId),
  ]);

  if (!profile) return null;

  const roles = (roleRows ?? [])
    .map((r) => r.roles as unknown as { code: string; name: string } | null)
    .filter((r): r is { code: string; name: string } => Boolean(r));

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone,
    kind: profile.kind as UserKind,
    isActive: profile.is_active,
    roles,
    permissions: new Set(((perms as string[] | null) ?? []) as Permission[]),
  };
});

/** Exige sesión activa. Opcionalmente exige un tipo de cuenta. */
export async function requireUser(kind?: UserKind): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar");
  if (!user.isActive) redirect("/cuenta-desactivada");
  if (kind && user.kind !== kind) redirect(homePathFor(user.kind));
  return user;
}

/** Exige ser miembro del equipo interno y, opcionalmente, un permiso. */
export async function requireStaff(permission?: Permission): Promise<CurrentUser> {
  const user = await requireUser("interno");
  if (user.roles.length === 0) redirect("/panel");
  if (permission && !user.permissions.has(permission)) redirect("/admin?sin-permiso=1");
  return user;
}

export function can(user: CurrentUser, permission: Permission) {
  return user.permissions.has(permission);
}
