/**
 * Lectura centralizada de variables de entorno públicas.
 * Ninguna clave secreta se lee en este archivo.
 */
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
};

export function isSupabaseConfigured() {
  return env.supabaseUrl.startsWith("https://") || env.supabaseUrl.startsWith("http://")
    ? env.supabaseKey.length > 20
    : false;
}
