import { describe, expect, it } from "vitest";
import {
  CASE_STATUSES,
  CASE_STATUS_INFO,
  STAGES,
  caseStatusLabel,
  isCaseStatus,
  stageIndex,
} from "@/lib/domain/case-status";
import { canMarkAsCollected, commissionTotal, summarizeCommission } from "@/lib/domain/commission";
import { safeInternalPath } from "@/lib/safe-redirect";
import { homePathFor, isRoleCode } from "@/lib/domain/roles";

describe("estados del expediente", () => {
  it("define los 14 estados del flujo con etiqueta y descripción", () => {
    expect(CASE_STATUSES).toHaveLength(14);
    for (const s of CASE_STATUSES) {
      expect(CASE_STATUS_INFO[s].label.length).toBeGreaterThan(3);
      expect(CASE_STATUS_INFO[s].ownerDescription.length).toBeGreaterThan(10);
    }
  });

  it("coincide con el enum de la base de datos", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync("supabase/migrations/20261013000001_fundamentos.sql", "utf8");
    const block = sql.match(/create type public\.case_status as enum \(([\s\S]*?)\);/)?.[1] ?? "";
    const dbValues = [...block.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(dbValues).toEqual([...CASE_STATUSES]);
  });

  it("solo los estados finales son terminales", () => {
    const terminal = CASE_STATUSES.filter((s) => CASE_STATUS_INFO[s].terminal);
    expect(terminal).toEqual(["operacion_concluida", "no_viable", "cancelada"]);
  });

  it("ningún estado se presenta como aprobación de financiamiento", () => {
    for (const s of CASE_STATUSES) {
      expect(CASE_STATUS_INFO[s].label.toLowerCase()).not.toMatch(/crédito|financiamiento aprobado|garantizad/);
    }
  });

  it("calcula la etapa y la etiqueta", () => {
    expect(stageIndex("solicitud_recibida")).toBe(0);
    expect(stageIndex("en_formalizacion")).toBe(3);
    expect(stageIndex("operacion_concluida")).toBe(STAGES.length - 1);
    expect(caseStatusLabel("en_negociacion")).toBe("En negociación");
    expect(caseStatusLabel("desconocido")).toBe("desconocido");
    expect(isCaseStatus("cancelada")).toBe(true);
    expect(isCaseStatus("aprobado")).toBe(false);
  });
});

describe("comisiones", () => {
  it("calcula el 10 % del propietario y el 1 % del inversionista", () => {
    expect(commissionTotal(30000, 10)).toBe(3000);
    expect(commissionTotal(45000, 1)).toBe(450);
    expect(commissionTotal(12345.67, 10)).toBe(1234.57);
    expect(commissionTotal(10000, 7.5)).toBe(750);
  });

  it("rechaza valores fuera de rango", () => {
    expect(() => commissionTotal(-1, 10)).toThrow();
    expect(() => commissionTotal(1000, 120)).toThrow();
    expect(() => commissionTotal(Number.NaN, 10)).toThrow();
  });

  it("calcula facturado, cobrado y saldo sin marcar como cobrada automáticamente", () => {
    const s = summarizeCommission(30000, 10, [
      { kind: "factura", amount: 3000 },
      { kind: "cobro", amount: 1000.1 },
      { kind: "cobro", amount: 999.9 },
    ]);
    expect(s).toEqual({ total: 3000, invoiced: 3000, collected: 2000, balance: 1000 });
    expect(canMarkAsCollected(s)).toBe(false);
    const paid = summarizeCommission(30000, 10, [
      { kind: "factura", amount: 3000 },
      { kind: "cobro", amount: 3000 },
    ]);
    expect(canMarkAsCollected(paid)).toBe(true);
  });
});

describe("seguridad de redirecciones y roles", () => {
  it("solo permite rutas internas", () => {
    expect(safeInternalPath("/propietario")).toBe("/propietario");
    expect(safeInternalPath("https://malicioso.com")).toBe("/panel");
    expect(safeInternalPath("//malicioso.com")).toBe("/panel");
    expect(safeInternalPath("/\\malicioso.com")).toBe("/panel");
    expect(safeInternalPath(undefined)).toBe("/panel");
  });

  it("dirige a cada tipo de cuenta a su portal", () => {
    expect(homePathFor("propietario")).toBe("/propietario");
    expect(homePathFor("inversionista")).toBe("/inversionista");
    expect(homePathFor("interno")).toBe("/admin");
    expect(homePathFor("sin_asignar")).toBe("/panel");
    expect(isRoleCode("admin_general")).toBe(true);
    expect(isRoleCode("superusuario")).toBe(false);
  });
});
