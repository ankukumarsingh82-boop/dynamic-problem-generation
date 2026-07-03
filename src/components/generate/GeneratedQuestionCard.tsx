"use client";

import { MathText } from "@/components/MathText";
import { SolutionDisplay } from "@/components/SolutionDisplay";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import type { MathGeneratedQuestion } from "@/math/types";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function GeneratedQuestionCard({
  index,
  question,
  cartSnapshot,
}: {
  index: number;
  question: MathGeneratedQuestion;
  cartSnapshot?: WorksheetQuestionSnapshot;
}) {
  const selfPlayOk = question.validation.C === 1;
  const selfPlayChecked = question.validation.C !== undefined;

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
          {selfPlayChecked && (
            <span
              className={`rounded-full px-2.5 py-1 ${
                selfPlayOk ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              Self-play {selfPlayOk ? "OK" : "check"}
            </span>
          )}
          {question.validation.pedagogy && (
            <span
              className={`rounded-full px-2.5 py-1 ${
                question.validation.pedagogy.pass
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
              title={
                question.validation.pedagogy.violations.length
                  ? question.validation.pedagogy.violations.join(" · ")
                  : `Difficulty drift ${question.validation.pedagogy.difficulty_drift.toFixed(2)}`
              }
            >
              DD={question.validation.pedagogy.difficulty_drift.toFixed(1)}
            </span>
          )}
          {question.validation.rgd && (
            <span
              className="rounded-full bg-brand-soft px-2.5 py-1 text-brand"
              title={`Ref: ${question.validation.rgd.reference_path.join(" → ")} · Gen: ${question.validation.rgd.generated_path.join(" → ")}`}
            >
              RGD={question.validation.rgd.rgd}
            </span>
          )}
          {question.validation.narrative && (
            <span
              className={`rounded-full px-2.5 py-1 ${
                question.validation.narrative.pass
                  ? "bg-sky-50 text-sky-700"
                  : "bg-amber-50 text-amber-700"
              }`}
              title={
                question.validation.narrative.violations?.length
                  ? question.validation.narrative.violations.join(" · ")
                  : question.validation.narrative.stripped_core
              }
            >
              NQS={question.validation.narrative.nqs}/5
            </span>
          )}
          {question.teacher_directive?.preset && (
            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">
              {question.teacher_directive.preset.replace(/_/g, " ")}
            </span>
          )}
          {!question.verification_passed && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
              Review suggested
            </span>
          )}
        </div>
        {cartSnapshot && <WorksheetSelectCheckbox snapshot={cartSnapshot} />}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-800 [&_.katex-display]:my-2 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
        <MathText text={question.body} normalizeBare />
      </p>
      {question.options && question.options.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm">
          {question.options.map((o) => (
            <li key={o.key}>
              <span className="font-semibold text-brand">{o.key})</span>{" "}
              <MathText text={o.text} normalizeBare />
            </li>
          ))}
        </ul>
      )}
      <SolutionDisplay steps={question.solution_steps} answer={question.answer} />
      <p className="mt-3 text-xs text-slate-400">
        Ref style: {question.reference_label} · id {question.reference_id.slice(0, 8)}…
      </p>
    </article>
  );
}
