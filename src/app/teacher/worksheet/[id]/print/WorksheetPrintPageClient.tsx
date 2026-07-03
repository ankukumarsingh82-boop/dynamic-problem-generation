"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { WorksheetPrintDocument } from "@/components/worksheet/export/WorksheetPrintDocument";
import { PrintControls } from "@/components/worksheet/export/PrintControls";
import type { WorksheetDocument } from "@/types/worksheet";
import {
  DEFAULT_PRINT_META,
  type WorksheetExportType,
  type WorksheetPaperPreset,
  type WorksheetPrintMeta,
} from "@/types/worksheet-export";
import "@/app/worksheet-print.css";

function metaStorageKey(worksheetId: string) {
  return `vedora-worksheet-print-meta:${worksheetId}`;
}

function loadMeta(worksheetId: string): WorksheetPrintMeta {
  if (typeof window === "undefined") return DEFAULT_PRINT_META;
  try {
    const raw = sessionStorage.getItem(metaStorageKey(worksheetId));
    if (!raw) return DEFAULT_PRINT_META;
    return { ...DEFAULT_PRINT_META, ...(JSON.parse(raw) as WorksheetPrintMeta) };
  } catch {
    return DEFAULT_PRINT_META;
  }
}

function parseExportType(v: string | null): WorksheetExportType {
  if (v === "answer-key" || v === "solutions") return v;
  return "questions";
}

function parsePreset(v: string | null): WorksheetPaperPreset {
  return v === "cbse" ? "cbse" : "assignment";
}

export default function WorksheetPrintPageClient({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const searchParams = useSearchParams();
  const [worksheetId, setWorksheetId] = useState<string | null>(null);
  const [doc, setDoc] = useState<WorksheetDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [exportType, setExportType] = useState<WorksheetExportType>(() =>
    parseExportType(searchParams.get("type"))
  );
  const [preset, setPreset] = useState<WorksheetPaperPreset>(() =>
    parsePreset(searchParams.get("preset"))
  );
  const [meta, setMeta] = useState<WorksheetPrintMeta>(DEFAULT_PRINT_META);

  useEffect(() => {
    void params.then((p) => setWorksheetId(p.id));
  }, [params]);

  useEffect(() => {
    setExportType(parseExportType(searchParams.get("type")));
    setPreset(parsePreset(searchParams.get("preset")));
  }, [searchParams]);

  useEffect(() => {
    if (!worksheetId) return;
    setMeta(loadMeta(worksheetId));
  }, [worksheetId]);

  useEffect(() => {
    if (!worksheetId) return;
    sessionStorage.setItem(metaStorageKey(worksheetId), JSON.stringify(meta));
  }, [worksheetId, meta]);

  const load = useCallback(async () => {
    if (!worksheetId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}`);
      const data = (await res.json()) as WorksheetDocument & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to load worksheet");
      setDoc(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [worksheetId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (loading || error || !doc) return;
    if (searchParams.get("auto") !== "1") return;
    const t = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(t);
  }, [loading, error, doc, searchParams]);

  const handlePrint = () => window.print();

  const updateMeta = (patch: Partial<WorksheetPrintMeta>) => {
    setMeta((m) => ({ ...m, ...patch }));
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-500">
        Loading worksheet…
      </div>
    );
  }

  if (!doc || error || !worksheetId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-slate-100">
        <p className="text-red-600">{error ?? "Worksheet not found"}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PrintControls
        worksheetId={worksheetId}
        exportType={exportType}
        preset={preset}
        meta={meta}
        onExportTypeChange={setExportType}
        onPresetChange={setPreset}
        onMetaChange={updateMeta}
        onPrint={handlePrint}
      />

      <div className="mx-auto max-w-[210mm] px-4 py-8 print:max-w-none print:px-0 print:py-0">
        <div className="worksheet-print-document rounded-lg bg-white p-8 shadow-md print:rounded-none print:shadow-none">
          <WorksheetPrintDocument
            doc={doc}
            exportType={exportType}
            preset={preset}
            meta={meta}
          />
        </div>
      </div>
    </div>
  );
}
