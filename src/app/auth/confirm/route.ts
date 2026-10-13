import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { env, isSupabaseConfigured } from "@/lib/env";
import { safeInternalPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Destino de los enlaces enviados por correo (confirmación de cuenta y
 * recuperación de contraseña). Admite el flujo PKCE (?code=) y el de
 * token_hash recomendado para plantillas personalizadas.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeInternalPath(searchParams.get("next"));
  const fail = NextResponse.redirect(new URL("/ingresar?enlace=invalido", env.siteUrl));

  if (!isSupabaseConfigured()) return fail;
  const supabase = await createClient();

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? fail : NextResponse.redirect(new URL(next, env.siteUrl));
  }

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(type === "recovery" ? "/restablecer" : next, env.siteUrl));
    }
  }
  return fail;
}
