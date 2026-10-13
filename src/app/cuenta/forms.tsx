"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createDataRequest, updateProfile, type AccountState } from "./actions";

export function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, {} as AccountState);
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombres y apellidos" htmlFor="fullName">
          <Input id="fullName" name="fullName" defaultValue={fullName} required autoComplete="name" />
        </Field>
        <Field label="Teléfono" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={phone} required type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
    </form>
  );
}

export function DataRequestForm() {
  const [state, action, pending] = useActionState(createDataRequest, {} as AccountState);
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}
      <Field label="Tipo de solicitud" htmlFor="requestType">
        <Select id="requestType" name="requestType" defaultValue="" required>
          <option value="" disabled>Seleccione…</option>
          <option value="acceso">Acceso: conocer qué datos tenemos</option>
          <option value="rectificacion">Rectificación: corregir datos</option>
          <option value="eliminacion">Eliminación de mis datos</option>
          <option value="oposicion">Oposición a un tratamiento</option>
          <option value="portabilidad">Portabilidad: recibir mis datos</option>
          <option value="suspension">Suspensión del tratamiento</option>
        </Select>
      </Field>
      <Field label="Detalle (opcional)" htmlFor="details">
        <Textarea id="details" name="details" rows={3} maxLength={4000} />
      </Field>
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Enviando…" : "Enviar solicitud"}</Button>
    </form>
  );
}
