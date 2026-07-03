import {
  normalizeMathDelimiters,
  readLatexToken,
  requiresDisplayMath,
  unescapeLlmLineBreaks,
  wrapBareInlineLatex,
} from "@/lib/math/normalize-latex";

/** Remove spurious $...$ inside LaTeX braces e.g. \\dfrac{$Q$}{$m$}. */
export function stripSpuriousDollarsInBraces(s: string): string {
  let prev = "";
  let cur = s;
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/\{\s*\$([^$]*)\$\s*\}/g, "{$1}");
  }
  return cur;
}

const GLUED_WORDS = [
  "statements",
  "following",
  "differentiable",
  "continuous",
  "increasing",
  "maximum",
  "minimum",
  "function",
  "option",
  "strictly",
  "exists",
  "number",
  "positive",
  "negative",
  "local",
  "point",
  "which",
  "statements",
  "magnetic",
  "torque",
  "current",
  "loop",
  "induced",
  "rotation",
  "oppose",
  "motion",
  "motor",
  "supply",
  "equal",
  "opposite",
  "unimportant",
  "required",
  "average",
  "since",
  "sign",
  "power",
  "time",
  "over",
  "full",
  "this",
  "that",
  "with",
  "from",
  "for",
  "and",
  "the",
  "such",
  "that",
  "true",
  "false",
  "not",
  "one",
];

function splitGluedPhrases(prose: string): string {
  return prose
    .replace(/oneofthe/gi, "one of the ")
    .replace(/ofthe/gi, "of the ")
    .replace(/is(?=true|false)/gi, "is ")
    .replace(/suchthat/gi, "such that ")
    .replace(/at(?=0\b)/gi, "at ");
}

function splitGluedProseOnly(prose: string): string {
  let cur = splitGluedPhrases(prose.replace(/([a-z])([A-Z])/g, "$1 $2"));
  const sorted = [...GLUED_WORDS].sort((a, b) => b.length - a.length);
  for (const w of sorted) {
    const re = new RegExp(`(${w})(?=[a-z]{2,})`, "gi");
    cur = cur.replace(re, "$1 ");
  }
  cur = cur.replace(/(on)(a)(?=[a-z])/gi, "$1 $2");
  cur = cur.replace(/(emf)(is)\b/gi, "$1 $2");
  cur = cur.replace(/(loop)(is)\b/gi, "$1 $2");
  return cur.replace(/\s{2,}/g, " ").trim();
}

/** Split glued English words in prose only — never inside LaTeX (after \\). */
export function splitGluedProseWords(s: string): string {
  const bs = s.indexOf("\\");
  if (bs === -1) return splitGluedProseOnly(s);
  const prose = splitGluedProseOnly(s.slice(0, bs));
  return `${prose}${s.slice(bs)}`;
}

