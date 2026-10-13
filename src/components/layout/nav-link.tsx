"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Si se indica, el módulo aún no está disponible (p. ej. "Fase 2"). */
  soon?: string;
}

export function PortalNav({ items, orientation }: { items: NavItem[]; orientation: "vertical" | "horizontal" }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || (href.split("/").length > 2 && pathname.startsWith(`${href}/`));

  return (
    <ul className={orientation === "vertical" ? "space-y-1" : "flex gap-1 overflow-x-auto pb-1"}>
      {items.map((item) => {
        const active = isActive(item.href);
        const common =
          "flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors";
        if (item.soon) {
          return (
            <li key={item.href}>
              <span className={`${common} cursor-default text-navy-200/50`} title={`Disponible en ${item.soon}`}>
                {item.icon}
                <span className="flex-1">{item.label}</span>
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[0.65rem] uppercase tracking-wide">{item.soon}</span>
              </span>
            </li>
          );
        }
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${common} ${
                active ? "bg-white/10 text-white" : "text-navy-200 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
