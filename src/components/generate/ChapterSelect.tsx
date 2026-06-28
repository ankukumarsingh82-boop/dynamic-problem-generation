"use client";

import type { KbChapter } from "@/lib/kb/client";

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function ChapterSelect({
  chapters,
  loading,
  disabled,
  value,
  onChange,
}: {
  chapters: KbChapter[];
  loading?: boolean;
  disabled?: boolean;
  value: number | null;
  onChange: (n: number) => void;
}) {
  const empty = !loading && chapters.length === 0;

  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">Chapter *</span>
      <select
        className={selectClass}
        value={value ?? ""}
        disabled={disabled || loading || empty}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        <option value="">
          {loading
            ? "Loading chapters…"
            : empty
              ? "No chapters with questions for this book"
              : "Select chapter"}
        </option>
        {chapters.map((c) => (
          <option key={c.chapter_number} value={c.chapter_number}>
            Ch {c.chapter_number}
            {c.chapter_name ? ` — ${c.chapter_name}` : ""} ({c.question_count} Q)
          </option>
        ))}
      </select>
    </label>
  );
}
