"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { INTERNAL_ROLES } from "@/lib/domain/roles";
import { createClient } from "@/lib/supabase/server";

export interface TeamState {
  ok?: boolean;
  message?: string;
}

const roleCodes = INTERNAL_ROLES.map((r) => r.code) as [string, ...string[]];

const assignSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Correo inválido." })),
  role: z.enum(roleCodes, { error: "Seleccione un rol." }),
});

/** Asigna un rol interno. La base de datos vuelve a validar el permiso (RLS). */
export async function assignRole(_prev: TeamState, formData: FormData): Promise<TeamState> {
  await requireStaff("users.manage");
  const parsed = assignSchema.safeParse({ email: formData.get("email"), role: formData.get("role") });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, kind")
    .eq("email", parsed.data.email)
    .maybeSingle();
  if (!profile) {
    return { message: "No existe una cuenta con ese correo. Invítela primero desde Supabase (Authentication → Users)." };
  }
  if (profile.kind === "propietario" || profile.kind === "inversionista") {
    return { message: "Esa cuenta pertenece a un propietario o inversionista. Use un correo distinto para el equipo." };
  }

  const { data: role } = await supabase.from("roles").select("id").eq("code", parsed.data.role).single();
  const { error } = await supabase.from("user_roles").insert({ user_id: profile.id, role_id: role?.id });
  if (error) {
    return { message: error.code === "23505" ? "La persona ya tiene ese rol." : "No fue posible asignar el rol." };
  }
  revalidatePath("/admin/equipo");
  return { ok: true, message: "Rol asignado correctamente." };
}

export async function removeRole(formData: FormData) {
  await requireStaff("users.manage");
  const userId = z.uuid().parse(formData.get("userId"));
  const roleId = z.coerce.number().int().positive().parse(formData.get("roleId"));
  const supabase = await createClient();
  await supabase.from("user_roles").delete().eq("user_id", userId).eq("role_id", roleId);
  revalidatePath("/admin/equipo");
}

export async function setActive(formData: FormData) {
  await requireStaff("users.manage");
  const userId = z.uuid().parse(formData.get("userId"));
  const active = formData.get("active") === "true";
  const supabase = await createClient();
  await supabase.rpc("admin_set_user_active", { p_user: userId, p_active: active });
  revalidatePath("/admin/equipo");
}
