/**
 * Evita redirecciones abiertas: solo se aceptan rutas internas.
 */
export function safeInternalPath(value: unknown, fallback = "/panel") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(value) || value.includes("://")) return fallback;
  return value;
}
