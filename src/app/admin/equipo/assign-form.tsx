"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { INTERNAL_ROLES } from "@/lib/domain/roles";
import { assignRole, type TeamState } from "./actions";

export function AssignRoleForm() {
  const [state, action, pending] = useActionState(assignRole, {} as TeamState);
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <Field label="Correo de la persona" htmlFor="email">
          <Input id="email" name="email" type="email" required placeholder="nombre@habitatcapital.ec" />
        </Field>
        <Field label="Rol" htmlFor="role">
          <Select id="role" name="role" required defaultValue="">
            <option value="" disabled>Seleccione…</option>
            {INTERNAL_ROLES.map((r) => (
              <option key={r.code} value={r.code}>{r.name}</option>
            ))}
          </Select>
        </Field>
        <Button type="submit" disabled={pending}>{pending ? "Asignando…" : "Asignar rol"}</Button>
      </div>
    </form>
  );
}
