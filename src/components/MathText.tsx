"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { KATEX_MACROS, normalizeMathDelimiters } from "@/lib/math/normalize-latex";

const SEGMENT_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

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

export function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const normalized = normalizeMathDelimiters(text);
  const parts = normalized.split(SEGMENT_RE);
  const html = parts.map(renderSegment).join("");

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
