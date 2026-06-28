"use client";

import { useRef, useState } from "react";
import type { UploadedReference } from "@/generation/types";

const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

export function ReferenceUpload({
  onExtracted,
  onClear,
  disabled,
}: {
  onExtracted: (refs: UploadedReference[], sourceFile: string) => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    setFileName(file.name);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/references/extract", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        references?: UploadedReference[];
        error?: string;
        source_file?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      const refs = data.references ?? [];
      if (!refs.length) throw new Error("No questions found in this file.");
      onExtracted(refs, data.source_file ?? file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
      setFileName(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Reference from your file (optional)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Upload a PDF or image of questions. They appear below alongside KB references — pin up to 3
        total, or we auto-pick 2–4 on generate.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          disabled={disabled || loading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={disabled || loading}
          onClick={() => inputRef.current?.click()}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Extracting questions…" : "Upload PDF or image"}
        </button>
        {fileName && !loading && (
          <span className="text-xs text-slate-600">{fileName}</span>
        )}
        {fileName && !loading && (
          <button
            type="button"
            className="text-xs text-red-600 hover:underline"
            onClick={() => {
              setFileName(null);
              setError(null);
              onClear();
            }}
          >
            Remove
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
