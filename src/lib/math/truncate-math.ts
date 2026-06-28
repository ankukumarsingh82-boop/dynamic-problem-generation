import { normalizeMathDelimiters } from "@/lib/math/normalize-latex";

const SEGMENT_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

/** Truncate preview text without splitting $...$ / $$...$$ blocks (keeps KaTeX valid). */
export function truncateMathText(text: string, max = 200): string {
  const normalized = normalizeMathDelimiters(text.trim());
  if (normalized.length <= max) return normalized;

  const segments: { kind: "plain" | "math"; value: string }[] = [];
  let lastIndex = 0;
  const re = new RegExp(SEGMENT_RE.source, "g");
  let match: RegExpExecArray | null;

  while ((match = re.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: "plain", value: normalized.slice(lastIndex, match.index) });
    }
    segments.push({ kind: "math", value: match[0] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalized.length) {
    segments.push({ kind: "plain", value: normalized.slice(lastIndex) });
  }

  let out = "";
  for (const seg of segments) {
    const next = out + seg.value;
    if (next.length <= max) {
      out = next;
      continue;
    }

    if (seg.kind === "plain") {
      const room = max - out.length;
      if (room > 24) {
        out += seg.value.slice(0, room).trimEnd() + "…";
      } else if (out.length > 0) {
        out += "…";
      }
    } else if (out.length > 0) {
      out += "…";
    }
    break;
  }

  return out.length > 0 ? out : `${normalized.slice(0, max).trimEnd()}…`;
}