/** Insert space when prose is glued to a LaTeX command (is\\varepsilon → is \\varepsilon). */
export function insertSpacesBeforeLatexCommands(s: string): string {
  let cur = splitGluedProseWords(unescapeLlmLineBreaks(s));
  cur = cur
    .replace(/([a-zA-Z])(\\[a-zA-Z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\\dfrac|\\frac|\\Big)/g, "$1 $2")
    .replace(/([,.;:])(\\[a-zA-Z])/g, "$1 $2")
    .replace(/(is)(\\)/gi, "$1 $2");
  return cur.replace(/\s{2,}/g, " ").trim();
}

function findClosingDollar(s: string, start: number): number {
  let depth = 0;
  for (let j = start + 1; j < s.length; j++) {
    const ch = s[j];
    if (ch === "{") depth++;
    else if (ch === "}" && depth > 0) depth--;
    else if (ch === "$" && depth === 0) return j;
  }
  return -1;
}

/** Prose that should be merged into the math block (e.g. "A = " or "7.4 "). */
function isMathPrefix(prose: string): boolean {
  const t = prose.trim();
  if (!t) return true;
  if (/^[\d.\s,+\-]+$/.test(t)) return true;
  if (t.length <= 24 && /[=\\]/.test(t) && !/\b(the|is|are|we|get|since|this|for|on|a)\b/i.test(t)) {
    return true;
  }
  return false;
}

function looksLikeProseWord(s: string, start: number): boolean {
  const m = /^([A-Za-z]{4,})/.exec(s.slice(start));
  if (!m) return false;
  const word = m[1].toLowerCase();
  if (isMathPrefix(word)) return false;
  return GLUED_WORDS.includes(word) || /^(which|since|option|step|hence|thus|therefore|because|when|where|find|let|so|if|as|no|not|the|for|and|with|from|this|that|write|because)$/i.test(
    word
  );
}

/** Length of a contiguous LaTeX run starting at `start` (index of `\`). */
function measureLatexRun(s: string, start: number): number {
  if (!s.startsWith("\\", start)) return 0;

  const beginMatch = /^\\begin\{([^}]+)\}/.exec(s.slice(start));
  if (beginMatch) {
    const endTag = `\\end{${beginMatch[1]}}`;
    const endIdx = s.indexOf(endTag, start);
    if (endIdx !== -1) return endIdx + endTag.length - start;
  }

  let i = start;
  while (i < s.length) {
    if (s[i] === "\\") {
      const token = readLatexToken(s, i);
      if (!token) {
        i++;
        continue;
      }
      i += token.length;
      while (i < s.length && /[\s,;]/.test(s[i])) i++;
      continue;
    }
    if (looksLikeProseWord(s, i)) break;
    if (/^[=+\-*/0-9.()[\]{}]/.test(s.slice(i))) {
      i++;
      continue;
    }
    break;
  }

  return Math.max(i - start, readLatexToken(s, start)?.length ?? 1);
}

/** Split one undelimited chunk into prose + wrapped math segments. */
export function splitProseAndMath(chunk: string): string {
  let rest = chunk.trim();
  if (!rest) return rest;
  if (!rest.includes("\\")) return splitGluedProseOnly(rest);

  const out: string[] = [];
  let guard = 0;

  while (rest.includes("\\") && guard++ < 40) {
    const firstCmd = rest.search(/\\(?:[a-zA-Z]+|{)/);
    if (firstCmd === -1) {
      out.push(splitGluedProseOnly(rest));
      break;
    }

    let proseEnd = firstCmd;
    while (proseEnd > 0 && rest[proseEnd - 1] === " ") proseEnd--;
    const prose = rest.slice(0, proseEnd).trim();
    const mathLen = measureLatexRun(rest, firstCmd);
    const math = stripSpuriousDollarsInBraces(rest.slice(firstCmd, firstCmd + mathLen).trim());

    if (prose && !isMathPrefix(prose)) out.push(splitGluedProseOnly(prose));

    if (math) {
      const delim = requiresDisplayMath(math) ? "$$" : "$";
      const prefix = prose && isMathPrefix(prose) ? prose : "";
      out.push(`${delim}${prefix}${math}${delim}`);
    }

    rest = rest.slice(firstCmd + mathLen).trim();
  }

  if (rest) out.push(splitGluedProseOnly(rest));
  return out.filter(Boolean).join(" ");
}

/** Walk the string, preserving existing $...$ and normalizing bare regions. */
function normalizeDelimitedAndBare(s: string): string {
  const pieces: string[] = [];
  let i = 0;

  while (i < s.length) {
    if (s.startsWith("$$", i)) {
      const end = s.indexOf("$$", i + 2);
      if (end === -1) {
        pieces.push(splitProseAndMath(s.slice(i)));
        break;
      }
      pieces.push(s.slice(i, end + 2));
      i = end + 2;
      continue;
    }

    if (s[i] === "$") {
      const end = findClosingDollar(s, i);
      if (end === -1) {
        pieces.push(splitProseAndMath(s.slice(i)));
        break;
      }
      pieces.push(s.slice(i, end + 1));
      i = end + 1;
      continue;
    }

    const nextDollar = (() => {
      const dd = s.indexOf("$$", i);
      const d = s.indexOf("$", i);
      if (dd === -1) return d;
      if (d === -1) return dd;
      return Math.min(dd, d);
    })();

    const chunkEnd = nextDollar === -1 ? s.length : nextDollar;
    const chunk = s.slice(i, chunkEnd);
    if (chunk.trim()) pieces.push(splitProseAndMath(chunk));
    i = chunkEnd;
  }

  return pieces.join(" ").replace(/\s{2,}/g, " ").trim();
}

/** True when a solution line is entirely raw LaTeX without $ delimiters. */
export function isBareLatexExpression(s: string): boolean {
  const t = s.trim();
  if (!t.includes("\\")) return false;

  const firstCmd = t.search(/\\(?:[a-zA-Z]+|{)/);
  if (firstCmd > 0) {
    const prose = t.slice(0, firstCmd).replace(/\s+/g, " ").trim();
    if (prose.length >= 6 && !isMathPrefix(prose)) return false;
  }

  const withoutDelimited = t.replace(/\$[^$]+\$/g, "").trim();
  if (withoutDelimited.length < t.length * 0.35) return false;

  return /\\(begin|text|dfrac|frac|Delta|boxed|mathrm|cdot|times|left|right|!|varepsilon|tau|Phi|omega|theta|sin|cos|Big|langle|rangle)/.test(
    t
  );
}

function wrapBareLatexExpression(s: string): string {
  if (!isBareLatexExpression(s)) return s;
  const inner = s.trim();
  if (inner.startsWith("$") && inner.endsWith("$") && inner.length > 2) return inner;
  const delim = requiresDisplayMath(inner) ? "$$" : "$";
  return `${delim}${inner}${delim}`;
}

/** Normalize question stems, options, and other math-bearing text for KaTeX. */
export function normalizeMathContent(text: string): string {
  return normalizeSolutionText(text);
}

/** Remove leading numbering the UI will add via <ol> (e.g. "1. ", "Step 2: "). */
export function stripSolutionStepPrefix(step: string): string {
  let s = step.trim();
  const patterns = [
    /^\d+[\.\)]\s+/,
    /^step\s+\d+[\.\):\-]\s+/i,
    /^\(\d+\)\s+/,
  ];
  for (const re of patterns) {
    if (re.test(s)) {
      s = s.replace(re, "");
      break;
    }
  }
  return s.trim();
}

