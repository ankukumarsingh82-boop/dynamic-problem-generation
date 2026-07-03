"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

const STORAGE_KEY = "vedora-worksheet-cart";

export type WorksheetInsertPosition = "start" | "end";

interface WorksheetCartContextValue {
  items: WorksheetQuestionSnapshot[];
  isSelected: (id: string) => boolean;
  toggle: (snapshot: WorksheetQuestionSnapshot, position?: WorksheetInsertPosition) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const WorksheetCartContext = createContext<WorksheetCartContextValue | null>(null);

function loadFromStorage(): WorksheetQuestionSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WorksheetQuestionSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WorksheetCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WorksheetQuestionSnapshot[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(loadFromStorage());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const isSelected = useCallback(
    (id: string) => items.some((i) => i.id === id),
    [items]
  );

  const toggle = useCallback(
    (snapshot: WorksheetQuestionSnapshot, position: WorksheetInsertPosition = "end") => {
      setItems((prev) => {
        const exists = prev.some((i) => i.id === snapshot.id);
        if (exists) return prev.filter((i) => i.id !== snapshot.id);
        return position === "start" ? [snapshot, ...prev] : [...prev, snapshot];
      });
    },
    []
  );

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo(
    () => ({ items, isSelected, toggle, remove, clear }),
    [items, isSelected, toggle, remove, clear]
  );

  return (
    <WorksheetCartContext.Provider value={value}>{children}</WorksheetCartContext.Provider>
  );
}

export function useWorksheetCart() {
  const ctx = useContext(WorksheetCartContext);
  if (!ctx) {
    throw new Error("useWorksheetCart must be used within WorksheetCartProvider");
  }
  return ctx;
}
