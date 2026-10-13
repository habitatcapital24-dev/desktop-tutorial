/**
 * Pruebas de seguridad de la base de datos (RLS, permisos y reglas de negocio).
 * Requieren PostgreSQL local: ver README, sección "Pruebas".
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Client } from "pg";
import {
  ADMIN_URL,
  asUser,
  asUserCommit,
  connect,
  createUser,
  grantRole,
  pgError,
  resetDatabase,
} from "./helpers";

const enabled = Boolean(ADMIN_URL);

describe.skipIf(!enabled)("Seguridad de la base de datos", () => {
  let db: Client;
  const u: Record<string, string> = {};
  const ids: Record<string, string> = {};

  async function ownerDraft(userId: string, city: string) {
    return asUserCommit(db, userId, async () => {
      const owner = await db.query("select public.current_owner_id() as id");
      const prop = await db.query(
        `insert into public.properties (owner_id, property_type, province, canton, city, sector,
           built_area_m2, bedrooms, bathrooms, declared_estimated_value)
         values ($1, 'casa', 'Pichincha', 'Quito', $2, 'Cumbayá', 180, 3, 2, 150000) returning id`,
        [owner.rows[0].id, city],
      );
      await db.query(
        `insert into public.property_private_details (property_id, address_line, registry_info)
         values ($1, 'Calle Secreta 123', 'Ficha registral 999')`,
        [prop.rows[0].id],
      );
      const app = await db.query(
        `insert into public.applications (owner_id, property_id, requested_amount, purpose,
           desired_term_months, occupancy_mode)
         values ($1, $2, 30000, 'Capital de trabajo', 24, 'disponible_para_inversionista') returning id`,
        [owner.rows[0].id, prop.rows[0].id],
      );
      return { ownerId: owner.rows[0].id as string, propertyId: prop.rows[0].id as string, appId: app.rows[0].id as string };
    });
  }

  beforeAll(async () => {
    await resetDatabase();
    db = await connect();

    u.admin = await createUser(db, "admin@habitat.test");
    await grantRole(db, u.admin, "admin_general");
    for (const role of ["coordinador_operaciones", "analista_documental", "asesor_comercial", "consulta"]) {
      u[role] = await createUser(db, `${role}@habitat.test`);
      await grantRole(db, u[role], role);
    }
    u.ownerA = await createUser(db, "a@correo.test", { kind: "propietario", full_name: "Ana Propietaria" });
    u.ownerB = await createUser(db, "b@correo.test", { kind: "propietario", full_name: "Beto Propietario" });
    u.invApproved = await createUser(db, "inv1@correo.test", { kind: "inversionista", full_name: "Inversor Uno" });
    u.invPending = await createUser(db, "inv2@correo.test", { kind: "inversionista", full_name: "Inversor Dos" });

    const a = await ownerDraft(u.ownerA, "Quito");
    const b = await ownerDraft(u.ownerB, "Cuenca");
    Object.assign(ids, { appA: a.appId, propA: a.propertyId, ownerA: a.ownerId, appB: b.appId, propB: b.propertyId, ownerB: b.ownerId });

    const sub = await asUserCommit(db, u.ownerA, () =>
      db.query("select * from public.submit_application($1)", [ids.appA]),
    );
    ids.caseA = sub.rows[0].case_file_id;
    ids.caseCodeA = sub.rows[0].case_code;
    const subB = await asUserCommit(db, u.ownerB, () =>
      db.query("select * from public.submit_application($1)", [ids.appB]),
    );
    ids.caseB = subB.rows[0].case_file_id;

    // El administrador aprueba a un inversionista y publica una oportunidad.
    await asUserCommit(db, u.admin, async () => {
      await db.query("update public.investors set status = 'aprobado' where email = 'inv1@correo.test'");
      const op = await db.query(
        `insert into public.opportunities (case_file_id, status, title, city, requested_capital)
         values ($1, 'publicada', 'Casa en Cumbayá', 'Quito', 30000) returning id`,
        [ids.caseA],
      );
      ids.oppPublished = op.rows[0].id;
      const draft = await db.query(
        `insert into public.opportunities (case_file_id, status, title) values ($1, 'borrador', 'Borrador') returning id`,
        [ids.caseB],
      );
      ids.oppDraft = draft.rows[0].id;
      await db.query("insert into public.case_notes (case_file_id, body) values ($1, 'Nota interna')", [ids.caseA]);
    });
    const inv = await db.query("select id, email from public.investors");
    for (const r of inv.rows) ids[r.email] = r.id;
  });

  afterAll(async () => {
    await db?.end();
  });

  describe("Configuración general", () => {
    it("todas las tablas del esquema public tienen RLS activado", async () => {
      const { rows } = await db.query(
        "select tablename from pg_tables where schemaname = 'public' and not rowsecurity",
      );
      expect(rows).toEqual([]);
    });

    it("un visitante sin sesión no puede leer ninguna tabla", async () => {
      const { rows: tables } = await db.query("select tablename from pg_tables where schemaname = 'public'");
      for (const { tablename } of tables) {
        await asUser(db, null, async () => {
          const err = await pgError(db, () => db.query(`select 1 from public.${tablename} limit 1`));
          expect(err?.code, `tabla ${tablename}`).toBe("42501");
        });
      }
    });

    it("los buckets de documentos son privados", async () => {
      const { rows } = await db.query("select id from storage.buckets where public");
      expect(rows).toEqual([]);
    });
  });

  describe("Registro y roles", () => {
    it("el registro público no puede crear cuentas internas", async () => {
      const id = await createUser(db, "intruso@correo.test", { kind: "interno" });
      const { rows } = await db.query("select kind from public.profiles where id = $1", [id]);
      expect(rows[0].kind).toBe("sin_asignar");
      const perms = await asUser(db, id, () => db.query("select public.is_staff() as s"));
      expect(perms.rows[0].s).toBe(false);
    });

    it("al registrarse se crea la ficha de propietario o inversionista", async () => {
      const o = await db.query("select count(*)::int as n from public.owners where profile_id = $1", [u.ownerA]);
      const i = await db.query("select status from public.investors where profile_id = $1", [u.invPending]);
      expect(o.rows[0].n).toBe(1);
      expect(i.rows[0].status).toBe("perfil_incompleto");
    });

    it("guarda los consentimientos otorgados al registrarse", async () => {
      const id = await createUser(db, "consiente@correo.test", {
        kind: "propietario",
        privacy_version: "2026-10-borrador",
        accepts_marketing: false,
      });
      const { rows } = await db.query(
        "select consent_type, granted from public.consents where user_id = $1 order by consent_type",
        [id],
      );
      expect(rows).toEqual([
        { consent_type: "aviso_privacidad", granted: true },
        { consent_type: "terminos_uso", granted: true },
        { consent_type: "comunicaciones_comerciales", granted: false },
      ]);
    });

    it("no se puede dar un rol interno a un propietario", async () => {
      await db.query("begin");
      const err = await pgError(db, () => grantRole(db, u.ownerA, "consulta"));
      await db.query("rollback");
      expect(err?.message).toMatch(/rol interno/);
    });

    it("un usuario no puede asignarse roles a sí mismo", async () => {
      await asUser(db, u.coordinador_operaciones, async () => {
        const err = await pgError(db, () =>
          db.query("insert into public.user_roles (user_id, role_id) select $1, id from public.roles where code = 'admin_general'", [u.coordinador_operaciones]),
        );
        expect(err?.code).toBe("42501");
      });
    });

    it("un usuario no puede cambiar su tipo de cuenta", async () => {
      await asUser(db, u.ownerA, async () => {
        const err = await pgError(db, () => db.query("update public.profiles set kind = 'interno' where id = $1", [u.ownerA]));
        expect(err?.code).toBe("42501");
      });
    });

    it("no se puede retirar el último administrador general", async () => {
      await asUser(db, u.admin, async () => {
        const err = await pgError(db, () => db.query("delete from public.user_roles where user_id = $1", [u.admin]));
        expect(err?.message).toMatch(/último administrador/);
      });
    });

    it("la creación del primer administrador no es invocable desde la aplicación", async () => {
      await asUser(db, u.ownerA, async () => {
        const err = await pgError(db, () => db.query("select public.bootstrap_first_admin('a@correo.test')"));
        expect(err?.code).toBe("42501");
      });
    });
  });

  describe("Propietarios y expedientes", () => {
    it("genera un código de expediente único con formato HC-AAAA-NNNNNN", () => {
      expect(ids.caseCodeA).toMatch(/^HC-\d{4}-\d{6}$/);
    });

    it("registra el historial inicial y notifica al propietario", async () => {
      await asUser(db, u.ownerA, async () => {
        const h = await db.query("select to_status from public.case_status_history where case_file_id = $1", [ids.caseA]);
        expect(h.rows.map((r) => r.to_status)).toEqual(["solicitud_recibida"]);
        const n = await db.query("select title from public.notifications");
        expect(n.rows.length).toBeGreaterThan(0);
      });
    });

    it("un propietario solo ve sus propias solicitudes, inmuebles y expedientes", async () => {
      await asUser(db, u.ownerA, async () => {
        const apps = await db.query("select id from public.applications");
        const props = await db.query("select id from public.properties");
        const cases = await db.query("select id from public.case_files");
        const priv = await db.query("select property_id from public.property_private_details");
        const owners = await db.query("select id from public.owners");
        expect(apps.rows.map((r) => r.id)).toEqual([ids.appA]);
        expect(props.rows.map((r) => r.id)).toEqual([ids.propA]);
        expect(cases.rows.map((r) => r.id)).toEqual([ids.caseA]);
        expect(priv.rows.map((r) => r.property_id)).toEqual([ids.propA]);
        expect(owners.rows.map((r) => r.id)).toEqual([ids.ownerA]);
      });
    });

    it("un propietario no ve las notas internas del equipo", async () => {
      await asUser(db, u.ownerA, async () => {
        const { rows } = await db.query("select id from public.case_notes");
        expect(rows).toEqual([]);
      });
    });

    it("no se puede enviar una solicitud incompleta", async () => {
      await asUser(db, u.ownerA, async () => {
        const app = await db.query(
          "insert into public.applications (owner_id) values (public.current_owner_id()) returning id",
        );
        const err = await pgError(db, () => db.query("select public.submit_application($1)", [app.rows[0].id]));
        expect(err?.message).toMatch(/Faltan datos obligatorios/);
      });
    });

    it("un propietario no puede enviar la solicitud de otro", async () => {
      await asUser(db, u.ownerB, async () => {
        const app = await db.query("select 1"); // sesión activa
        expect(app.rowCount).toBe(1);
        const err = await pgError(db, () => db.query("select public.submit_application($1)", [ids.appA]));
        expect(err?.code).toBe("42501");
      });
    });

    it("tras el envío, el propietario ya no puede modificar la solicitud ni el inmueble", async () => {
      await asUser(db, u.ownerA, async () => {
        const r1 = await db.query("update public.applications set purpose = 'x' where id = $1", [ids.appA]);
        const r2 = await db.query("update public.properties set bedrooms = 9 where id = $1", [ids.propA]);
        expect(r1.rowCount).toBe(0);
        expect(r2.rowCount).toBe(0);
      });
    });

    it("un propietario no puede cambiar el estado de su expediente", async () => {
      await asUser(db, u.ownerA, async () => {
        const r = await db.query("update public.case_files set status = 'aprobada_para_gestion' where id = $1", [ids.caseA]);
        expect(r.rowCount).toBe(0);
        const err = await pgError(db, () =>
          db.query("select public.change_case_status($1, 'aprobada_para_gestion')", [ids.caseA]),
        );
        expect(err?.code).toBe("42501");
      });
    });
  });

  describe("Equipo interno", () => {
    it("el cambio de estado queda en el historial con la nota para el propietario", async () => {
      await asUser(db, u.analista_documental, async () => {
        await db.query("select public.change_case_status($1, 'pendiente_documentacion', 'Falta el certificado de gravámenes')", [ids.caseA]);
        const { rows } = await db.query(
          "select to_status, note_for_owner, changed_by from public.case_status_history where case_file_id = $1 order by created_at desc limit 1",
          [ids.caseA],
        );
        expect(rows[0]).toMatchObject({
          to_status: "pendiente_documentacion",
          note_for_owner: "Falta el certificado de gravámenes",
          changed_by: u.analista_documental,
        });
      });
    });

    it("un analista no puede asignar responsables; el coordinador sí", async () => {
      await asUser(db, u.analista_documental, async () => {
        const err = await pgError(db, () =>
          db.query("update public.case_files set assigned_to = $1 where id = $2", [u.analista_documental, ids.caseA]),
        );
        expect(err?.message).toMatch(/asignar responsables/);
      });
      await asUser(db, u.coordinador_operaciones, async () => {
        const r = await db.query("update public.case_files set assigned_to = $1 where id = $2", [u.asesor_comercial, ids.caseA]);
        expect(r.rowCount).toBe(1);
      });
    });

    it("no se puede asignar un expediente a alguien que no es del equipo", async () => {
      await asUser(db, u.coordinador_operaciones, async () => {
        const err = await pgError(db, () =>
          db.query("update public.case_files set assigned_to = $1 where id = $2", [u.ownerB, ids.caseA]),
        );
        expect(err?.message).toMatch(/miembro del equipo/);
      });
    });

    it("el asesor comercial solo ve los expedientes que tiene asignados", async () => {
      await asUserCommit(db, u.coordinador_operaciones, () =>
        db.query("update public.case_files set assigned_to = $1 where id = $2", [u.asesor_comercial, ids.caseA]),
      );
      await asUser(db, u.asesor_comercial, async () => {
        const cases = await db.query("select id from public.case_files");
        const owners = await db.query("select id from public.owners");
        expect(cases.rows.map((r) => r.id)).toEqual([ids.caseA]);
        expect(owners.rows.map((r) => r.id)).toEqual([ids.ownerA]);
      });
    });

    it("el usuario de consulta ve expedientes pero no datos personales ni documentos", async () => {
      await asUser(db, u.consulta, async () => {
        const cases = await db.query("select id from public.case_files");
        const owners = await db.query("select id from public.owners");
        const priv = await db.query("select property_id from public.property_private_details");
        expect(cases.rows.length).toBe(2);
        expect(owners.rows).toEqual([]);
        expect(priv.rows).toEqual([]);
        const err = await pgError(db, () => db.query("select public.change_case_status($1, 'no_viable')", [ids.caseB]));
        expect(err?.code).toBe("42501");
      });
    });
  });

  describe("Inversionistas y oportunidades", () => {
    it("un inversionista no aprobado no ve oportunidades", async () => {
      await asUser(db, u.invPending, async () => {
        const { rows } = await db.query("select id from public.opportunities");
        expect(rows).toEqual([]);
      });
    });

    it("un inversionista aprobado solo ve oportunidades publicadas", async () => {
      await asUser(db, u.invApproved, async () => {
        const { rows } = await db.query("select id from public.opportunities");
        expect(rows.map((r) => r.id)).toEqual([ids.oppPublished]);
      });
    });

    it("un inversionista no accede a propietarios, expedientes, inmuebles ni documentos", async () => {
      await asUser(db, u.invApproved, async () => {
        for (const t of ["owners", "case_files", "properties", "property_private_details", "applications", "documents", "case_notes"]) {
          const { rows } = await db.query(`select 1 from public.${t}`);
          expect(rows, t).toEqual([]);
        }
      });
    });

    it("un inversionista no puede aprobarse a sí mismo, pero sí enviar su perfil a revisión", async () => {
      await asUser(db, u.invPending, async () => {
        const err = await pgError(db, () => db.query("update public.investors set status = 'aprobado' where profile_id = $1", [u.invPending]));
        expect(err?.code).toBe("42501");
        const r = await db.query("update public.investors set status = 'en_revision' where profile_id = $1", [u.invPending]);
        expect(r.rowCount).toBe(1);
      });
    });

    it("el registro de interés exige aceptar que no es vinculante", async () => {
      await asUser(db, u.invApproved, async () => {
        const err = await pgError(db, () =>
          db.query(
            "insert into public.investor_interests (opportunity_id, investor_id, acknowledged_non_binding) values ($1, public.current_investor_id(), false)",
            [ids.oppPublished],
          ),
        );
        expect(err?.code).toBe("23514");
        const ok = await db.query(
          "insert into public.investor_interests (opportunity_id, investor_id, acknowledged_non_binding) values ($1, public.current_investor_id(), true)",
          [ids.oppPublished],
        );
        expect(ok.rowCount).toBe(1);
      });
    });

    it("no se puede registrar interés en una oportunidad no publicada ni a nombre de otro", async () => {
      await asUser(db, u.invApproved, async () => {
        const e1 = await pgError(db, () =>
          db.query(
            "insert into public.investor_interests (opportunity_id, investor_id, acknowledged_non_binding) values ($1, public.current_investor_id(), true)",
            [ids.oppDraft],
          ),
        );
        expect(e1?.code).toBe("42501");
        const e2 = await pgError(db, () =>
          db.query(
            "insert into public.investor_interests (opportunity_id, investor_id, acknowledged_non_binding) values ($1, $2, true)",
            [ids.oppPublished, ids["inv2@correo.test"]],
          ),
        );
        expect(e2?.code).toBe("42501");
      });
    });
  });

  describe("Operaciones, poderes y comisiones", () => {
    it("calcula la comisión y nunca la marca como cobrada automáticamente", async () => {
      await asUser(db, u.coordinador_operaciones, async () => {
        const op = await db.query(
          "insert into public.operations (case_file_id, operation_value) values ($1, 30000) returning id, code",
          [ids.caseA],
        );
        expect(op.rows[0].code).toMatch(/^OPR-\d{4}-\d{4}$/);
        const c = await db.query(
          `insert into public.commissions (operation_id, payer_type, payer_owner_id, base_amount, rate_percent)
           values ($1, 'propietario', $2, 30000, 10) returning id, total_amount, balance_amount, status`,
          [op.rows[0].id, ids.ownerA],
        );
        expect(Number(c.rows[0].total_amount)).toBe(3000);
        const cid = c.rows[0].id;

        await db.query("insert into public.commission_movements (commission_id, kind, amount, movement_date) values ($1, 'factura', 3000, current_date)", [cid]);
        await db.query("insert into public.commission_movements (commission_id, kind, amount, movement_date) values ($1, 'cobro', 3000, current_date)", [cid]);
        const after = await db.query("select status, invoiced_amount, collected_amount, balance_amount from public.commissions where id = $1", [cid]);
        expect(after.rows[0].status).toBe("estimada");
        expect(Number(after.rows[0].collected_amount)).toBe(3000);
        expect(Number(after.rows[0].balance_amount)).toBe(0);
      });
    });

    it("no permite marcar como cobrada una comisión con saldo pendiente", async () => {
      await asUser(db, u.coordinador_operaciones, async () => {
        const op = await db.query("insert into public.operations (case_file_id, operation_value) values ($1, 50000) returning id", [ids.caseA]);
        const err = await pgError(db, () =>
          db.query(
            `insert into public.commissions (operation_id, payer_type, payer_investor_id, base_amount, rate_percent, status, invoiced_amount)
             values ($1, 'inversionista', $2, 50000, 1, 'cobrada', 500)`,
            [op.rows[0].id, ids["inv1@correo.test"]],
          ),
        );
        expect(err?.code).toBe("23514");
      });
    });

    it("no permite usar un poder vencido o revocado", async () => {
      await asUser(db, u.coordinador_operaciones, async () => {
        const inv = ids["inv1@correo.test"];
        const op = await db.query("insert into public.operations (case_file_id) values ($1) returning id", [ids.caseA]);
        const poa = await db.query(
          `insert into public.powers_of_attorney (investor_id, poa_type, notary, granted_on, expires_on, powers_description)
           values ($1, 'especial', 'Notaría 1 Quito', current_date - 400, current_date - 1, 'Firmar escritura de anticresis') returning id`,
          [inv],
        );
        const err = await pgError(db, () =>
          db.query("insert into public.operation_investors (operation_id, investor_id, represented_by_poa) values ($1, $2, $3)", [op.rows[0].id, inv, poa.rows[0].id]),
        );
        expect(err?.message).toMatch(/no está vigente/);
      });
    });

    it("roles sin permiso no ven comisiones", async () => {
      await asUser(db, u.analista_documental, async () => {
        const { rows } = await db.query("select id from public.commissions");
        expect(rows).toEqual([]);
      });
    });
  });

  describe("Auditoría y notificaciones", () => {
    it("la bitácora registra nombres de campos, nunca valores personales", async () => {
      await asUserCommit(db, u.ownerA, () =>
        db.query("update public.owners set phone = '0999999999' where profile_id = $1", [u.ownerA]),
      );
      const { rows } = await db.query(
        "select changed_fields, metadata::text as meta from public.audit_logs where table_name = 'owners' and action = 'UPDATE' order by id desc limit 1",
      );
      expect(rows[0].changed_fields).toContain("phone");
      expect(rows[0].meta).not.toContain("0999999999");
    });

    it("solo quien tiene permiso puede leer la bitácora y nadie puede modificarla", async () => {
      await asUser(db, u.ownerA, async () => {
        const { rows } = await db.query("select id from public.audit_logs");
        expect(rows).toEqual([]);
      });
      await asUser(db, u.admin, async () => {
        const { rows } = await db.query("select id from public.audit_logs limit 1");
        expect(rows.length).toBe(1);
        const err = await pgError(db, () => db.query("delete from public.audit_logs"));
        expect(err?.code).toBe("42501");
      });
    });

    it("un usuario no ve notificaciones ajenas ni puede crearlas", async () => {
      await asUser(db, u.ownerB, async () => {
        const mine = await db.query("select user_id from public.notifications");
        expect(mine.rows.every((r) => r.user_id === u.ownerB)).toBe(true);
        const err = await pgError(db, () => db.query("select public.notify_user($1, 'x', 'y', '/')", [u.ownerA]));
        expect(err?.code).toBe("42501");
      });
    });
  });

  describe("Indicadores del panel", () => {
    it("muestra cada indicador solo con el permiso correspondiente", async () => {
      const admin = await asUser(db, u.admin, () => db.query("select public.dashboard_metrics() as m"));
      expect(admin.rows[0].m.cases_total).toBe(2);
      expect(admin.rows[0].m.investors_approved).toBe(1);
      expect(admin.rows[0].m.opportunities_published).toBe(1);

      const analyst = await asUser(db, u.analista_documental, () => db.query("select public.dashboard_metrics() as m"));
      expect(analyst.rows[0].m.cases_total).toBe(2);
      expect(analyst.rows[0].m.commissions_generated).toBeNull();
      expect(analyst.rows[0].m.investors_total).toBeNull();
    });

    it("propietarios e inversionistas no pueden consultar los indicadores", async () => {
      await asUser(db, u.ownerA, async () => {
        const err = await pgError(db, () => db.query("select public.dashboard_metrics()"));
        expect(err?.code).toBe("42501");
      });
    });
  });

  describe("Almacenamiento de archivos", () => {
    it("el propietario sube archivos solo a la carpeta de su propia solicitud", async () => {
      await asUser(db, u.ownerA, async () => {
        const ok = await db.query(
          "insert into storage.objects (bucket_id, name) values ('documentos', $1)",
          [`solicitudes/${ids.appA}/foto.jpg`],
        );
        expect(ok.rowCount).toBe(1);
        const err = await pgError(db, () =>
          db.query("insert into storage.objects (bucket_id, name) values ('documentos', $1)", [`solicitudes/${ids.appB}/foto.jpg`]),
        );
        expect(err?.code).toBe("42501");
      });
    });

    it("un inversionista no puede leer documentos de propietarios", async () => {
      await db.query("insert into storage.objects (bucket_id, name) values ('documentos', $1)", [`solicitudes/${ids.appA}/escritura.pdf`]);
      await asUser(db, u.invApproved, async () => {
        const { rows } = await db.query("select name from storage.objects where bucket_id = 'documentos'");
        expect(rows).toEqual([]);
      });
    });
  });
});
