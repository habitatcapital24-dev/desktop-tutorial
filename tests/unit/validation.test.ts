import { describe, expect, it } from "vitest";
import { fieldErrors, loginSchema, registerSchema, resetSchema } from "@/lib/validation/auth";

const valid = {
  kind: "propietario",
  fullName: "María Fernanda López",
  email: "  Maria@Correo.EC ",
  phone: "099 123 4567",
  password: "Anticresis2026",
  passwordConfirm: "Anticresis2026",
  acceptsPrivacy: true,
  acceptsMarketing: false,
};

describe("registro", () => {
  it("acepta datos válidos y normaliza correo y teléfono", () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe("maria@correo.ec");
    expect(r.phone).toBe("0991234567");
  });

  it("no permite registrarse como usuario interno", () => {
    const r = registerSchema.safeParse({ ...valid, kind: "interno" });
    expect(r.success).toBe(false);
  });

  it("exige aceptar el aviso de privacidad", () => {
    const r = registerSchema.safeParse({ ...valid, acceptsPrivacy: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).acceptsPrivacy).toMatch(/aviso de privacidad/);
  });

  it("exige contraseñas robustas y coincidentes", () => {
    const weak = registerSchema.safeParse({ ...valid, password: "corta", passwordConfirm: "corta" });
    expect(weak.success).toBe(false);
    const noDigit = registerSchema.safeParse({ ...valid, password: "soloLetrasLargas", passwordConfirm: "soloLetrasLargas" });
    expect(noDigit.success).toBe(false);
    const mismatch = registerSchema.safeParse({ ...valid, passwordConfirm: "Otra2026xxxx" });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) expect(fieldErrors(mismatch.error).passwordConfirm).toBe("Las contraseñas no coinciden.");
  });

  it("valida teléfonos ecuatorianos", () => {
    expect(registerSchema.safeParse({ ...valid, phone: "+593991234567" }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, phone: "022345678" }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
  });
});

describe("ingreso y restablecimiento", () => {
  it("rechaza correos inválidos", () => {
    expect(loginSchema.safeParse({ email: "no-es-correo", password: "x" }).success).toBe(false);
  });

  it("restablecer exige contraseña robusta", () => {
    expect(resetSchema.safeParse({ password: "Segura12345", passwordConfirm: "Segura12345" }).success).toBe(true);
    expect(resetSchema.safeParse({ password: "123", passwordConfirm: "123" }).success).toBe(false);
  });
});
