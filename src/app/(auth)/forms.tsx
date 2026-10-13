"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { requestPasswordReset, signIn, signUp, updatePassword, type FormState } from "./actions";

const initial: FormState = {};

function Submit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <Button type="submit" className="w-full" size="lg" disabled={pending} aria-busy={pending}>
      {pending ? "Procesando…" : children}
    </Button>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, initial);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}
      <input type="hidden" name="siguiente" value={next} />
      <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} invalid={!!state.errors?.email} />
      </Field>
      <Field label="Contraseña" htmlFor="password" error={state.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required invalid={!!state.errors?.password} />
      </Field>
      <div className="text-right text-sm">
        <Link href="/recuperar" className="font-medium text-navy-700 underline-offset-4 hover:underline">
          ¿Olvidó su contraseña?
        </Link>
      </div>
      <Submit pending={pending}>Ingresar</Submit>
    </form>
  );
}

export function RegisterForm({ defaultKind }: { defaultKind: "propietario" | "inversionista" | "" }) {
  const [state, action, pending] = useActionState(signUp, initial);

  if (state.ok) {
    return (
      <Alert tone="success" title="Revise su correo">
        <p>{state.message}</p>
        <p>Si no lo encuentra, revise la carpeta de correo no deseado.</p>
      </Alert>
    );
  }

  const kind = state.values?.kind ?? defaultKind;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}

      <fieldset>
        <legend className="text-sm font-semibold text-navy-900">¿Cómo desea participar?</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {[
            { value: "propietario", title: "Propietario", text: "Necesito capital" },
            { value: "inversionista", title: "Inversionista", text: "Quiero invertir" },
          ].map((o) => (
            <label
              key={o.value}
              className="relative cursor-pointer rounded-xl border border-line bg-white p-4 shadow-sm has-[:checked]:border-navy-700 has-[:checked]:ring-2 has-[:checked]:ring-navy-100"
            >
              <input type="radio" name="kind" value={o.value} defaultChecked={kind === o.value} className="peer sr-only" />
              <span className="block font-semibold text-navy-900">{o.title}</span>
              <span className="block text-xs text-muted">{o.text}</span>
              <span className="absolute right-3 top-3 hidden h-2.5 w-2.5 rounded-full bg-gold-500 peer-checked:block" aria-hidden="true" />
            </label>
          ))}
        </div>
        {state.errors?.kind && <p className="mt-1 text-sm text-red-700" role="alert">{state.errors.kind}</p>}
      </fieldset>

      <Field label="Nombres y apellidos" htmlFor="fullName" error={state.errors?.fullName}>
        <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} invalid={!!state.errors?.fullName} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} invalid={!!state.errors?.email} />
        </Field>
        <Field label="Teléfono" htmlFor="phone" hint="Ej. 0991234567" error={state.errors?.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" required defaultValue={state.values?.phone} invalid={!!state.errors?.phone} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Contraseña" htmlFor="password" hint="Mínimo 10 caracteres, con letras y números." error={state.errors?.password}>
          <Input id="password" name="password" type="password" autoComplete="new-password" required invalid={!!state.errors?.password} />
        </Field>
        <Field label="Repita la contraseña" htmlFor="passwordConfirm" error={state.errors?.passwordConfirm}>
          <Input id="passwordConfirm" name="passwordConfirm" type="password" autoComplete="new-password" required invalid={!!state.errors?.passwordConfirm} />
        </Field>
      </div>

      <div className="space-y-3 rounded-xl bg-sand-100 p-4">
        <Checkbox id="acceptsPrivacy" name="acceptsPrivacy" error={state.errors?.acceptsPrivacy}>
          He leído y acepto el{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold text-navy-700 underline">aviso de privacidad</Link> y los{" "}
          <Link href="/terminos" target="_blank" className="font-semibold text-navy-700 underline">términos de uso</Link>, y autorizo el
          tratamiento de mis datos para gestionar mi solicitud.
        </Checkbox>
        <Checkbox id="acceptsMarketing" name="acceptsMarketing">
          Deseo recibir información comercial de HÁBITAT CAPITAL (opcional).
        </Checkbox>
      </div>

      <Submit pending={pending}>Crear cuenta</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}
      <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} invalid={!!state.errors?.email} />
      </Field>
      <Submit pending={pending}>Enviar enlace</Submit>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}
      <Field label="Nueva contraseña" htmlFor="password" hint="Mínimo 10 caracteres, con letras y números." error={state.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required invalid={!!state.errors?.password} />
      </Field>
      <Field label="Repita la nueva contraseña" htmlFor="passwordConfirm" error={state.errors?.passwordConfirm}>
        <Input id="passwordConfirm" name="passwordConfirm" type="password" autoComplete="new-password" required invalid={!!state.errors?.passwordConfirm} />
      </Field>
      <Submit pending={pending}>Guardar contraseña</Submit>
    </form>
  );
}