/** Wrap isolated LaTeX subscripts like n_{air} when not already in $ delimiters. */
function wrapBareSubscripts(text: string): string {
  if (text.includes("$")) return text;
  return text.replace(
    /(?<!\$)(?<![\\])(\b[a-zA-Z](?:_\{[^}]+\}|\^[^{])+)(?!\$)/g,
    (match, _g, offset, full) => {
      const before = full.slice(Math.max(0, offset - 1), offset);
      if (before === "$" || before === "\\") return match;
      return `$${match}$`;
    }
  );
}

export function normalizeSolutionText(text: string): string {
  if (!text) return text;

  let s = insertSpacesBeforeLatexCommands(text.trim());
  s = stripSpuriousDollarsInBraces(s);
  s = normalizeMathDelimiters(s);

  if (isBareLatexExpression(s) && !s.includes("$")) {
    return `$${s}$`;
  }

  s = normalizeDelimitedAndBare(s);

  if (!s.includes("$")) {
    s = wrapBareInlineLatex(s);
    s = wrapBareSubscripts(s);
  }

  return s;
}

/** Strip step numbering only — use with MathText normalizeBare for rendering. */
export function prepareSolutionSteps(steps: string[]): string[] {
  return steps.map((step) => stripSolutionStepPrefix(step)).filter(Boolean);
}

/** Full normalize for persisted physics / API payloads. */
export function normalizeSolutionSteps(steps: string[]): string[] {
  return prepareSolutionSteps(steps).map((step) => normalizeSolutionText(step)).filter(Boolean);
}

export function stripSolutionAnswerPrefix(answer: string): string {
  return answer.trim().replace(/^answer\s*:\s*/i, "");
}

/** Full normalize for persisted physics / API payloads. */
export function prepareSolutionAnswer(answer: string): string {
  return normalizeSolutionText(stripSolutionAnswerPrefix(answer));
}

export function prepareSolutionAnswerForDisplay(answer: string): string {
  return stripSolutionAnswerPrefix(answer);
}
