"use client";

import { useRef, useState } from "react";
import type { UploadedReference } from "@/generation/types";
import { prepareUploadFile } from "@/lib/references/prepare-upload-file";

const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp,.pdf";

const EXTRACT_TIMEOUT_MS = 120_000;

export function ReferenceUpload({
  onExtracted,
  onClear,
  disabled,
  subject = "math",
}: {
  onExtracted: (refs: UploadedReference[], sourceFile: string) => void;
  onClear: () => void;
  disabled?: boolean;
  subject?: "math" | "physics";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setStatus(null);
    setLoading(true);
    setFileName(file.name);
    try {
      setStatus("Preparing file…");
      const prepared = await prepareUploadFile(file);

      const formData = new FormData();
      formData.append("file", prepared);
      formData.append("subject", subject);

      setStatus("Extracting questions (may take up to a minute)…");
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), EXTRACT_TIMEOUT_MS);

      let res: Response;
      try {
        res = await fetch("/api/references/extract", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          throw new Error(
            "Extraction timed out. Try a single-page photo or a smaller PDF (under 10 MB)."
          );
        }
        const hint =
          window.location.port === "3010" || window.location.hostname === "localhost"
            ? " Make sure `npm run dev` is running (port 3010)."
            : "";
        throw new Error(`Could not reach the upload server.${hint}`);
      } finally {
        window.clearTimeout(timeoutId);
      }

      let data: { references?: UploadedReference[]; error?: string; source_file?: string };
      try {
        data = (await res.json()) as typeof data;
      } catch {
        if (res.status === 413) {
          throw new Error("File is too large for the server. Use a smaller image or PDF.");
        }
        throw new Error(`Extraction failed (server ${res.status}). Try a smaller or clearer file.`);
      }

      if (!res.ok) {
        const msg = data.error ?? "Extraction failed";
        throw new Error(msg.length > 300 ? `${msg.slice(0, 300)}…` : msg);
      }

      const refs = data.references ?? [];
      if (!refs.length) throw new Error("No questions found in this file.");
      onExtracted(refs, data.source_file ?? prepared.name);
      setFileName(prepared.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
      setFileName(null);
    } finally {
      setLoading(false);
      setStatus(null);
    }
  };

  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Reference from your file (optional)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Upload a PDF or image of questions. Large photos are auto-compressed. They appear below
        alongside KB references — pin up to 3 total, or we auto-pick 2–4 on generate.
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

      {status && loading && (
        <p className="mt-2 text-xs text-slate-500">{status}</p>
      )}

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
