import { MathText } from "@/components/MathText";
import { prepareSolutionSteps } from "@/lib/math/normalize-solution";
import { displayQuestionContent } from "@/types/worksheet";
import type { WorksheetDocument } from "@/types/worksheet";
import type { WorksheetPaperPreset } from "@/types/worksheet-export";

export function PrintSolutions({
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
        <p className="mt-1 text-sm font-medium text-slate-600">Solutions (Teacher copy)</p>
        {doc.classLevel && (
          <p className="text-xs text-slate-500">Class: {doc.classLevel}</p>
        )}
      </header>

      <div className="space-y-8">
        {doc.sections.map((section) => (
          <section key={section.id} className="space-y-6">
            {preset === "cbse" && (
              <h2 className="text-sm font-semibold text-slate-800">{section.label}</h2>
            )}
            {section.questions.map((item) => {
              const content = displayQuestionContent(item);
              const num = questionNumber++;
              const steps = prepareSolutionSteps(content.solutionSteps ?? []);
              const normalizeBare = item.source === "generated";

              return (
                <article key={item.id} className="worksheet-print-question">
                  <p className="text-sm font-semibold text-slate-900">
                    Question {num}
                    <span className="ml-1 font-normal text-slate-500">[{item.marks}]</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    <MathText text={content.body} normalizeBare={normalizeBare} />
                  </p>

                  {steps.length > 0 ? (
                    <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-800">
                      {steps.map((step, i) => (
                        <li key={i}>
                          <MathText text={step} normalizeBare={normalizeBare} />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-2 text-xs italic text-slate-500">
                      No worked solution steps available.
                    </p>
                  )}

                  <p className="mt-3 text-sm text-green-800">
                    <span className="font-medium">Final answer: </span>
                    {content.correctOption ? (
                      <span className="font-semibold">{content.correctOption}</span>
                    ) : content.answer ? (
                      <MathText text={content.answer} normalizeBare={normalizeBare} />
                    ) : (
                      "—"
                    )}
                  </p>
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
