import { MathText } from "@/components/MathText";
import { sectionTotalMarks } from "@/lib/worksheet/section-builder";
import { displayQuestionContent, type WorksheetQuestionType } from "@/types/worksheet";
import type { WorksheetPaperPreset, WorksheetPrintMeta } from "@/types/worksheet-export";
import { CBSE_SECTION_INSTRUCTIONS } from "@/types/worksheet-export";
import type { WorksheetSection } from "@/types/worksheet";

function AnswerSpace({ type }: { type: WorksheetQuestionType }) {
  if (type === "mcq") return null;

  if (type === "short_answer") {
    return (
      <div className="mt-4 space-y-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border-b border-slate-300" />
        ))}
      </div>
    );
  }

  return (
    <div className="mt-4 h-28 rounded border border-dashed border-slate-300" />
  );
}

export function PrintQuestionPaper({
  sections,
  preset,
  meta,
}: {
  sections: WorksheetSection[];
  preset: WorksheetPaperPreset;
  meta: WorksheetPrintMeta;
}) {
  let questionNumber = 1;
  const flatNumbering = preset === "assignment";

  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <section key={section.id} className="worksheet-print-section space-y-4">
          {!flatNumbering && (
            <>
              <h2 className="text-base font-bold text-slate-900">{section.label}</h2>
              {preset === "cbse" && CBSE_SECTION_INSTRUCTIONS[section.id] && (
                <p className="text-xs italic text-slate-600">
                  {CBSE_SECTION_INSTRUCTIONS[section.id]}
                </p>
              )}
              {preset === "cbse" && (
                <p className="text-xs text-slate-600">
                  ({section.questions.length} question
                  {section.questions.length === 1 ? "" : "s"} × {section.marksPerQuestion} ={" "}
                  {sectionTotalMarks(section)} marks)
                </p>
              )}
            </>
          )}

          <div className="space-y-6">
            {section.questions.map((item) => {
              const content = displayQuestionContent(item);
              const num = questionNumber++;
              return (
                <article key={item.id} className="worksheet-print-question">
                  <p className="text-sm leading-relaxed text-slate-900">
                    <span className="font-semibold">{num}.</span>{" "}
                    <MathText text={content.body} />
                    {(preset === "cbse" || meta.showMarks) && (
                      <span className="ml-1 text-slate-500">[{item.marks}]</span>
                    )}
                  </p>

                  {content.options && content.options.length > 0 && (
                    <ul className="mt-2 space-y-1 pl-4 text-sm">
                      {content.options.map((o) => (
                        <li key={o.key}>
                          <span className="font-medium">{o.key})</span>{" "}
                          <MathText text={o.text} />
                        </li>
                      ))}
                    </ul>
                  )}

                  {preset === "assignment" && meta.includeAnswerSpace && (
                    <AnswerSpace type={content.questionType} />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
