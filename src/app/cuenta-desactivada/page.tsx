import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Cuenta desactivada" };

export default function DisabledPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
      <Logo />
      <h1 className="mt-10 font-display text-2xl font-semibold text-navy-900">Cuenta desactivada</h1>
      <p className="mt-3 text-muted">
        Su cuenta se encuentra desactivada. Si cree que se trata de un error, comuníquese con HÁBITAT CAPITAL.
      </p>
      <form action="/auth/salir" method="post" className="mt-8">
        <button className="text-sm font-semibold text-navy-700 hover:underline">Cerrar sesión</button>
      </form>
    </main>
  );
}
