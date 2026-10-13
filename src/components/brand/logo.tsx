import Link from "next/link";

/** Isotipo: techo a dos aguas sobre una base sólida, con acento dorado. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="9" className="fill-navy-900" />
      <path d="M9 19.5 20 10l11 9.5" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-gold-400" />
      <path d="M13 18v12h14V18" fill="none" strokeWidth="2.4" strokeLinejoin="round" className="stroke-white" />
      <path d="M18 30v-6h4v6" fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-white" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  const text = tone === "dark" ? "text-navy-900" : "text-white";
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="HÁBITAT CAPITAL, inicio">
      <LogoMark />
      <span className={`leading-none ${text}`}>
        <span className="block font-display text-[1.05rem] font-semibold tracking-[0.14em]">HÁBITAT</span>
        <span className="block text-[0.62rem] font-semibold tracking-[0.42em] text-gold-500">CAPITAL</span>
      </span>
    </Link>
  );
}
