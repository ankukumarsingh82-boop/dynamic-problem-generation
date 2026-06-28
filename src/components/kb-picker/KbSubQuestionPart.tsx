"use client";

import { MathText } from "@/components/MathText";
import { KbOptionsList } from "@/components/kb-picker/KbOptionsList";
import { truncateMathText } from "@/lib/math/truncate-math";
import type { KbQuestionSubPart } from "@/lib/kb/client";

export function KbSubQuestionPart({ part }: { part: KbQuestionSubPart }) {
  const label = part.question_number ?? "sub";
  const body = part.body ?? part.latex_body ?? "";

  return (
    <li className="rounded-lg border border-slate-100 bg-slate-50/80 p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-brand">{label}</span>
        {part.question_type && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium uppercase text-amber-700">
            {part.question_type.replace(/_/g, " ")}
          </span>
        )}
        {part.marks != null && (
          <span className="text-slate-400">{part.marks} mark(s)</span>
        )}
      </div>
      {body && (
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          <MathText text={truncateMathText(body, 280)} />
        </p>
      )}
      {part.options && part.options.length > 0 && <KbOptionsList options={part.options} />}
      {part.correct_option && process.env.NODE_ENV === "development" && (
        <p className="mt-2 text-xs text-slate-400">Correct (dev): {part.correct_option}</p>
      )}
    </li>
  );
}
