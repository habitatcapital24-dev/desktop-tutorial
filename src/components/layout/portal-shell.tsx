import Link from "next/link";
import { LogOut, UserCog } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { PortalNav, type NavItem } from "@/components/layout/nav-link";

export function PortalShell({
  portalName,
  homeHref,
  userName,
  userDetail,
  nav,
  children,
}: {
  portalName: string;
  homeHref: string;
  userName: string;
  userDetail: string;
  nav: NavItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="bg-navy-950 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between px-4 py-4 lg:px-5 lg:py-6">
          <Logo href={homeHref} tone="light" />
          <form action="/auth/salir" method="post" className="lg:hidden">
            <button type="submit" className="rounded-lg p-2 text-navy-200 hover:bg-white/10" aria-label="Cerrar sesión">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>
        <p className="hidden px-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-400 lg:block">
          {portalName}
        </p>
        <nav aria-label={portalName} className="px-3 pb-3 lg:mt-3 lg:flex-1 lg:overflow-y-auto lg:pb-0">
          <div className="lg:hidden">
            <PortalNav items={nav} orientation="horizontal" />
          </div>
          <div className="hidden lg:block">
            <PortalNav items={nav} orientation="vertical" />
          </div>
        </nav>
        <div className="hidden border-t border-white/10 p-4 lg:block">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="truncate text-xs text-navy-200/70">{userDetail}</p>
          <div className="mt-3 flex gap-2">
            <Link href="/cuenta" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2 py-1.5 text-xs text-navy-100 hover:bg-white/10">
              <UserCog className="h-3.5 w-3.5" aria-hidden="true" /> Mi cuenta
            </Link>
            <form action="/auth/salir" method="post" className="flex-1">
              <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2 py-1.5 text-xs text-navy-100 hover:bg-white/10">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Salir
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-900 sm:text-[2.1rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
