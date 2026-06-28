"use client";

import { useState } from "react";
import { MathText } from "@/components/MathText";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import type { GeneratedQuestionDraft, KbQuestionEnriched } from "@/generation/types";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function GeneratedQuestionCard({
  index,
  question,
  references,
  cartSnapshot,
}: {
  index: number;
  question: GeneratedQuestionDraft;
  references: KbQuestionEnriched[];
  cartSnapshot?: WorksheetQuestionSnapshot;
}) {
  const [showSolution, setShowSolution] = useState(false);
  const ref = references[0];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand">
          Generated Q{index}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 uppercase text-slate-600">
          {question.question_type.replace(/_/g, " ")}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
          {question.difficulty}
        </span>
        {question.validation.self_play_consistent != null && (
          <span
            className={`rounded-full px-2.5 py-1 ${
              question.validation.self_play_consistent
                ? "bg-green-50 text-green-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            Self-play {question.validation.self_play_consistent ? "OK" : "check"}
          </span>
        )}
        </div>
        {cartSnapshot && <WorksheetSelectCheckbox snapshot={cartSnapshot} />}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-800">
        <MathText text={question.body} />
      </p>
      {question.options && question.options.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm">
          {question.options.map((o) => (
            <li key={o.key}>
              <span className="font-semibold text-brand">{o.key})</span>{" "}
              <MathText text={o.text} />
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="mt-3 text-sm font-medium text-brand underline"
        onClick={() => setShowSolution((s) => !s)}
      >
        {showSolution ? "Hide solution" : "Show solution steps + answer"}
      </button>
      {showSolution && (
        <div className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          <ol className="list-decimal space-y-1 pl-5">
            {question.solution_steps.map((step, i) => (
              <li key={i}>
                <MathText text={step} />
              </li>
            ))}
          </ol>
          <p className="mt-2 font-medium">
            Answer: <MathText text={question.answer} />
          </p>
        </div>
      )}
      {ref && (
        <p className="mt-3 text-xs text-slate-400">
          Ref style: {ref.source_book ?? "KB"} Q{ref.question_number}
          {ref.question_id ? ` · id ${ref.question_id.slice(0, 8)}…` : ""} · p.
          {ref.page_number}
        </p>
      )}
    </article>
  );
}
