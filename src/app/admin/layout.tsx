import { PortalShell } from "@/components/layout/portal-shell";
import { requireStaff } from "@/lib/auth";
import { portalConfig } from "@/lib/portal";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireStaff();
  const cfg = portalConfig(user);
  return (
    <PortalShell portalName={cfg.portalName} homeHref={cfg.homeHref} userName={user.fullName || user.email} userDetail={cfg.userDetail} nav={cfg.nav}>
      {children}
    </PortalShell>
  );
}
