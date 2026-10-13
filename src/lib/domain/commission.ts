/**
 * Cálculo de comisiones de gestión.
 * - Propietario: 10 % de referencia sobre el valor de la operación.
 * - Inversionista: 1 % previsto sobre el monto invertido (desactivado por ahora).
 * Los porcentajes reales se configuran en la base (app_settings) y pueden
 * acordarse caso a caso.
 *
 * El cálculo replica la columna generada `total_amount` de la tabla
 * `commissions` (redondeo a 2 decimales). La base de datos es la fuente de verdad.
 */
export const DEFAULT_OWNER_RATE = 10;
export const DEFAULT_INVESTOR_RATE = 1;

export type CommissionStatus = "estimada" | "acordada" | "facturada" | "cobrada" | "anulada";

export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = {
  estimada: "Estimada",
  acordada: "Acordada",
  facturada: "Facturada",
  cobrada: "Cobrada",
  anulada: "Anulada",
};

function toCents(value: number) {
  return Math.round(value * 100);
}

export function commissionTotal(baseAmount: number, ratePercent: number) {
  if (!Number.isFinite(baseAmount) || !Number.isFinite(ratePercent)) {
    throw new Error("Valores no numéricos");
  }
  if (baseAmount < 0 || ratePercent < 0 || ratePercent > 100) {
    throw new Error("Valores fuera de rango");
  }
  // Redondeo half-up sobre centavos, como numeric en PostgreSQL.
  return Math.round((toCents(baseAmount) * ratePercent) / 100) / 100;
}

export interface CommissionSummary {
  total: number;
  invoiced: number;
  collected: number;
  balance: number;
}

export function summarizeCommission(
  baseAmount: number,
  ratePercent: number,
  movements: { kind: "factura" | "cobro"; amount: number }[],
): CommissionSummary {
  const total = commissionTotal(baseAmount, ratePercent);
  const sum = (kind: "factura" | "cobro") =>
    movements.filter((m) => m.kind === kind).reduce((acc, m) => acc + toCents(m.amount), 0) / 100;
  const invoiced = sum("factura");
  const collected = sum("cobro");
  return { total, invoiced, collected, balance: (toCents(total) - toCents(collected)) / 100 };
}

/**
 * ¿Puede marcarse la comisión como cobrada? Solo si el saldo está cubierto.
 * El cambio de estado siempre lo hace una persona; nunca es automático.
 */
export function canMarkAsCollected(summary: CommissionSummary) {
  return summary.invoiced > 0 && summary.balance <= 0;
}
