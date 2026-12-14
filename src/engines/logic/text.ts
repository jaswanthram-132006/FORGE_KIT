export type TextToolMode =
  | 'word-counter'
  | 'case-converter'
  | 'text-diff'
  | 'slugify'
  | 'dedupe-sort'
  | 'find-replace'
  | 'markdown-html'
  | 'extract'
  | 'reverse'
  | 'palindrome'
  | 'lorem-ipsum'
  | 'strip-html'
  | 'line-numbers'
  | 'whitespace-clean'
  | 'text-repeat'
  | 'invisible-clean'
  | 'csv-to-markdown'
  | 'word-frequency'
  | 'readability-score'
  | 'fancy-text'
  | 'markdown-preview'
  | 'remove-line-breaks'
  | 'text-to-speech';

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeLabel: string;
}

export function computeTextStats(text: string): TextStats {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
    : 0;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length
    : 0;
  const lines = text === '' ? 0 : text.split(/\r?\n/).length;

  let readingTimeLabel = '0 sec';
  if (words > 0) {
    const seconds = Math.ceil((words / 200) * 60);
    readingTimeLabel =
      seconds < 60 ? `${seconds} sec` : `${Math.ceil(words / 200)} min`;
  }

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingTimeLabel
  };
}

export type CaseStyle =
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'title'
  | 'upper'
  | 'lower'
  | 'sentence';

function splitIntoWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertCase(input: string, style: CaseStyle): string {
  if (!input) return '';
  switch (style) {
    case 'upper':
      return input.toUpperCase();
    case 'lower':
      return input.toLowerCase();
    case 'sentence': {
      return input
        .toLowerCase()
        .replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
    }
    case 'title': {
      const words = splitIntoWords(input);
      return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
    case 'camel': {
      const words = splitIntoWords(input);
      return words
        .map((w, idx) =>
          idx === 0
            ? w.toLowerCase()
            : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        )
        .join('');
    }
    case 'pascal': {
      const words = splitIntoWords(input);
      return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
    }
    case 'snake': {
      const words = splitIntoWords(input);
      return words.map((w) => w.toLowerCase()).join('_');
    }
    case 'kebab': {
      const words = splitIntoWords(input);
      return words.map((w) => w.toLowerCase()).join('-');
    }
  }
}

export function slugifyText(
  input: string,
  options: { separator?: string; lowercase?: boolean } = {}
): string {
  const sep = options.separator ?? '-';
  const lowercase = options.lowercase ?? true;
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const escapedSep = sep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let slug = normalized
    .replace(/[^a-zA-Z0-9]+/g, sep)
    .replace(new RegExp(`^${escapedSep}+|${escapedSep}+$`, 'g'), '');
  if (lowercase) slug = slug.toLowerCase();
  return slug;
}

export interface DedupeSortOptions {
  dedupe?: boolean;
  sort?: 'none' | 'asc' | 'desc';
  trim?: boolean;
  removeEmpty?: boolean;
  caseSensitive?: boolean;
}

export interface DedupeSortResult {
  output: string;
  originalLines: number;
  resultLines: number;
  removedCount: number;
}

export function dedupeAndSortLines(
  input: string,
  options: DedupeSortOptions = {}
): DedupeSortResult {
  if (!input) {
    return { output: '', originalLines: 0, resultLines: 0, removedCount: 0 };
  }
  const {
    dedupe = true,
    sort = 'asc',
    trim = true,
    removeEmpty = true,
    caseSensitive = true
  } = options;

  const rawLines = input.split(/\r?\n/);
  let lines = rawLines.map((line) => (trim ? line.trim() : line));
  if (removeEmpty) {
    lines = lines.filter((line) => line.length > 0);
  }
  if (dedupe) {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const line of lines) {
      const key = caseSensitive ? line : line.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(line);
      }
    }
    lines = unique;
  }
  if (sort === 'asc') {
    lines = [...lines].sort((a, b) => a.localeCompare(b));
  } else if (sort === 'desc') {
    lines = [...lines].sort((a, b) => b.localeCompare(a));
  }

  return {
    output: lines.join('\n'),
    originalLines: rawLines.length,
    resultLines: lines.length,
    removedCount: Math.max(0, rawLines.length - lines.length)
  };
}

export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  text: string;
  oldLine?: number;
  newLine?: number;
}

export interface DiffResult {
  lines: DiffLine[];
  added: number;
  removed: number;
  unchanged: number;
}

export function computeLineDiff(original: string, modified: string): DiffResult {
  const a = original === '' ? [] : original.split(/\r?\n/);
  const b = modified === '' ? [] : modified.split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  // LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({
        type: 'unchanged',
        text: a[i],
        oldLine: i + 1,
        newLine: j + 1
      });
      unchanged++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'removed', text: a[i], oldLine: i + 1 });
      removed++;
      i++;
    } else {
      lines.push({ type: 'added', text: b[j], newLine: j + 1 });
      added++;
      j++;
    }
  }

  while (i < m) {
    lines.push({ type: 'removed', text: a[i], oldLine: i + 1 });
    removed++;
    i++;
  }
  while (j < n) {
    lines.push({ type: 'added', text: b[j], newLine: j + 1 });
    added++;
    j++;
  }

  return { lines, added, removed, unchanged };
}

