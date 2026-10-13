import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";

export const ADMIN_URL = process.env.TEST_DATABASE_URL ?? "";
export const DB_NAME = "habitat_rls_test";

const root = path.resolve(__dirname, "../..");

function withDatabase(url: string, db: string) {
  const u = new URL(url);
  u.pathname = `/${db}`;
  return u.toString();
}

/** Crea una base limpia con el stub de Supabase y todas las migraciones. */
export async function resetDatabase() {
  const admin = new Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${DB_NAME} with (force)`);
  await admin.query(`create database ${DB_NAME}`);
  await admin.end();

  const db = new Client({ connectionString: withDatabase(ADMIN_URL, DB_NAME) });
  await db.connect();
  await db.query(readFileSync(path.join(root, "tests/db/supabase-stub.sql"), "utf8"));
  const dir = path.join(root, "supabase/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.query(readFileSync(path.join(dir, file), "utf8"));
  }
  await db.end();
}

export async function connect() {
  const c = new Client({ connectionString: withDatabase(ADMIN_URL, DB_NAME) });
  await c.connect();
  return c;
}

/** Ejecuta `fn` como un usuario autenticado (con RLS) dentro de una transacción revertida. */
export async function asUser<T>(c: Client, userId: string | null, fn: () => Promise<T>): Promise<T> {
  await c.query("begin");
  try {
    if (userId) {
      await c.query("set local role authenticated");
      await c.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: "authenticated" }),
      ]);
    } else {
      await c.query("set local role anon");
    }
    return await fn();
  } finally {
    await c.query("rollback");
  }
}

/** Igual que asUser pero confirma los cambios. */
export async function asUserCommit<T>(c: Client, userId: string, fn: () => Promise<T>): Promise<T> {
  await c.query("begin");
  try {
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: userId, role: "authenticated" }),
    ]);
    const r = await fn();
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback");
    throw e;
  }
}

/** Simula el registro en Supabase Auth. */
export async function createUser(c: Client, email: string, meta: Record<string, unknown> = {}) {
  const { rows } = await c.query(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, JSON.stringify(meta)],
  );
  return rows[0].id as string;
}

export async function grantRole(c: Client, userId: string, role: string) {
  await c.query(
    "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where code = $2",
    [userId, role],
  );
}

/** Devuelve el error de Postgres lanzado por `fn`, o null si no falla. */
export async function pgError(c: Client, fn: () => Promise<unknown>) {
  await c.query("savepoint t");
  try {
    await fn();
    await c.query("release savepoint t");
    return null;
  } catch (e) {
    await c.query("rollback to savepoint t");
    return e as { code?: string; message: string };
  }
}
