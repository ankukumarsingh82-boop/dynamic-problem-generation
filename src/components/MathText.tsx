"use client";

import katex from "katex";
import "katex/dist/katex.min.css";

const SEGMENT_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

function renderSegment(segment: string): string {
  if (segment.startsWith("$$") && segment.endsWith("$$")) {
    const tex = segment.slice(2, -2).trim();
    try {
      return katex.renderToString(tex, { throwOnError: false, displayMode: true });
    } catch {
      return segment;
    }
  }
  if (segment.startsWith("$") && segment.endsWith("$")) {
    const tex = segment.slice(1, -1).trim();
    try {
      return katex.renderToString(tex, { throwOnError: false, displayMode: false });
    } catch {
      return segment;
    }
  }
  return segment
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");
}

export function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(SEGMENT_RE);
  const html = parts.map(renderSegment).join("");

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
