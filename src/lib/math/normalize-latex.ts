/** Normalize common LaTeX delimiters to $...$ / $$...$$ for KaTeX. */
export function normalizeMathDelimiters(text: string): string {
  if (!text) return text;

  let s = text;

  // \[ ... \] display math
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `$$${tex.trim()}$$`);

  // \( ... \) inline math
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => `$${tex.trim()}$`);

  s = fixSplitBoxedDelimiters(s);
  s = wrapBareBoxed(s);

  return s;
}

/** Fix LLM output like `S=$\boxed{...}` where `$` splits the variable from `\boxed`. */
function fixSplitBoxedDelimiters(s: string): string {
  let result = "";
  let i = 0;

  while (i < s.length) {
    const rest = s.slice(i);
    const match = /^([A-Za-z])=\$\\boxed\{/.exec(rest);
    if (match) {
      const letter = match[1];
      i += match[0].length;
      let depth = 1;
      const innerStart = i;
      while (i < s.length && depth > 0) {
        if (s[i] === "{") depth++;
        else if (s[i] === "}") depth--;
        i++;
      }
      const inner = s.slice(innerStart, i - 1);
      result += `$${letter}=\\boxed{${inner}}$`;
      continue;
    }
    result += s[i];
    i++;
  }

  return result;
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

    const start = marker + 7;
    let depth = 1;
    let j = start;
    while (j < s.length && depth > 0) {
      if (s[j] === "{") depth++;
      else if (s[j] === "}") depth--;
      j++;
    }

    const before = out.at(-1);
    if (before === "=") {
      out += s.slice(marker, j);
      i = j;
      if (s[i] === "$") i++;
      continue;
    }
    if (before === "$") {
      out = out.slice(0, -1);
    }

    const inner = s.slice(start, j - 1);
    out += `$\\boxed{${inner}}$`;
    i = j;
    if (s[i] === "$") i++;
  }

  return out;
}

export const KATEX_MACROS: Record<string, string> = {
  "\\cosec": "\\csc",
  "\\Cosec": "\\csc",
};
