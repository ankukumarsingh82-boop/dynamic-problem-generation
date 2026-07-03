"use client";

import type {
  TeacherDiagramPreference,
  TeacherGenerationDirective,
  TeacherDirectivePreset,
  TeacherSurfaceStyle,
} from "@/physics/types";
import {
  FUSION_CONCEPT_OPTIONS as FUSION_OPTS,
  TEACHER_DIRECTIVE_PRESETS as PRESETS,
} from "@/physics/types";
import { describeTeacherDirective } from "@/lib/physics/directive/compiler";

const MAX_CUSTOM = 500;

export function PhysicsDirectivePanel({
  directive,
  onChange,
  disabled,
}: {
  directive: TeacherGenerationDirective;
  onChange: (d: TeacherGenerationDirective) => void;
  disabled?: boolean;
}) {
  const setPreset = (preset: TeacherDirectivePreset | null) => {
    onChange({
      ...directive,
      preset: directive.preset === preset ? null : preset,
      surfaceStyle:
        preset === "narrative" && !directive.surfaceStyle ? "narrative" : directive.surfaceStyle,
    });
  };

  const toggleConcept = (concept: (typeof FUSION_OPTS)[number]) => {
    const current = directive.secondaryConcepts ?? [];
    const next = current.includes(concept)
      ? current.filter((c) => c !== concept)
      : [...current, concept].slice(0, 5);
    onChange({ ...directive, secondaryConcepts: next });
  };

  const preview = describeTeacherDirective(directive);

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">Style &amp; intent (optional)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Presets modify wording and difficulty while keeping exemplar physics and validation gates.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={disabled}
            title={p.description}
            onClick={() => setPreset(p.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              directive.preset === p.id
                ? "border-brand bg-brand/10 text-brand"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            } disabled:opacity-50`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {(directive.preset === "jee_advanced_fusion" || (directive.secondaryConcepts?.length ?? 0) > 0) && (
        <div>
          <p className="text-xs font-medium text-slate-700">Extra concepts (fusion)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {FUSION_OPTS.map((concept) => (
              <label
                key={concept}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs ${
                  directive.secondaryConcepts?.includes(concept)
                    ? "border-brand bg-brand/5 text-brand"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  disabled={disabled}
                  checked={directive.secondaryConcepts?.includes(concept) ?? false}
                  onChange={() => toggleConcept(concept)}
                />
                {concept}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <span className="font-medium text-slate-700">Surface style</span>
          <select
            className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
            disabled={disabled}
            value={directive.surfaceStyle ?? "compact"}
            onChange={(e) =>
              onChange({
                ...directive,
                surfaceStyle: e.target.value as TeacherSurfaceStyle,
              })
            }
          >
            <option value="compact">Compact (direct setup)</option>
            <option value="narrative">Narrative paragraph</option>
            <option value="multi_part">Multi-part (a), (b), (c)</option>
          </select>
        </label>
        <label className="block text-xs">
          <span className="font-medium text-slate-700">Diagram</span>
          <select
            className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
            disabled={disabled}
            value={directive.diagramPreference ?? "auto"}
            onChange={(e) =>
              onChange({
                ...directive,
                diagramPreference: e.target.value as TeacherDiagramPreference,
              })
            }
          >
            <option value="auto">Auto</option>
            <option value="text_only">Describe in words only</option>
            <option value="prefer_diagram">Include diagram spec (no image)</option>
          </select>
        </label>
      </div>

      <label className="block text-xs">
        <span className="font-medium text-slate-700">Custom instructions</span>
        <textarea
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          rows={3}
          disabled={disabled}
          placeholder='e.g. "Set it on a train accelerating horizontally while a pendulum hangs inside…"'
          value={directive.customPrompt ?? ""}
          maxLength={MAX_CUSTOM}
          onChange={(e) =>
            onChange({
              ...directive,
              customPrompt: e.target.value || null,
            })
          }
        />
        <span className="mt-1 block text-right text-slate-400">
          {(directive.customPrompt ?? "").length}/{MAX_CUSTOM}
        </span>
      </label>

      {preview && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-medium text-slate-700">Will apply: </span>
          {preview}
        </p>
      )}
    </section>
  );
}
