import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "../forms";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage({ searchParams }: PageProps<"/registro">) {
  const { tipo } = await searchParams;
  const defaultKind = tipo === "propietario" || tipo === "inversionista" ? tipo : "";
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-navy-900">Crear cuenta</h1>
      <p className="mt-2 mb-8 text-muted">El registro es gratuito y no lo compromete a ninguna operación.</p>
      <RegisterForm defaultKind={defaultKind} />
      <p className="mt-8 text-center text-sm text-muted">
        ¿Ya tiene cuenta?{" "}
        <Link href="/ingresar" className="font-semibold text-navy-700 hover:underline">
          Ingrese aquí
        </Link>
      </p>
    </>
  );
}
