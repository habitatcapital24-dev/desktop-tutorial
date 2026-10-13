import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "../forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-navy-900">Recuperar contraseña</h1>
      <p className="mt-2 mb-8 text-muted">Le enviaremos un enlace para crear una nueva contraseña.</p>
      <ForgotForm />
      <p className="mt-8 text-center text-sm">
        <Link href="/ingresar" className="font-semibold text-navy-700 hover:underline">
          Volver a ingresar
        </Link>
      </p>
    </>
  );
}
