import type { ComponentProps, ReactNode } from "react";

const control =
  "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-[0.95rem] text-ink shadow-sm transition-colors placeholder:text-slate-400 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-100 aria-[invalid=true]:border-red-600";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-navy-900">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className = "", invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={`${control} border-line ${className}`}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && props.id ? `${props.id}-error` : props.id ? `${props.id}-hint` : undefined}
      {...props}
    />
  );
}

export function Select({ className = "", invalid, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return <select className={`${control} border-line ${className}`} aria-invalid={invalid || undefined} {...props} />;
}

export function Textarea({ className = "", invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return <textarea className={`${control} border-line ${className}`} aria-invalid={invalid || undefined} {...props} />;
}

export function Checkbox({
  id,
  name,
  children,
  error,
  defaultChecked,
}: {
  id: string;
  name: string;
  children: ReactNode;
  error?: string;
  defaultChecked?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink">
        <input
          id={id}
          name={name}
          type="checkbox"
          defaultChecked={defaultChecked}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-line accent-navy-900"
          aria-invalid={error ? true : undefined}
        />
        <span>{children}</span>
      </label>
      {error && (
        <p className="mt-1 pl-8 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
