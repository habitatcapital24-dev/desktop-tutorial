import { NextResponse } from "next/server";
import { env, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Cierre de sesión (solo POST, para evitar cierres por enlaces de terceros). */
export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/", env.siteUrl), { status: 303 });
}
