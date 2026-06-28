"use client";

import { sectionTotalMarks } from "@/lib/worksheet/section-builder";
import { WorksheetQuestionCard } from "@/components/worksheet/WorksheetQuestionCard";
import type {
  WorksheetQuestionItem,
  WorksheetQuestionSnapshot,
  WorksheetSection,
} from "@/types/worksheet";

export function WorksheetSectionBlock({
  section,
  startQuestionNumber,
  isEditing,
  showAnswerKey,
  worksheetId,
  onSectionChange,
  onQuestionChange,
  onReorder,
  onAiAccept,
}: {
  section: WorksheetSection;
  startQuestionNumber: number;
  isEditing: boolean;
  showAnswerKey: boolean;
  worksheetId: string;
  onSectionChange: (patch: Partial<WorksheetSection>) => void;
  onQuestionChange: (
    questionIndex: number,
    patch: Partial<WorksheetQuestionSnapshot>
  ) => void;
  onReorder: (from: number, to: number) => void;
  onAiAccept: (questionIndex: number, suggested: WorksheetQuestionSnapshot) => void;
}) {
  const total = sectionTotalMarks(section);
  const count = section.questions.length;

  return (
    <section className="space-y-4">
      {isEditing ? (
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-semibold"
          value={section.label}
          onChange={(e) => onSectionChange({ label: e.target.value })}
        />
      ) : (
        <h3 className="text-base font-semibold text-slate-800">{section.label}</h3>
      )}
      <p className="text-sm text-slate-500">
        {count} × {section.marksPerQuestion} = {total} marks
      </p>
      <div className="space-y-4">
        {section.questions.map((q, qi) => (
          <WorksheetQuestionCard
            key={q.id}
            item={q}
            number={startQuestionNumber + qi}
            isEditing={isEditing}
            showAnswerKey={showAnswerKey}
            worksheetId={worksheetId}
            canMoveUp={qi > 0}
            canMoveDown={qi < section.questions.length - 1}
            onMoveUp={() => onReorder(qi, qi - 1)}
            onMoveDown={() => onReorder(qi, qi + 1)}
            onChange={(patch) => onQuestionChange(qi, patch)}
            onAiAccept={(suggested) => onAiAccept(qi, suggested)}
          />
        ))}
      </div>
    </section>
  );
}

export function applyQuestionPatch(
  item: WorksheetQuestionItem,
  patch: Partial<WorksheetQuestionSnapshot>
): WorksheetQuestionItem {
  const base = item.editedContent ?? item.originalContent;
  const merged = { ...base, ...patch };
  return { ...item, editedContent: merged };
}

export function applyAiSuggestion(
  item: WorksheetQuestionItem,
  suggested: WorksheetQuestionSnapshot
): WorksheetQuestionItem {
  return {
    ...item,
    editedContent: { ...suggested, id: item.id, source: item.source },
  };
}
