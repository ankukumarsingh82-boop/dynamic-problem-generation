"use client";

import { useEffect, useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { KATEX_MACROS, normalizeReferenceMath, unescapeLlmLineBreaks } from "@/lib/math/normalize-latex";
import { normalizeSolutionText } from "@/lib/math/normalize-solution";

const KATEX_BASE = {
  throwOnError: false,
  strict: "ignore" as const,
  macros: KATEX_MACROS,
};

function sanitizeMathInner(tex: string): string {
  return tex.replace(/\$/g, "").trim();
}

function renderTex(tex: string, displayMode: boolean): string {
  const cleaned = sanitizeMathInner(tex);
  try {
    return katex.renderToString(cleaned, { ...KATEX_BASE, displayMode });
  } catch {
    return tex;
  }
}

function renderPlain(text: string): string {
  return unescapeLlmLineBreaks(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");
}

function renderSegment(segment: string): string {
  if (segment.startsWith("$$") && segment.endsWith("$$")) {
    return renderTex(segment.slice(2, -2).trim(), true);
  }
  if (segment.startsWith("$") && segment.endsWith("$")) {
    return renderTex(segment.slice(1, -1).trim(), false);
  }
  return renderPlain(segment);
}

/** Split on $...$ / $$...$$ respecting nested `{` inside math. */
export function splitMathSegments(text: string): string[] {
  const parts: string[] = [];
  let i = 0;

  while (i < text.length) {
    if (text.startsWith("$$", i)) {
      const end = text.indexOf("$$", i + 2);
      if (end === -1) {
        parts.push(text.slice(i));
        break;
      }
      parts.push(text.slice(i, end + 2));
      i = end + 2;
      continue;
    }

    if (text[i] === "$") {
      let depth = 0;
      let j = i + 1;
      let closed = false;
      while (j < text.length) {
        const ch = text[j];
        if (ch === "{") depth++;
        else if (ch === "}" && depth > 0) depth--;
        else if (ch === "$" && depth === 0) {
          parts.push(text.slice(i, j + 1));
          i = j + 1;
          closed = true;
          break;
        }
        j++;
      }
      if (!closed) {
        parts.push(text.slice(i, i + 1));
        i++;
      }
      continue;
    }

    const next = text.indexOf("$", i);
    parts.push(text.slice(i, next === -1 ? undefined : next));
    i = next === -1 ? text.length : next;
  }

  return parts.filter((p) => p.length > 0);
}

export function MathText({
  text,
  className,
  /** Use for LLM-generated stems with undelimited LaTeX (cases, frac, etc.). */
  normalizeBare = false,
}: {
  text: string;
  className?: string;
  normalizeBare?: boolean;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const html = useMemo(() => {
    if (!mounted) return null;
    const normalized = normalizeBare ? normalizeSolutionText(text) : normalizeReferenceMath(text);
    const parts = splitMathSegments(normalized);
    return parts.map(renderSegment).join("");
  }, [text, mounted, normalizeBare]);

  if (!html) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
