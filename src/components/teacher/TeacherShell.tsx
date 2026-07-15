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
        <div className="mx-auto max-w-3xl px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <Link
                href="/"
                className="group inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-brand"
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
              <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
                {title}
              </h1>
            </div>
            <nav
              className="flex flex-wrap items-center gap-1.5"
              aria-label="Teacher navigation"
            >
              {navGroups.map((group, groupIndex) => (
                <div key={groupIndex} className="flex items-center gap-1.5">
                  {groupIndex > 0 && (
                    <span
                      aria-hidden
                      className="hidden h-4 w-px bg-slate-200 sm:block"
                    />
                  )}
                  <div className="flex gap-0.5 rounded-lg border border-slate-200 bg-slate-50/80 p-0.5">
                    {group.tabs.map((tab) => {
                      const active = isTabActive(pathname, tab.href);
                      return (
                        <Link
                          key={tab.href}
                          href={tab.href}
                          className={cn(
                            "rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-200 sm:px-3",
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
          {(subtitle || headerExtra) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              {subtitle && (
                <p className="text-xs text-slate-500">{subtitle}</p>
              )}
              {headerExtra}
            </div>
          )}
        </div>
      </header>

      <main
        className={cn(
          "mx-auto space-y-5 p-4 pb-24 sm:p-6",
          wide ? "max-w-3xl" : "max-w-3xl"
        )}
      >
        {children}
      </main>
    </div>
  );
}
