"use client";

import { cn } from "@/lib/utils/cn";

export type ReviewStatusFilter = "PENDING" | "APPROVED";

export function ReviewStatusTabs({
  value,
  onChange,
}: {
  value: ReviewStatusFilter;
  onChange: (status: ReviewStatusFilter) => void;
}) {
  const tabs: { id: ReviewStatusFilter; label: string }[] = [
    { id: "PENDING", label: "Pending" },
    { id: "APPROVED", label: "Approved" },
  ];

  return (
    <div
      className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
      role="tablist"
      aria-label="Draft status filter"
    >
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition",
              active
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
