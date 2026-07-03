import Link from "next/link";
import { cn } from "@/lib/utils/cn";

type SubjectMode = "math" | "physics";

const modeStyles: Record<
  SubjectMode,
  {
    border: string;
    iconBg: string;
    iconColor: string;
    cta: string;
    ring: string;
    glow: string;
  }
> = {
  math: {
    border: "border-brand/20 hover:border-brand/40",
    iconBg: "bg-brand-soft",
    iconColor: "text-brand",
    cta: "text-brand group-hover:text-brand",
    ring: "focus-visible:ring-brand/40",
    glow: "group-hover:shadow-brand/10",
  },
  physics: {
    border: "border-physics/20 hover:border-physics/40",
    iconBg: "bg-physics-soft",
    iconColor: "text-physics",
    cta: "text-physics group-hover:text-physics",
    ring: "focus-visible:ring-physics/40",
    glow: "group-hover:shadow-physics/10",
  },
};

function MathIcon() {
  return (
    <svg
      className="h-7 w-7"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M4 7h16M4 12h10M4 17h14" strokeLinecap="round" />
      <path
        d="M18 10l2 2-2 2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhysicsIcon() {
  return (
    <svg
      className="h-7 w-7"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <circle cx="12" cy="12" r="2.5" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.5"
        transform="rotate(60 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.5"
        transform="rotate(120 12 12)"
      />
    </svg>
  );
}

export function SubjectCard({
  mode,
  title,
  description,
  cta,
  href,
}: {
  mode: SubjectMode;
  title: string;
  description: string;
  cta: string;
  href: string;
}) {
  const styles = modeStyles[mode];
  const Icon = mode === "math" ? MathIcon : PhysicsIcon;

  return (
    <Link
      href={href}
      className={cn(
        "group card-lift flex flex-col rounded-2xl border bg-white p-6 shadow-sm",
        "focus-visible:outline-none focus-visible:ring-2",
        styles.border,
        styles.ring,
        styles.glow,
        "hover:shadow-lg"
      )}
    >
      <div
        className={cn(
          "mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
          styles.iconBg,
          styles.iconColor
        )}
      >
        <Icon />
      </div>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      <span
        className={cn(
          "mt-4 inline-flex items-center gap-1 text-sm font-semibold transition",
          styles.cta
        )}
      >
        {cta}
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
