"use client";

import { useEffect, useState } from "react";
import type { PhysicsExamTier } from "@/physics/types";

export interface PhysicsReferenceRow {
  id: string;
  body: string;
  source: string;
  exam_tier: string;
  difficulty: string;
  official_answer: string;
  tags: string[];
}

export function PhysicsReferenceList({
  topicSlug,
  examTier,
  pinnedIds,
  onTogglePin,
  hidden = false,
}: {
  topicSlug: string;
  examTier: PhysicsExamTier;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  hidden?: boolean;
}) {
  const [questions, setQuestions] = useState<PhysicsReferenceRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ topicSlug, examTier });
    fetch(`/api/physics/references?${qs}`)
      .then((r) => r.json())
      .then((d: { questions?: PhysicsReferenceRow[] }) => setQuestions(d.questions ?? []))
      .finally(() => setLoading(false));
  }, [topicSlug, examTier]);

  if (hidden) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Seed questions (Layer 1)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Pin up to 3 references — KB seeds or uploads. Path A mutates the reference into a novel
        verified question.
      </p>
      {loading && <p className="mt-3 text-sm text-slate-500">Loading…</p>}
      {!loading && questions.length === 0 && (
        <p className="mt-3 text-sm text-amber-700">No seed questions for this topic/exam.</p>
      )}
      <ul className="mt-3 max-h-[28rem] space-y-3 overflow-y-auto">
        {questions.map((q) => {
          const pinned = pinnedIds.includes(q.id);
          return (
            <li
              key={q.id}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {q.source} · {q.exam_tier} · {q.difficulty}
                  </p>
                  <p className="mt-1 text-slate-800">{q.body}</p>
                  <p className="mt-1 text-xs text-slate-500">Ans: {q.official_answer}</p>
                </div>
                <label className="flex shrink-0 items-center gap-1 text-xs font-medium text-brand">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={() => onTogglePin(q.id)}
                  />
                  Pin
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
