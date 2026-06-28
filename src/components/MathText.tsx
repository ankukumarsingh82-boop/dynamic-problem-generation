"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { KATEX_MACROS, normalizeMathDelimiters } from "@/lib/math/normalize-latex";

const KATEX_BASE = {
  throwOnError: false,
  strict: "ignore" as const,
  macros: KATEX_MACROS,
};

function renderTex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, { ...KATEX_BASE, displayMode });
  } catch {
    return tex;
  }
}

function renderPlain(text: string): string {
  return text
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
}: {
  text: string;
  className?: string;
}) {
  const normalized = normalizeMathDelimiters(text);
  const parts = splitMathSegments(normalized);
  const html = parts.map(renderSegment).join("");

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
