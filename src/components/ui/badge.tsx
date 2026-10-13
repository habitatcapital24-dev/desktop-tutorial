import type { ReactNode } from "react";
import type { StatusTone } from "@/lib/domain/case-status";
import { CASE_STATUS_INFO, isCaseStatus } from "@/lib/domain/case-status";

const tones: Record<StatusTone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  info: "bg-navy-50 text-navy-700 ring-navy-100",
  progress: "bg-sky-50 text-sky-800 ring-sky-100",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  danger: "bg-red-50 text-red-800 ring-red-200",
  gold: "bg-gold-100 text-gold-700 ring-gold-200",
};

export function Badge({ tone = "neutral", children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {children}
    </span>
  );
}

export function CaseStatusBadge({ status }: { status: string }) {
  if (!isCaseStatus(status)) return <Badge>{status}</Badge>;
  const info = CASE_STATUS_INFO[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}
