"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useWorksheetCart } from "@/context/WorksheetCartContext";

export function WorksheetCartBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { items, clear } = useWorksheetCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pathname.startsWith("/teacher")) return null;
  if (pathname.startsWith("/teacher/worksheet/")) return null;

  const count = items.length;

  const openWorksheet = async () => {
    if (count === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/worksheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: items }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        throw new Error(data.error ?? "Failed to create worksheet");
      }
      clear();
      router.push(`/teacher/worksheet/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create worksheet");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {count === 0 ? "No questions selected" : `${count} question${count === 1 ? "" : "s"} selected`}
          </p>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
        <button
          type="button"
          disabled={count === 0 || loading}
          onClick={() => void openWorksheet()}
          className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Creating…" : "Open Worksheet →"}
        </button>
      </div>
    </div>
  );
}
