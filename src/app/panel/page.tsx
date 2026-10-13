import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth";
import { homePathFor } from "@/lib/domain/roles";

export const metadata: Metadata = { title: "Panel" };

/** Redirige a cada usuario a su portal según el tipo de cuenta. */
export default async function PanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar");
  if (!user.isActive) redirect("/cuenta-desactivada");
  if (user.kind === "interno" && user.roles.length > 0) redirect("/admin");
  if (user.kind === "propietario" || user.kind === "inversionista") redirect(homePathFor(user.kind));

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
      <Logo />
      <Clock className="mt-10 h-10 w-10 text-gold-600" aria-hidden="true" />
      <h1 className="mt-4 font-display text-2xl font-semibold text-navy-900">Cuenta pendiente de habilitación</h1>
      <p className="mt-3 text-muted">
        Su cuenta fue creada, pero aún no tiene un rol asignado. Un administrador de HÁBITAT CAPITAL debe habilitarla.
      </p>
      <form action="/auth/salir" method="post" className="mt-8">
        <button className="text-sm font-semibold text-navy-700 hover:underline">Cerrar sesión</button>
      </form>
    </main>
  );
}
