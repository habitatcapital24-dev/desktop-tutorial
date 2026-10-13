import { z } from "zod";

export const PRIVACY_POLICY_VERSION = "2026-10-borrador";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Ingrese un correo electrónico válido." }).max(254));

export const passwordSchema = z
  .string()
  .min(10, { error: "La contraseña debe tener al menos 10 caracteres." })
  .max(72, { error: "La contraseña no puede superar los 72 caracteres." })
  .regex(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/, { error: "La contraseña debe incluir al menos una letra." })
  .regex(/\d/, { error: "La contraseña debe incluir al menos un número." });

// Teléfono ecuatoriano: celular 09XXXXXXXX, fijo 0[2-7]XXXXXXX o formato +593.
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^(\+593\d{8,9}|0\d{8,9})$/, { error: "Ingrese un teléfono válido, p. ej. 0991234567." }),
  );

export const registerSchema = z
  .object({
    kind: z.enum(["propietario", "inversionista"], { error: "Seleccione el tipo de cuenta." }),
    fullName: z
      .string()
      .trim()
      .min(3, { error: "Ingrese su nombre completo." })
      .max(200, { error: "El nombre es demasiado largo." }),
    email,
    phone: phoneSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
    acceptsPrivacy: z.literal(true, {
      error: "Debe aceptar el aviso de privacidad y los términos de uso para continuar.",
    }),
    acceptsMarketing: z.boolean(),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    error: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Ingrese su contraseña." }).max(72),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password: passwordSchema, passwordConfirm: z.string() })
  .refine((d) => d.password === d.passwordConfirm, {
    error: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });

export type FieldErrors = Record<string, string>;

/** Convierte los errores de Zod en un mensaje por campo. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
