"use client";

import { Suspense } from "react";
import WorksheetPrintPageClient from "./WorksheetPrintPageClient";

export default function WorksheetPrintPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-500">
          Loading…
        </div>
      }
    >
      <WorksheetPrintPageClient params={props.params} />
    </Suspense>
  );
}
