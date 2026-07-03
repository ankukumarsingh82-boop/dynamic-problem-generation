/** LLMs often emit literal `\n` before the next sentence (not LaTeX `\neq`, `\nu`, …). */
export function unescapeLlmLineBreaks(text: string): string {
  return text
    .replace(/\\n(?=[A-Z])/g, "\n")
    .replace(/^\\n/, "\n");
}

function matchBrace(s: string, openIdx: number): number {
  if (s[openIdx] !== "{") return -1;
  let depth = 1;
  for (let j = openIdx + 1; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}") {
      depth--;
      if (depth === 0) return j;
    }
  }
  return -1;
}

/** Read one LaTeX command token starting at `\\`. */
export function readLatexToken(s: string, start: number): string | null {
  if (s[start] !== "\\") return null;

  let j = start + 1;
  if (j >= s.length) return null;

  if (/[a-zA-Z]/.test(s[j])) {
    while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
  } else {
    j++;
  }

  while (j < s.length) {
    const ch = s[j];
    if (ch === "{") {
      const end = matchBrace(s, j);
      if (end === -1) break;
      j = end + 1;
      continue;
    }
    if (ch === "^" || ch === "_") {
      j++;
      if (j < s.length && s[j] === "{") {
        const end = matchBrace(s, j);
        if (end === -1) break;
        j = end + 1;
      } else if (j < s.length) {
        j++;
      }
      continue;
    }
    break;
  }

  return s.slice(start, j);
}

/** Wrap bare inline `\\mathbb{R}`, `\\frac{}{}`, etc. outside existing $ delimiters. */
export function wrapBareInlineLatexSegment(s: string): string {
  const pieces: string[] = [];
  let i = 0;

  while (i < s.length) {
    const next = s.indexOf("\\", i);
    if (next === -1) {
      pieces.push(s.slice(i));
      break;
    }

    pieces.push(s.slice(i, next));
    const token = readLatexToken(s, next);
    if (token && (token.startsWith("\\begin{") || token.startsWith("\\end{"))) {
      pieces.push(token);
      i = next + token.length;
      continue;
    }
    if (token) {
      pieces.push(`$${token}$`);
      i = next + token.length;
    } else {
      pieces.push(s[next]);
      i = next + 1;
    }
  }

  return pieces.join("");
}

export function wrapBareInlineLatex(s: string): string {
  const pieces: string[] = [];
  let i = 0;

  while (i < s.length) {
    if (s.startsWith("$$", i)) {
      const end = s.indexOf("$$", i + 2);
      if (end === -1) {
        pieces.push(wrapBareInlineLatexSegment(s.slice(i)));
        break;
      }
      pieces.push(s.slice(i, end + 2));
      i = end + 2;
      continue;
    }

    if (s[i] === "$") {
      const end = findInlineMathEnd(s, i);
      if (end === -1) {
        pieces.push(wrapBareInlineLatexSegment(s.slice(i)));
        break;
      }
      pieces.push(s.slice(i, end + 1));
      i = end + 1;
      continue;
    }

    const nextMath = (() => {
      const dd = s.indexOf("$$", i);
      const d = s.indexOf("$", i);
      if (dd === -1) return d;
      if (d === -1) return dd;
      return Math.min(dd, d);
    })();

    const chunkEnd = nextMath === -1 ? s.length : nextMath;
    pieces.push(wrapBareInlineLatexSegment(s.slice(i, chunkEnd)));
    i = chunkEnd;
  }

  return pieces.join("");
}

/**
 * Normalize KB / upload reference text: delimiters, display environments, inline commands.
 * Safer than the solution normalizer — does not merge prose into math blocks.
 */
export function normalizeReferenceMath(text: string): string {
  if (!text) return text;
  return wrapBareInlineLatex(normalizeMathDelimiters(unescapeLlmLineBreaks(text)));
}

/** Normalize common LaTeX delimiters to $...$ / $$...$$ for KaTeX. */
export function normalizeMathDelimiters(text: string): string {
  if (!text) return text;

  let s = wrapBareEnvironments(text);

  // \[ ... \] display math
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `$$${tex.trim()}$$`);

  // \( ... \) inline math
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => `$${tex.trim()}$`);

  s = fixSplitBoxedDelimiters(s);
  s = wrapBareBoxed(s);

  return s;
}

const DISPLAY_MATH_ENVS = [
  "cases",
  "align",
  "aligned",
  "matrix",
  "pmatrix",
  "bmatrix",
  "vmatrix",
  "array",
  "equation",
  "gather",
  "split",
  "multline",
] as const;

export function requiresDisplayMath(tex: string): boolean {
  return DISPLAY_MATH_ENVS.some((env) => tex.includes(`\\begin{${env}}`));
}

function isInsideMathDelimiter(s: string, pos: number): boolean {
  let i = 0;
  while (i < pos) {
    if (s.startsWith("$$", i)) {
      const end = s.indexOf("$$", i + 2);
      if (end !== -1 && pos < end + 2) return true;
      i = end === -1 ? pos : end + 2;
      continue;
    }
    if (s[i] === "$") {
      const end = findInlineMathEnd(s, i);
      if (end !== -1 && pos <= end) return true;
      i = end === -1 ? i + 1 : end + 1;
      continue;
    }
    i++;
  }
  return false;
}

function findInlineMathEnd(s: string, start: number): number {
  let depth = 0;
  for (let j = start + 1; j < s.length; j++) {
    const ch = s[j];
    if (ch === "{") depth++;
    else if (ch === "}" && depth > 0) depth--;
    else if (ch === "$" && depth === 0) return j;
  }
  return -1;
}

function wrapSingleEnvironment(s: string, env: string): string {
  const begin = `\\begin{${env}}`;
  const end = `\\end{${env}}`;
  let result = "";
  let i = 0;

  while (i < s.length) {
    const idx = s.indexOf(begin, i);
    if (idx === -1) {
      result += s.slice(i);
      break;
    }

    if (isInsideMathDelimiter(s, idx)) {
      result += s.slice(i, idx + begin.length);
      i = idx + begin.length;
      continue;
    }

    const endIdx = s.indexOf(end, idx + begin.length);
    if (endIdx === -1) {
      result += s.slice(i, idx + begin.length);
      i = idx + begin.length;
      continue;
    }

    let start = idx;
    const prefix = s.slice(i, idx);
    const eqPrefix = prefix.match(/([A-Za-z](?:\([^)]*\))?\s*=\s*)$/);
    if (eqPrefix) {
      start = idx - eqPrefix[1].length;
    }

    result += s.slice(i, start);
    const block = s.slice(start, endIdx + end.length);
    result += `$$${block}$$`;
    i = endIdx + end.length;
  }

  return result;
}

function wrapBareEnvironments(s: string): string {
  let out = s;
  for (const env of DISPLAY_MATH_ENVS) {
    out = wrapSingleEnvironment(out, env);
  }
  return out;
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
