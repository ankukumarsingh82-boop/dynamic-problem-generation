/** Normalize common LaTeX delimiters to $...$ / $$...$$ for KaTeX. */
export function normalizeMathDelimiters(text: string): string {
  if (!text) return text;

  let s = text;

  // \[ ... \] display math
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `$$${tex.trim()}$$`);

  // \( ... \) inline math
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => `$${tex.trim()}$`);

  s = wrapBareBoxed(s);

  return s;
}

function wrapBareBoxed(s: string): string {
  let out = "";
  let i = 0;

  while (i < s.length) {
    const marker = s.indexOf("\\boxed{", i);
    if (marker === -1) {
      out += s.slice(i);
      break;
    }

    out += s.slice(i, marker);

    const before = out.at(-1);
    if (before === "$") {
      out += "\\boxed{";
      i = marker + 7;
      continue;
    }

    const start = marker + 7;
    let depth = 1;
    let j = start;
    while (j < s.length && depth > 0) {
      if (s[j] === "{") depth++;
      else if (s[j] === "}") depth--;
      j++;
    }

    const inner = s.slice(start, j - 1);
    out += `$\\boxed{${inner}}$`;
    i = j;
  }

  return out;
}

export const KATEX_MACROS: Record<string, string> = {
  "\\cosec": "\\csc",
  "\\Cosec": "\\csc",
};
