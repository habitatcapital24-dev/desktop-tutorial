"use server";

import { redirect } from "next/navigation";
import { env, isSupabaseConfigured } from "@/lib/env";
import { safeInternalPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import {
  PRIVACY_POLICY_VERSION,
  fieldErrors,
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
  type FieldErrors,
} from "@/lib/validation/auth";

export interface FormState {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
  values?: Record<string, string>;
}

const NOT_CONFIGURED: FormState = {
  message: "La plataforma aún no está conectada a Supabase. Revise la configuración (.env.local).",
};

function text(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Mensaje genérico: no revela si el correo existe.
    const unconfirmed = error.code === "email_not_confirmed";
    return {
      message: unconfirmed
        ? "Debe confirmar su correo electrónico. Revise su bandeja de entrada."
        : "Correo o contraseña incorrectos.",
      values,
    };
  }
  redirect(safeInternalPath(text(formData, "siguiente")));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const values = {
    kind: text(formData, "kind"),
    fullName: text(formData, "fullName"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
  };
  const parsed = registerSchema.safeParse({
    ...values,
    password: text(formData, "password"),
    passwordConfirm: text(formData, "passwordConfirm"),
    acceptsPrivacy: formData.get("acceptsPrivacy") === "on",
    acceptsMarketing: formData.get("acceptsMarketing") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      emailRedirectTo: `${env.siteUrl}/auth/confirm?next=/panel`,
      // La base de datos solo acepta 'propietario' o 'inversionista' como tipo.
      data: {
        kind: d.kind,
        full_name: d.fullName,
        phone: d.phone,
        privacy_version: PRIVACY_POLICY_VERSION,
        accepts_marketing: d.acceptsMarketing,
      },
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { errors: { password: "La contraseña no cumple los requisitos de seguridad." }, values };
    }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { message: "Demasiados intentos. Espere unos minutos e intente de nuevo.", values };
    }
    return { message: "No fue posible crear la cuenta. Intente nuevamente más tarde.", values };
  }

  // Mismo mensaje exista o no la cuenta, para no revelar correos registrados.
  return {
    ok: true,
    message: `Le enviamos un correo a ${d.email}. Abra el enlace para confirmar su cuenta.`,
  };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const values = { email: text(formData, "email") };
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env.siteUrl}/auth/confirm?next=/restablecer`,
  });
  return {
    ok: true,
    message: "Si el correo está registrado, recibirá un enlace para crear una nueva contraseña.",
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const parsed = resetSchema.safeParse({
    password: text(formData, "password"),
    passwordConfirm: text(formData, "passwordConfirm"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return { message: "El enlace expiró. Solicite uno nuevo desde «¿Olvidó su contraseña?»." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      message:
        error.code === "same_password"
          ? "La nueva contraseña debe ser diferente de la anterior."
          : "No fue posible actualizar la contraseña. Intente de nuevo.",
    };
  }
  redirect("/panel?clave-actualizada=1");
}
