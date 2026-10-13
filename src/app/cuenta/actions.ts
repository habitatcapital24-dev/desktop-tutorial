"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { phoneSchema } from "@/lib/validation/auth";

export interface AccountState {
  ok?: boolean;
  message?: string;
}

const profileSchema = z.object({
  fullName: z.string().trim().min(3, { error: "Ingrese su nombre completo." }).max(200),
  phone: phoneSchema,
});

export async function updateProfile(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName"), phone: formData.get("phone") });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);
  if (error) return { message: "No fue posible guardar los cambios." };
  revalidatePath("/cuenta");
  return { ok: true, message: "Datos actualizados." };
}

const dsrSchema = z.object({
  requestType: z.enum(["acceso", "rectificacion", "eliminacion", "oposicion", "portabilidad", "suspension"], {
    error: "Seleccione el tipo de solicitud.",
  }),
  details: z.string().trim().max(4000).optional(),
});

/** Solicitud de derechos del titular de datos (LOPDP). */
export async function createDataRequest(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  const parsed = dsrSchema.safeParse({
    requestType: formData.get("requestType"),
    details: formData.get("details") || undefined,
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.from("data_subject_requests").insert({
    user_id: user.id,
    request_type: parsed.data.requestType,
    details: parsed.data.details ?? null,
  });
  if (error) return { message: "No fue posible registrar la solicitud." };
  revalidatePath("/cuenta");
  return { ok: true, message: "Solicitud registrada. Le responderemos dentro del plazo legal." };
}
