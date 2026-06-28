"use client";

import { MathText } from "@/components/MathText";
import type { KbQuestionOption } from "@/lib/kb/client";

export function KbOptionsList({ options }: { options: KbQuestionOption[] }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {options.map((opt) => (
        <li key={opt.key} className="text-sm text-slate-700">
          <span className="font-semibold text-brand">{opt.key})</span>{" "}
          <MathText text={opt.text} />
        </li>
      ))}
    </ul>
  );
}
