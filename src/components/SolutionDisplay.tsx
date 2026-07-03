"use client";

import { useState } from "react";
import { MathText } from "@/components/MathText";
import { prepareSolutionAnswerForDisplay, prepareSolutionSteps } from "@/lib/math/normalize-solution";

export function SolutionDisplay({
  steps,
  answer,
  defaultOpen = false,
}: {
  steps: string[];
  answer: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const normalizedSteps = prepareSolutionSteps(steps);
  const normalizedAnswer = prepareSolutionAnswerForDisplay(answer);
  const hasSolution = normalizedSteps.length > 0 || normalizedAnswer.length > 0;

  if (!hasSolution) return null;

  return (
    <div className="mt-3">
      <button
        type="button"
        className="text-sm font-medium text-brand underline hover:opacity-80"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide solution" : "Show solution steps"}
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Solution</p>

          {normalizedSteps.length > 0 && (
            <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-800">
              {normalizedSteps.map((step, i) => (
                <li key={i} className="pl-1 marker:font-semibold marker:text-brand [&_.katex]:text-slate-800 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
                  <MathText text={step} normalizeBare />
                </li>
              ))}
            </ol>
          )}

          {normalizedAnswer && (
            <div
              className={`${
                normalizedSteps.length ? "mt-4 border-t border-slate-200 pt-3" : "mt-2"
              } flex flex-wrap items-baseline gap-x-2 gap-y-1`}
            >
              <span className="text-sm font-semibold text-slate-700">Final answer:</span>
              <span className="text-sm text-slate-900 [&_.katex]:text-base">
                <MathText text={normalizedAnswer} normalizeBare />
              </span>
            </div>
          )}
        </div>
      )}

      {!open && normalizedAnswer && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm text-slate-700">
          <span className="font-semibold">Answer:</span>
          <span className="[&_.katex]:text-base">
            <MathText text={normalizedAnswer} normalizeBare />
          </span>
        </p>
      )}
    </div>
  );
}
