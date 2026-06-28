"use client";

import { MathText } from "@/components/MathText";
import { KbOptionsList } from "@/components/kb-picker/KbOptionsList";
import { KbSubQuestionPart } from "@/components/kb-picker/KbSubQuestionPart";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import { truncateMathText } from "@/lib/math/truncate-math";
import type { KbQuestion } from "@/lib/kb/client";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function KbQuestionCard({
  question,
  actions,
  cartSnapshot,
  showDevCorrect = process.env.NODE_ENV === "development",
}: {
  question: KbQuestion;
  actions?: React.ReactNode;
  cartSnapshot?: WorksheetQuestionSnapshot | null;
  showDevCorrect?: boolean;
}) {
  const body = question.body ?? question.latex_body ?? "";
  const passage =
    question.case_passage?.trim() &&
    question.case_passage.trim() !== body.trim()
      ? question.case_passage.trim()
      : null;
  const subParts = question.sub_questions ?? [];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand">
            Q{question.question_number}
          </span>
          {question.question_type && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium uppercase text-amber-700">
              {question.question_type.replace(/_/g, " ")}
            </span>
          )}
          {question.difficulty && (
            <span className="rounded-full bg-slate-200 px-2.5 py-1 text-slate-700">
              {question.difficulty}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            p.{question.page_number}
          </span>
          {question.exercise && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
              {question.exercise}
            </span>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {cartSnapshot !== undefined && (
            <WorksheetSelectCheckbox snapshot={cartSnapshot} />
          )}
          <div className="flex shrink-0 items-start gap-2">
          {question.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={question.image_url}
              alt={`Question ${question.question_number}`}
              className="h-16 w-16 rounded-lg border border-slate-200 object-contain"
            />
          )}
          {actions}
          </div>
        </div>
      </div>
      {body && (
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          <MathText text={truncateMathText(body, 280)} />
        </p>
      )}
      {passage && (
        <p className="mt-2 border-l-2 border-brand/30 pl-3 text-sm italic text-slate-600">
          <MathText text={truncateMathText(passage, 280)} />
        </p>
      )}
      {question.options && question.options.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <KbOptionsList options={question.options} />
        </div>
      )}
      {subParts.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Sub-parts ({subParts.length})
          </p>
          <ul className="space-y-2">
            {subParts.map((part, i) => (
              <KbSubQuestionPart
                key={part.question_id ?? `${part.question_number ?? "sub"}-${i}`}
                part={part}
              />
            ))}
          </ul>
        </div>
      )}
      {showDevCorrect && question.correct_option && (
        <p className="mt-2 text-xs text-slate-400">
          Correct (dev): {question.correct_option}
        </p>
      )}
    </article>
  );
}
