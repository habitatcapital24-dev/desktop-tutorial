import { PortalShell } from "@/components/layout/portal-shell";
import { requireUser } from "@/lib/auth";
import { portalConfig } from "@/lib/portal";

export default async function Layout({ children }: LayoutProps<"/inversionista">) {
  const user = await requireUser("inversionista");
  const cfg = portalConfig(user);
  return (
    <PortalShell portalName={cfg.portalName} homeHref={cfg.homeHref} userName={user.fullName || user.email} userDetail={cfg.userDetail} nav={cfg.nav}>
      {children}
    </PortalShell>
  );
}
