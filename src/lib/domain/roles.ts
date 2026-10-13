export const INTERNAL_ROLES = [
  { code: "admin_general", name: "Administrador general" },
  { code: "coordinador_operaciones", name: "Coordinador de operaciones" },
  { code: "analista_inmobiliario", name: "Analista inmobiliario" },
  { code: "analista_documental", name: "Analista documental" },
  { code: "asesor_comercial", name: "Asesor comercial" },
  { code: "consulta", name: "Usuario de consulta" },
] as const;

export type RoleCode = (typeof INTERNAL_ROLES)[number]["code"];

export function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === "string" && INTERNAL_ROLES.some((r) => r.code === value);
}

export type Permission =
  | "users.manage"
  | "settings.manage"
  | "audit.read"
  | "privacy.manage"
  | "owners.read_pii"
  | "owners.manage"
  | "cases.read_all"
  | "cases.read_assigned"
  | "cases.update"
  | "cases.assign"
  | "cases.change_status"
  | "documents.read"
  | "documents.review"
  | "evaluations.write"
  | "investors.read"
  | "investors.manage"
  | "investors.approve"
  | "opportunities.read"
  | "opportunities.manage"
  | "interests.read"
  | "interests.manage"
  | "operations.read"
  | "operations.manage"
  | "commissions.read"
  | "commissions.manage"
  | "tasks.manage"
  | "crm.write"
  | "reports.export";

export type UserKind = "propietario" | "inversionista" | "interno" | "sin_asignar";

export function homePathFor(kind: UserKind) {
  switch (kind) {
    case "propietario":
      return "/propietario";
    case "inversionista":
      return "/inversionista";
    case "interno":
      return "/admin";
    default:
      return "/panel";
  }
}
