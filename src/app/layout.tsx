import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], display: "swap", axes: ["opsz"] });

export const metadata: Metadata = {
  title: {
    default: "HÁBITAT CAPITAL — Gestión de operaciones inmobiliarias en anticresis",
    template: "%s · HÁBITAT CAPITAL",
  },
  description:
    "Plataforma de gestión de operaciones inmobiliarias y anticresis en Ecuador. Conectamos propietarios e inversionistas con evaluación profesional y acompañamiento.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0a1a2f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-EC" className={`${manrope.variable} ${fraunces.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
