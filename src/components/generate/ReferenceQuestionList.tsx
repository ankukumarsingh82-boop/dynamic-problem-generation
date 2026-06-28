"use client";

import { useEffect, useState } from "react";
import { MathText } from "@/components/MathText";
import type { Difficulty, QuestionTypeFilter } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";

function truncate(text: string, max = 200) {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

export function ReferenceQuestionList({
  documentId,
  chapterNumber,
  difficulty,
  questionType,
  pinnedIds,
  onTogglePin,
}: {
  documentId: string;
  chapterNumber: number;
  difficulty: Difficulty;
  questionType: QuestionTypeFilter;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}) {
  const [questions, setQuestions] = useState<KbQuestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      documentId,
      chapterNumber: String(chapterNumber),
      difficulty,
      questionType,
      limit: "50",
    });
    fetch(`/api/kb/questions?${qs}`)
      .then((r) => r.json())
      .then((d: { questions?: KbQuestion[] }) => setQuestions(d.questions ?? []))
      .finally(() => setLoading(false));
  }, [documentId, chapterNumber, difficulty, questionType]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Reference questions (from KB)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Pin up to 3 exemplars across KB and uploaded file combined, or we pick 2–4 automatically on
        generate.
      </p>
      {loading && <p className="mt-3 text-sm text-slate-500">Loading references…</p>}
      {!loading && questions.length === 0 && (
        <p className="mt-3 text-sm text-amber-700">No tagged questions match these filters.</p>
      )}
      <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
        {questions.map((q) => {
          const id = q.question_id ?? `${q.question_number}-${q.page_number}`;
          const pinned = q.question_id ? pinnedIds.includes(q.question_id) : false;
          return (
            <li
              key={id}
              className="rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-brand">Q{q.question_number}</span>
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
                <span className="text-slate-400">p.{q.page_number}</span>
                {q.question_id && (
                  <label className="ml-auto flex items-center gap-1 text-brand">
                    <input
                      type="checkbox"
                      checked={pinned}
                      onChange={() => onTogglePin(q.question_id!)}
                    />
                    Pin
                  </label>
                )}
              </div>
              <p className="mt-2 text-slate-700">
                <MathText text={truncate(q.body)} />
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
