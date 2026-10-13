import type { Metadata } from "next";
import { ResetForm } from "../forms";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function ResetPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-navy-900">Nueva contraseña</h1>
      <p className="mt-2 mb-8 text-muted">Elija una contraseña segura que no use en otros sitios.</p>
      <ResetForm />
    </>
  );
}
