/**
 * Estados del expediente. Representan el flujo interno de gestión de
 * HÁBITAT CAPITAL y NO constituyen aprobación crediticia ni garantía de
 * financiamiento.
 */
export const CASE_STATUSES = [
  "solicitud_recibida",
  "pendiente_documentacion",
  "en_revision_documental",
  "en_evaluacion_tecnica",
  "en_evaluacion_financiera",
  "requiere_informacion_adicional",
  "en_analisis_viabilidad",
  "aprobada_para_gestion",
  "en_busqueda_inversionistas",
  "en_negociacion",
  "en_formalizacion",
  "operacion_concluida",
  "no_viable",
  "cancelada",
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number];

export type StatusTone = "neutral" | "info" | "warning" | "progress" | "success" | "danger" | "gold";

export type Stage = "recepcion" | "evaluacion" | "gestion" | "formalizacion" | "cierre";

export const STAGES: { key: Stage; label: string }[] = [
  { key: "recepcion", label: "Recepción" },
  { key: "evaluacion", label: "Evaluación" },
  { key: "gestion", label: "Búsqueda de inversionistas" },
  { key: "formalizacion", label: "Formalización" },
  { key: "cierre", label: "Cierre" },
];

interface StatusInfo {
  label: string;
  /** Explicación en lenguaje sencillo para el propietario. */
  ownerDescription: string;
  tone: StatusTone;
  stage: Stage;
  terminal: boolean;
  /** Requiere una acción del propietario. */
  needsOwnerAction: boolean;
}

export const CASE_STATUS_INFO: Record<CaseStatus, StatusInfo> = {
  solicitud_recibida: {
    label: "Solicitud recibida",
    ownerDescription: "Recibimos su solicitud. Nuestro equipo la revisará y se comunicará con usted.",
    tone: "info",
    stage: "recepcion",
    terminal: false,
    needsOwnerAction: false,
  },
  pendiente_documentacion: {
    label: "Pendiente de documentación",
    ownerDescription: "Necesitamos documentos adicionales para continuar. Revise el detalle de su solicitud.",
    tone: "warning",
    stage: "recepcion",
    terminal: false,
    needsOwnerAction: true,
  },
  en_revision_documental: {
    label: "En revisión documental",
    ownerDescription: "Estamos revisando los documentos que nos entregó.",
    tone: "progress",
    stage: "evaluacion",
    terminal: false,
    needsOwnerAction: false,
  },
  en_evaluacion_tecnica: {
    label: "En evaluación técnica",
    ownerDescription: "Estamos evaluando las características físicas y arquitectónicas del inmueble.",
    tone: "progress",
    stage: "evaluacion",
    terminal: false,
    needsOwnerAction: false,
  },
  en_evaluacion_financiera: {
    label: "En evaluación financiera",
    ownerDescription: "Estamos analizando el monto y el plazo solicitados frente al valor del inmueble.",
    tone: "progress",
    stage: "evaluacion",
    terminal: false,
    needsOwnerAction: false,
  },
  requiere_informacion_adicional: {
    label: "Requiere información adicional",
    ownerDescription: "Necesitamos que nos aclare o complete cierta información. Le contactaremos.",
    tone: "warning",
    stage: "evaluacion",
    terminal: false,
    needsOwnerAction: true,
  },
  en_analisis_viabilidad: {
    label: "En análisis de viabilidad",
    ownerDescription: "Estamos consolidando las evaluaciones para definir si es posible continuar con la gestión.",
    tone: "progress",
    stage: "evaluacion",
    terminal: false,
    needsOwnerAction: false,
  },
  aprobada_para_gestion: {
    label: "Aprobada para continuar con la gestión",
    ownerDescription:
      "Su inmueble puede avanzar a la búsqueda de inversionistas. Esto no es una aprobación de financiamiento.",
    tone: "gold",
    stage: "gestion",
    terminal: false,
    needsOwnerAction: false,
  },
  en_busqueda_inversionistas: {
    label: "En búsqueda de inversionistas",
    ownerDescription: "Estamos presentando la oportunidad a inversionistas, sin revelar sus datos personales.",
    tone: "gold",
    stage: "gestion",
    terminal: false,
    needsOwnerAction: false,
  },
  en_negociacion: {
    label: "En negociación",
    ownerDescription: "Hay inversionistas interesados y se están conversando las condiciones.",
    tone: "gold",
    stage: "gestion",
    terminal: false,
    needsOwnerAction: false,
  },
  en_formalizacion: {
    label: "En formalización",
    ownerDescription: "Se están preparando los documentos legales y los trámites notariales.",
    tone: "progress",
    stage: "formalizacion",
    terminal: false,
    needsOwnerAction: false,
  },
  operacion_concluida: {
    label: "Operación concluida",
    ownerDescription: "La operación se formalizó. Daremos seguimiento durante su vigencia.",
    tone: "success",
    stage: "cierre",
    terminal: true,
    needsOwnerAction: false,
  },
  no_viable: {
    label: "No viable",
    ownerDescription: "Por ahora no es posible continuar con esta solicitud. Le explicaremos los motivos.",
    tone: "danger",
    stage: "cierre",
    terminal: true,
    needsOwnerAction: false,
  },
  cancelada: {
    label: "Cancelada",
    ownerDescription: "La solicitud fue cancelada.",
    tone: "neutral",
    stage: "cierre",
    terminal: true,
    needsOwnerAction: false,
  },
};

export function isCaseStatus(value: unknown): value is CaseStatus {
  return typeof value === "string" && (CASE_STATUSES as readonly string[]).includes(value);
}

export function caseStatusLabel(status: string) {
  return isCaseStatus(status) ? CASE_STATUS_INFO[status].label : status;
}

/** Índice (0..4) de la etapa alcanzada, para la barra de progreso. */
export function stageIndex(status: CaseStatus) {
  return STAGES.findIndex((s) => s.key === CASE_STATUS_INFO[status].stage);
}

export const CASE_STATUS_DISCLAIMER =
  "Los estados reflejan el avance de la gestión de HÁBITAT CAPITAL. No constituyen una aprobación crediticia, una garantía de financiamiento ni un compromiso de inversión.";

export const PROPERTY_TYPE_LABEL: Record<string, string> = {
  casa: "Casa",
  departamento: "Departamento",
  terreno: "Terreno",
  local_comercial: "Local comercial",
  oficina: "Oficina",
  bodega: "Bodega",
  otro: "Otro",
};

export function propertyTypeLabel(value: string | null | undefined) {
  return value ? (PROPERTY_TYPE_LABEL[value] ?? value) : null;
}
