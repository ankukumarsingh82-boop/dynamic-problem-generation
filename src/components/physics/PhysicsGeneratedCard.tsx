"use client";

import { MathText } from "@/components/MathText";
import { SolutionDisplay } from "@/components/SolutionDisplay";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import type { PhysicsGeneratedQuestion } from "@/physics/types";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function PhysicsGeneratedCard({
  q,
  cartSnapshot,
}: {
  q: PhysicsGeneratedQuestion;
  cartSnapshot?: WorksheetQuestionSnapshot;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-brand">{q.exam_tier}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 uppercase text-slate-600">
          {q.question_type.replace(/_/g, " ")}
        </span>
        <span>Ref: {q.reference_label}</span>
        <span>Mutation: {q.mutation}</span>
        <span>Novelty: {q.novelty_score}%</span>
        {q.validation && (
          <>
            <span className={q.validation.P ? "text-green-700" : "text-amber-700"}>
              P={q.validation.P}
            </span>
            <span className={q.validation.C ? "text-green-700" : "text-amber-700"}>
              C={q.validation.C}
            </span>
            <span className={q.validation.L ? "text-green-700" : "text-amber-700"}>
              L={q.validation.L}
            </span>
          </>
        )}
        {q.rgd_enabled && q.validation?.rgd && (
          <>
            <span
              className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700"
              title={`Ref: ${q.validation.rgd.reference_path.join(" → ")} · Gen: ${q.validation.rgd.generated_path.join(" → ")}`}
            >
              RGD={q.validation.rgd.rgd}
            </span>
            <span className="text-indigo-600">
              CPS={(q.validation.rgd.cps * 100).toFixed(0)}%
            </span>
          </>
        )}
        {q.verification_passed && <span className="text-green-700">✓ verified</span>}
        {q.diagram_spec?.description && (
          <span
            className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-700"
            title={q.diagram_spec.description}
          >
            diagram spec
          </span>
        )}
        {q.teacher_directive?.preset && (
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">
            {q.teacher_directive.preset.replace(/_/g, " ")}
          </span>
        )}
        {q.validation && (
          <span className={q.validation.C ? "text-green-700" : "text-amber-700"}>
            Self-play {q.validation.C ? "OK" : "check"}
          </span>
        )}
        </div>
        {cartSnapshot && <WorksheetSelectCheckbox snapshot={cartSnapshot} />}
      </div>

      <div className="mt-3 text-sm leading-relaxed text-slate-800">
        <MathText text={q.body} />
      </div>

      {q.options && q.options.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {q.options.map((o) => (
            <li
              key={o.key}
              className={
                q.correct_option?.toUpperCase() === o.key.toUpperCase()
                  ? "rounded-lg border border-green-200 bg-green-50/60 px-3 py-2"
                  : "px-3 py-2"
              }
            >
              <span className="font-semibold text-brand">{o.key})</span>{" "}
              <MathText text={o.text} />
            </li>
          ))}
        </ul>
      )}

      {q.question_type === "mcq" && (!q.options || q.options.length < 4) && (
        <p className="mt-2 text-xs text-amber-700">
          MCQ options missing — regenerate or edit before use in a worksheet.
        </p>
      )}

      {q.diagram_spec?.description && (
        <p className="mt-3 rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-800">
          <span className="font-medium">Diagram ({q.diagram_spec.type}): </span>
          {q.diagram_spec.description}
        </p>
      )}

      <SolutionDisplay steps={q.solution_steps} answer={q.answer} />
    </article>
  );
}