export function findAndReplaceText(
  input: string,
  find: string,
  replace: string,
  options: { useRegex?: boolean; caseInsensitive?: boolean } = {}
): { output: string; matchCount: number; error?: string } {
  if (!find) return { output: input, matchCount: 0 };
  try {
    const flags = options.caseInsensitive ? 'gi' : 'g';
    const regex = options.useRegex
      ? new RegExp(find, flags)
      : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    const matches = input.match(regex);
    const matchCount = matches ? matches.length : 0;
    const output = input.replace(regex, replace);
    return { output, matchCount };
  } catch (err) {
    return {
      output: input,
      matchCount: 0,
      error: err instanceof Error ? err.message : 'Invalid regular expression'
    };
  }
}

export function markdownToHtml(markdown: string): string {
  const escaped = markdown
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const lines = escaped.split(/\r?\n/);
  const html: string[] = [];
  let inCodeBlock = false;
  let inList = false;

  const formatInline = (text: string) =>
    text
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      if (!inCodeBlock) {
        inCodeBlock = true;
        html.push('<pre><code>');
      } else {
        inCodeBlock = false;
        html.push('</code></pre>');
      }
      continue;
    }

    if (inCodeBlock) {
      html.push(line);
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      const level = headingMatch[1].length;
      html.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const listMatch = line.match(/^[-*]\s+(.*)$/);
    if (listMatch) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${formatInline(listMatch[1])}</li>`);
      continue;
    }

    if (inList) {
      html.push('</ul>');
      inList = false;
    }

    if (/^---+$/.test(line.trim())) {
      html.push('<hr />');
    } else if (line.startsWith('&gt; ')) {
      html.push(`<blockquote>${formatInline(line.slice(5))}</blockquote>`);
    } else if (line.trim() === '') {
      // skip empty separator
    } else {
      html.push(`<p>${formatInline(line)}</p>`);
    }
  }

  if (inList) html.push('</ul>');
  if (inCodeBlock) html.push('</code></pre>');
  return html.join('\n');
}

export function extractFromText(
  input: string,
  kind: 'emails' | 'urls' | 'numbers'
): string[] {
  const regex =
    kind === 'emails'
      ? /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
      : kind === 'urls'
        ? /https?:\/\/[^\s<>"')\]]+/g
        : /-?\d+(?:\.\d+)?/g;
  const found = input.match(regex) ?? [];
  return Array.from(new Set(found));
}

export function addLineNumbers(
  input: string,
  startAt = 1,
  separator = '. '
): string {
  if (!input) return '';
  return input
    .split(/\r?\n/)
    .map((line, i) => `${startAt + i}${separator}${line}`)
    .join('\n');
}

export function cleanExtraWhitespace(input: string): string {
  return input
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function removeInvisibleChars(input: string): {
  output: string;
  removedCount: number;
} {
  const invisibleRegex = /[\u200B-\u200D\uFEFF\u00AD\u2060\u180E]/g;
  const matches = input.match(invisibleRegex);
  return {
    output: input.replace(invisibleRegex, ''),
    removedCount: matches ? matches.length : 0
  };
}

export function repeatText(
  input: string,
  count: number,
  separator = '\n'
): string {
  const safeCount = Math.max(1, Math.min(200, Math.round(count)));
  return Array.from({ length: safeCount }, () => input).join(separator);
}

export function csvToMarkdownTable(csv: string): string {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return '';
  const rows = lines.map((line) => line.split(',').map((cell) => cell.trim()));
  const colCount = Math.max(...rows.map((r) => r.length));
  const normalizeRow = (r: string[]) =>
    Array.from({ length: colCount }, (_, i) => r[i] ?? '');
  const header = normalizeRow(rows[0]);
  const divider = Array.from({ length: colCount }, () => '---');
  const body = rows.slice(1).map(normalizeRow);

  const fmt = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [fmt(header), fmt(divider), ...body.map(fmt)].join('\n');
}

export function reverseText(
  input: string,
  by: 'chars' | 'words' | 'lines' = 'chars'
): string {
  if (by === 'lines') return input.split(/\r?\n/).reverse().join('\n');
  if (by === 'words') return input.split(/\s+/).reverse().join(' ');
  return Array.from(input).reverse().join('');
}

export function checkPalindrome(input: string): boolean {
  const cleaned = input.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleaned) return false;
  return cleaned === Array.from(cleaned).reverse().join('');
}

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

const LOREM_SENTENCES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.'
];

export function generateLoremIpsum(
  countInput = 2,
  unit: 'paragraphs' | 'sentences' | 'words' = 'paragraphs'
): string {
  if (unit === 'words') {
    const wordsPool = LOREM_SENTENCES.join(' ').split(/\s+/);
    const n = Math.max(1, Math.min(500, Math.round(countInput)));
    return Array.from({ length: n }, (_, i) => wordsPool[i % wordsPool.length]).join(' ');
  }
  if (unit === 'sentences') {
    const n = Math.max(1, Math.min(100, Math.round(countInput)));
    return Array.from({ length: n }, (_, i) => LOREM_SENTENCES[i % LOREM_SENTENCES.length]).join(' ');
  }
  const count = Math.max(1, Math.min(20, Math.round(countInput)));
  return Array.from({ length: count }, (_, idx) => {
    const rotated = [
      ...LOREM_SENTENCES.slice(idx % LOREM_SENTENCES.length),
      ...LOREM_SENTENCES.slice(0, idx % LOREM_SENTENCES.length)
    ];
    return rotated.join(' ');
  }).join('\n\n');
}
