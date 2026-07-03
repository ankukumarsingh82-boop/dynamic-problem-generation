"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

type NavMode = "math" | "physics" | "kb" | "review";

type NavTab = {
  href: string;
  label: string;
  mode: NavMode;
};

const navGroups: { tabs: NavTab[] }[] = [
  {
    tabs: [
      { href: "/teacher/generate", label: "Math Generate", mode: "math" },
      { href: "/teacher/physics/generate", label: "Physics", mode: "physics" },
    ],
  },
  {
    tabs: [{ href: "/teacher/kb-picker", label: "KB Picker", mode: "kb" }],
  },
  {
    tabs: [
      { href: "/teacher/review", label: "Math Review", mode: "review" },
      {
        href: "/teacher/physics/review",
        label: "Physics Review",
        mode: "review",
      },
    ],
  },
];

const activeModeStyles: Record<NavMode, string> = {
  math: "bg-white text-brand shadow-sm ring-1 ring-brand/20",
  physics: "bg-white text-physics shadow-sm ring-1 ring-physics/20",
  kb: "bg-white text-kb-700 shadow-sm ring-1 ring-kb/20",
  review: "bg-white text-slate-800 shadow-sm ring-1 ring-slate-200",
};

function isTabActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TeacherShell({
  title,
  subtitle,
  wide,
  headerExtra,
  children,
}: {
  title: string;
  subtitle?: string;
  wide?: boolean;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const headerTint = pathname.includes("/physics/")
    ? "border-physics/10"
    : pathname.includes("/kb-picker")
      ? "border-kb/10"
      : "border-slate-200";

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className={cn(
          "sticky top-0 z-20 border-b bg-white/80 backdrop-blur-md",
          headerTint
        )}
      >
        <div className="mx-auto max-w-3xl px-6 py-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand"
            >
              <span
                aria-hidden
                className="transition-transform group-hover:-translate-x-0.5"
              >
                ←
              </span>
              <span className="font-semibold text-slate-700 group-hover:text-brand">
                Vedora
              </span>
            </Link>
            <nav
              className="flex flex-wrap items-center gap-2"
              aria-label="Teacher navigation"
            >
              {navGroups.map((group, groupIndex) => (
                <div key={groupIndex} className="flex items-center gap-2">
                  {groupIndex > 0 && (
                    <span
                      aria-hidden
                      className="hidden h-5 w-px bg-slate-200 sm:block"
                    />
                  )}
                  <div className="flex gap-0.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1">
                    {group.tabs.map((tab) => {
                      const active = isTabActive(pathname, tab.href);
                      return (
                        <Link
                          key={tab.href}
                          href={tab.href}
                          className={cn(
                            "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 sm:px-4 sm:py-2 sm:text-sm",
                            active
                              ? cn(
                                  activeModeStyles[tab.mode],
                                  "animate-pill-slide"
                                )
                              : "text-slate-500 hover:bg-white/60 hover:text-slate-700"
                          )}
                        >
                          {tab.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
          {headerExtra}
        </div>
      </header>

      <main
        className={cn(
          "mx-auto space-y-6 p-6 pb-24",
          wide ? "max-w-3xl" : "max-w-3xl"
        )}
      >
        {children}
      </main>
    </div>
  );
}
