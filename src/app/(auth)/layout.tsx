import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { isSupabaseConfigured } from "@/lib/env";
import { Alert } from "@/components/ui/alert";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo tone="light" />
        <div>
          <p className="font-display text-3xl font-semibold leading-tight">
            Gestión profesional de operaciones inmobiliarias en anticresis.
          </p>
          <div className="gold-rule my-8 w-40 opacity-70" />
          <p className="flex items-start gap-3 text-sm leading-relaxed text-navy-100/80">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" aria-hidden="true" />
            Su información se protege con acceso por roles y almacenamiento privado. Los datos personales de los
            propietarios no se publican a los inversionistas.
          </p>
        </div>
        <p className="text-xs text-navy-200/60">HÁBITAT CAPITAL S.A.S. · Ecuador</p>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {!isSupabaseConfigured() && (
            <div className="mb-6">
              <Alert tone="warning" title="Configuración pendiente">
                La conexión con Supabase aún no está configurada. Complete el archivo <code>.env.local</code> según la guía
                del README para habilitar el registro y el inicio de sesión.
              </Alert>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
