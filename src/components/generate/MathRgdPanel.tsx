"use client";

import type { MathRgdConfig } from "@/lib/math/rgd/types";
import { describeRgdConfig } from "@/lib/math/rgd/config";

export function MathRgdPanel({
  rgd,
  onChange,
  disabled,
}: {
  rgd: MathRgdConfig;
  onChange: (r: MathRgdConfig) => void;
  disabled?: boolean;
}) {
  const preview = describeRgdConfig(rgd.enabled ? rgd : undefined);

  return (
    <section className="space-y-4 rounded-2xl border border-brand/20 bg-brand-soft/30 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Reasoning Graph Diversity (RGD)</h2>
          <p className="mt-1 text-xs text-slate-600">
            On by default — generates questions that require a{" "}
            <span className="font-medium">different solution chain</span> while testing the same
            concepts. Slower (~2×). Turn off to match the exemplar reasoning path.
          </p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
            disabled={disabled}
            checked={rgd.enabled}
            onChange={(e) =>
              onChange({
                ...rgd,
                enabled: e.target.checked,
                minScore: rgd.minScore ?? 3,
                mutations: rgd.mutations ?? {
                  target: true,
                  world: true,
                  constraint: false,
                  representation: false,
                },
              })
            }
          />
          Enable RGD
        </label>
      </div>

      {rgd.enabled && (
        <>
          <label className="block text-xs">
            <span className="font-medium text-slate-700">
              Minimum reasoning diversity (RGD score): {rgd.minScore ?? 3}
            </span>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              disabled={disabled}
              value={rgd.minScore ?? 3}
              onChange={(e) =>
                onChange({ ...rgd, minScore: parseInt(e.target.value, 10) })
              }
              className="mt-2 w-full accent-brand"
            />
            <span className="mt-1 flex justify-between text-slate-400">
              <span>1 — minor change</span>
              <span>5 — new pathway</span>
            </span>
          </label>

          <div>
            <p className="text-xs font-medium text-slate-700">Mutation focus</p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {(
                [
                  ["target", "Different target quantity"],
                  ["world", "Different setting/context"],
                  ["constraint", "Constraint change"],
                  ["representation", "Representation change"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5 text-slate-600">
                  <input
                    type="checkbox"
                    disabled={disabled || key === "target"}
                    checked={rgd.mutations?.[key] ?? (key === "target" || key === "world")}
                    onChange={(e) =>
                      onChange({
                        ...rgd,
                        mutations: { ...rgd.mutations, [key]: e.target.checked },
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <p className="rounded-lg border border-brand/10 bg-white px-3 py-2 text-xs text-slate-600">
            <span className="font-medium text-brand">Active: </span>
            {preview}. Questions with RGD &lt; {rgd.minScore ?? 3} are rejected and retried.
          </p>
        </>
      )}
    </section>
  );
}
