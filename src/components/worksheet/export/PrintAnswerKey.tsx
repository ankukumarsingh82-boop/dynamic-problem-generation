import { MathText } from "@/components/MathText";
import { sectionTotalMarks } from "@/lib/worksheet/section-builder";
import { displayQuestionContent } from "@/types/worksheet";
import type { WorksheetDocument } from "@/types/worksheet";
import type { WorksheetPaperPreset } from "@/types/worksheet-export";

export function PrintAnswerKey({
  doc,
  preset,
}: {
  doc: WorksheetDocument;
  preset: WorksheetPaperPreset;
}) {
  let questionNumber = 1;

  return (
    <div>
      <header className="mb-6 border-b border-slate-300 pb-3 text-center">
        <h1 className="text-lg font-bold text-slate-900">{doc.title}</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">Answer Key</p>
        {doc.classLevel && (
          <p className="text-xs text-slate-500">Class: {doc.classLevel}</p>
        )}
      </header>

      <div className="space-y-6">
        {doc.sections.map((section) => (
          <section key={section.id}>
            {preset === "cbse" && (
              <h2 className="mb-2 text-sm font-semibold text-slate-800">{section.label}</h2>
            )}
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-left text-xs uppercase text-slate-500">
                  <th className="py-1 pr-4">Q. No.</th>
                  <th className="py-1 pr-4">Answer</th>
                  {preset === "cbse" && <th className="py-1">Marks</th>}
                </tr>
              </thead>
              <tbody>
                {section.questions.map((item) => {
                  const content = displayQuestionContent(item);
                  const num = questionNumber++;
                  return (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="py-2 pr-4 font-medium">{num}</td>
                      <td className="py-2 pr-4 text-slate-800">
                        {content.correctOption ? (
                          <span className="font-semibold">{content.correctOption}</span>
                        ) : content.answer ? (
                          <MathText text={content.answer} />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      {preset === "cbse" && (
                        <td className="py-2 text-slate-600">{item.marks}</td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {preset === "cbse" && (
              <p className="mt-1 text-right text-xs text-slate-500">
                Section total: {sectionTotalMarks(section)} marks
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
