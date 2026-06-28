"use client";

import { WorksheetCartProvider } from "@/context/WorksheetCartContext";
import { WorksheetCartBar } from "@/components/worksheet/WorksheetCartBar";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <WorksheetCartProvider>
      {children}
      <WorksheetCartBar />
    </WorksheetCartProvider>
  );
}
