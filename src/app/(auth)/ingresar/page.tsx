import type { Metadata } from "next";
import Link from "next/link";
import { safeInternalPath } from "@/lib/safe-redirect";
import { LoginForm } from "../forms";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: PageProps<"/ingresar">) {
  const { siguiente } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-navy-900">Ingresar</h1>
      <p className="mt-2 mb-8 text-muted">Acceda a su portal de HÁBITAT CAPITAL.</p>
      <LoginForm next={safeInternalPath(siguiente)} />
      <p className="mt-8 text-center text-sm text-muted">
        ¿No tiene cuenta?{" "}
        <Link href="/registro" className="font-semibold text-navy-700 hover:underline">
          Regístrese
        </Link>
      </p>
    </>
  );
}
