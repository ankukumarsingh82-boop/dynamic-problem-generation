"use client";

import { useCallback, useEffect, useState } from "react";
import type { PageMode } from "@/components/kb-picker/KbPageRangeInputs";
import type { PickerTabId } from "@/components/kb-picker/KbPickerFilters";
import type { KbBook, KbChapter, KbExercise, KbQuestion } from "@/lib/kb/client";

export function useKbPicker() {
  const [tab, setTab] = useState<PickerTabId>("exercise");

  const [books, setBooks] = useState<KbBook[]>([]);
  const [chapters, setChapters] = useState<KbChapter[]>([]);
  const [exercises, setExercises] = useState<KbExercise[]>([]);

  const [documentId, setDocumentId] = useState("");
  const [chapterNumber, setChapterNumber] = useState("");
  const [exercise, setExercise] = useState("");
  const [questionFrom, setQuestionFrom] = useState("");
  const [questionTo, setQuestionTo] = useState("");

  const [pageMode, setPageMode] = useState<PageMode>("single");
  const [pageNumber, setPageNumber] = useState("");
  const [pageFrom, setPageFrom] = useState("");
  const [pageTo, setPageTo] = useState("");

  const [booksLoading, setBooksLoading] = useState(true);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [exercisesLoading, setExercisesLoading] = useState(false);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [chaptersError, setChaptersError] = useState<string | null>(null);

  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<KbQuestion[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBooksLoading(true);
      setBooksError(null);
      try {
        const res = await fetch("/api/kb/library?verifiedOnly=true");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load books");
        if (!cancelled) setBooks(data.books ?? []);
      } catch (e) {
        if (!cancelled) {
          setBooksError(e instanceof Error ? e.message : "Failed to load books");
        }
      } finally {
        if (!cancelled) setBooksLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!documentId) {
      setChapters([]);
      setChapterNumber("");
      return;
    }

    let cancelled = false;
    (async () => {
      setChaptersLoading(true);
      setChaptersError(null);
      setChapterNumber("");
      setExercise("");
      setExercises([]);
      try {
        const res = await fetch(
          `/api/kb/chapters?documentId=${encodeURIComponent(documentId)}&includeEmpty=true`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load chapters");
        const loaded = data.chapters ?? [];
        if (!cancelled) {
          setChapters(loaded);
          if (loaded.length === 0) {
            setChaptersError(
              "No chapters found for this book. The document exists but has no ingested questions — try re-running ingest in the KB pipeline."
            );
          }
        }
      } catch (e) {
        if (!cancelled) {
          setChapters([]);
          setChaptersError(
            e instanceof Error
              ? e.message
              : "Failed to load chapters — book may be a stale library entry; delete and re-ingest in KB."
          );
        }
      } finally {
        if (!cancelled) setChaptersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    if (!documentId || !chapterNumber) {
      setExercises([]);
      setExercise("");
      return;
    }

    let cancelled = false;
    (async () => {
      setExercisesLoading(true);
      setExercise("");
      try {
        const params = new URLSearchParams({ documentId, chapterNumber });
        const res = await fetch(`/api/kb/exercises?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load exercises");
        if (!cancelled) setExercises(data.exercises ?? []);
      } catch {
        if (!cancelled) setExercises([]);
      } finally {
        if (!cancelled) setExercisesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [documentId, chapterNumber]);

  const handleTabChange = useCallback((next: PickerTabId) => {
    setTab(next);
    setQuestions([]);
    setQuestionsError(null);
  }, []);

  const loadQuestions = useCallback(async () => {
    if (!documentId) {
      setQuestionsError("Select a book first.");
      return;
    }

    setQuestionsLoading(true);
    setQuestionsError(null);
    setQuestions([]);

    try {
      const params = new URLSearchParams({ documentId });

      if (tab === "exercise") {
        if (chapterNumber) params.set("chapterNumber", chapterNumber);
        if (exercise) params.set("exercise", exercise);
        if (questionFrom) params.set("questionFrom", questionFrom);
        if (questionTo) params.set("questionTo", questionTo);
      } else {
        if (pageMode === "single" && pageNumber) {
          params.set("pageNumber", pageNumber);
        } else if (pageMode === "range") {
          if (pageFrom) params.set("pageFrom", pageFrom);
          if (pageTo) params.set("pageTo", pageTo);
        }
      }

      const res = await fetch(`/api/kb/questions?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load questions");
      setQuestions(data.questions ?? []);
    } catch (e) {
      setQuestionsError(e instanceof Error ? e.message : "Failed to load questions");
    } finally {
      setQuestionsLoading(false);
    }
  }, [
    documentId,
    tab,
    chapterNumber,
    exercise,
    questionFrom,
    questionTo,
    pageMode,
    pageNumber,
    pageFrom,
    pageTo,
  ]);

  return {
    tab,
    handleTabChange,
    books,
    booksLoading,
    booksError,
    documentId,
    setDocumentId,
    chapters,
    chaptersLoading,
    chaptersError,
    chapterNumber,
    setChapterNumber,
    exercises,
    exercisesLoading,
    exercise,
    setExercise,
    questionFrom,
    setQuestionFrom,
    questionTo,
    setQuestionTo,
    pageMode,
    setPageMode,
    pageNumber,
    setPageNumber,
    pageFrom,
    setPageFrom,
    pageTo,
    setPageTo,
    questionsLoading,
    questionsError,
    questions,
    loadQuestions,
  };
}
