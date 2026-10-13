import { Check } from "lucide-react";
import { CASE_STATUS_INFO, STAGES, stageIndex, type CaseStatus } from "@/lib/domain/case-status";

/** Barra de etapas del expediente, en lenguaje sencillo. */
export function CaseProgress({ status }: { status: CaseStatus }) {
  const info = CASE_STATUS_INFO[status];
  const current = stageIndex(status);
  const closedNegative = status === "no_viable" || status === "cancelada";

  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Etapas del expediente">
      {STAGES.map((s, i) => {
        const done = !closedNegative && (i < current || (info.terminal && i === current));
        const active = !closedNegative && i === current && !info.terminal;
        return (
          <li key={s.key} className="min-w-0">
            <div
              className={`h-1.5 rounded-full ${done ? "bg-gold-500" : active ? "bg-navy-700" : "bg-line"}`}
              aria-hidden="true"
            />
            <p className={`mt-2 hidden truncate text-[0.7rem] sm:block ${active ? "font-semibold text-navy-900" : "text-muted"}`}>
              {done && <Check className="mr-0.5 inline h-3 w-3 text-gold-600" aria-hidden="true" />}
              {s.label}
            </p>
            <span className="sr-only">
              {s.label}: {done ? "completada" : active ? "en curso" : "pendiente"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
