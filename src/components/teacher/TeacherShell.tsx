"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

const tabs = [
  { href: "/teacher/generate", label: "Generate Questions" },
  { href: "/teacher/kb-picker", label: "KB Picker" },
  { href: "/teacher/quick-worksheet", label: "Quick Worksheet" },
  { href: "/teacher/review", label: "Review" },
] as const;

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

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="text-sm font-medium text-slate-500 hover:text-brand">
              ← Vedora Worksheet Generator
            </Link>
            <nav
              className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
              aria-label="Teacher navigation"
            >
              {tabs.map((tab) => {
                const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={cn(
                      "rounded-lg px-4 py-2 text-sm font-medium transition",
                      active
                        ? "bg-white text-brand shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          {headerExtra}
        </div>
      </header>

      <main className={cn("mx-auto space-y-6 p-6 pb-24", wide ? "max-w-3xl" : "max-w-3xl")}>
        {children}
      </main>
    </div>
  );
}
