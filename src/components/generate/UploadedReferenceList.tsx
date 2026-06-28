"use client";

import { MathText } from "@/components/MathText";
import type { UploadedReference } from "@/generation/types";

function truncate(text: string, max = 200) {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

export function UploadedReferenceList({
  references,
  pinnedIds,
  onTogglePin,
}: {
  references: UploadedReference[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}) {
  if (!references.length) return null;

  const mcqCount = references.filter((r) => r.question_type === "mcq").length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Reference questions (from your file)</h2>
      <p className="mt-1 text-xs text-slate-500">
        {references[0]?.source_file} · {references.length} question(s) · auto-profiled metadata
        {mcqCount > 0 && ` · ${mcqCount} MCQ`}
      </p>
      {mcqCount > 0 && (
        <p className="mt-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-800">
          MCQ detected — generation will use MCQ format when these exemplars are pinned or selected.
        </p>
      )}
      <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
        {references.map((q) => {
          const pinned = pinnedIds.includes(q.id);
          const sourceLabel = q.source_label ?? q.exam_context;
          return (
            <li
              key={q.id}
              className="rounded-lg border border-violet-100 bg-violet-50/50 p-3 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-violet-700">Q{q.question_number}</span>
                {q.question_type && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 uppercase text-amber-800">
                    {q.question_type.replace(/_/g, " ")}
                  </span>
                )}
                {q.difficulty && (
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-slate-700">
                    {q.difficulty}
                  </span>
                )}
                {q.bloom_level && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-800">
                    {q.bloom_level}
                  </span>
                )}
                {q.cognitive_move && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
                    {q.cognitive_move.slice(0, 40)}
                    {q.cognitive_move.length > 40 ? "…" : ""}
                  </span>
                )}
                {sourceLabel && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500" title="Source label (display only)">
                    {sourceLabel}
                  </span>
                )}
                <label className="ml-auto flex items-center gap-1 text-violet-700">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={() => onTogglePin(q.id)}
                  />
                  Pin
                </label>
              </div>
              {q.concepts?.length ? (
                <p className="mt-1 text-xs text-slate-500">
                  Concepts: {q.concepts.join(" · ")}
                </p>
              ) : null}
              <p className="mt-2 text-slate-700">
                <MathText text={truncate(q.body)} />
              </p>
              {q.options?.length ? (
                <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
                  {q.options.map((o) => (
                    <li key={o.key}>
                      <span className="font-medium">{o.key})</span>{" "}
                      <MathText text={truncate(o.text, 120)} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
