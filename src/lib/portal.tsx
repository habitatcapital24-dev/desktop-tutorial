import {
  Bell,
  Briefcase,
  ClipboardCheck,
  Coins,
  FilePlus2,
  FileText,
  FolderOpen,
  Handshake,
  House,
  LayoutDashboard,
  LineChart,
  ListChecks,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import type { NavItem } from "@/components/layout/nav-link";
import type { CurrentUser } from "@/lib/auth";

const icon = "h-4 w-4 shrink-0";

export interface PortalConfig {
  portalName: string;
  homeHref: string;
  userDetail: string;
  nav: NavItem[];
}

/** Navegación de cada portal según el tipo de cuenta y los permisos. */
export function portalConfig(user: CurrentUser): PortalConfig {
  if (user.kind === "propietario") {
    return {
      portalName: "Portal de propietarios",
      homeHref: "/propietario",
      userDetail: user.email,
      nav: [
        { href: "/propietario", label: "Mis solicitudes", icon: <House className={icon} /> },
        { href: "/propietario/nueva", label: "Nueva solicitud", icon: <FilePlus2 className={icon} />, soon: "Fase 3" },
        { href: "/propietario/documentos", label: "Documentos", icon: <FileText className={icon} />, soon: "Fase 3" },
        { href: "/cuenta", label: "Mi cuenta y privacidad", icon: <UserCog className={icon} /> },
      ],
    };
  }

  if (user.kind === "inversionista") {
    return {
      portalName: "Portal de inversionistas",
      homeHref: "/inversionista",
      userDetail: user.email,
      nav: [
        { href: "/inversionista", label: "Inicio", icon: <House className={icon} /> },
        { href: "/inversionista/perfil", label: "Mi perfil de inversión", icon: <Briefcase className={icon} />, soon: "Fase 3" },
        { href: "/inversionista/oportunidades", label: "Oportunidades", icon: <Handshake className={icon} />, soon: "Fase 3" },
        { href: "/cuenta", label: "Mi cuenta y privacidad", icon: <UserCog className={icon} /> },
      ],
    };
  }

  const p = user.permissions;
  const nav: NavItem[] = [
    { href: "/admin", label: "Panel", icon: <LayoutDashboard className={icon} /> },
    { href: "/admin/expedientes", label: "Expedientes", icon: <FolderOpen className={icon} />, soon: "Fase 2" },
    { href: "/admin/evaluaciones", label: "Evaluaciones", icon: <ClipboardCheck className={icon} />, soon: "Fase 2" },
    { href: "/admin/tareas", label: "Tareas", icon: <ListChecks className={icon} />, soon: "Fase 2" },
    { href: "/admin/inversionistas", label: "Inversionistas", icon: <Users className={icon} />, soon: "Fase 3" },
    { href: "/admin/oportunidades", label: "Oportunidades", icon: <Handshake className={icon} />, soon: "Fase 3" },
    { href: "/admin/operaciones", label: "Operaciones", icon: <Briefcase className={icon} />, soon: "Fase 4" },
    { href: "/admin/comisiones", label: "Comisiones", icon: <Coins className={icon} />, soon: "Fase 4" },
    { href: "/admin/reportes", label: "Reportes", icon: <LineChart className={icon} />, soon: "Fase 4" },
    { href: "/admin/notificaciones", label: "Notificaciones", icon: <Bell className={icon} />, soon: "Fase 4" },
  ];
  if (p.has("users.manage")) nav.push({ href: "/admin/equipo", label: "Equipo y permisos", icon: <ShieldCheck className={icon} /> });
  if (p.has("audit.read")) nav.push({ href: "/admin/bitacora", label: "Bitácora", icon: <ScrollText className={icon} /> });
  nav.push({ href: "/cuenta", label: "Mi cuenta", icon: <UserCog className={icon} /> });

  return {
    portalName: "Panel administrativo",
    homeHref: "/admin",
    userDetail: user.roles.map((r) => r.name).join(" · ") || "Sin rol asignado",
    nav,
  };
}
