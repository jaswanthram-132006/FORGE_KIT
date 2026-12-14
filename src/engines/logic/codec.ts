export type CodecToolMode =
  | 'json-format'
  | 'base64'
  | 'url-codec'
  | 'jwt-decode'
  | 'regex-tester'
  | 'uuid-generator'
  | 'hash-generator'
  | 'unix-timestamp'
  | 'chmod-calculator'
  | 'csv-json'
  | 'query-string'
  | 'html-escape'
  | 'env-to-json'
  | 'cron-explainer'
  | 'http-status'
  | 'mime-types'
  | 'semver-compare'
  | 'md5-hash'
  | 'hmac-generator'
  | 'aes-encrypt-decrypt'
  | 'json-yaml'
  | 'xml-json'
  | 'json-to-ts'
  | 'jsonpath-tester'
  | 'code-formatter-minifier'
  | 'sql-formatter'
  | 'curl-to-code'
  | 'user-agent-parser'
  | 'fake-data-generator'
  | 'ip-cidr-calculator'
  | 'ascii-unicode-table';

export interface JsonFormatResult {
  valid: boolean;
  output: string;
  error?: {
    message: string;
    line?: number;
    column?: number;
  };
  stats?: {
    bytes: number;
    lines: number;
    type: string;
  };
}

function getLineColFromIndex(source: string, index: number): { line: number; column: number } {
  const slice = source.slice(0, Math.max(0, index));
  const lines = slice.split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1
  };
}

export function formatJson(
  input: string,
  options: { action?: 'pretty' | 'minify' | 'validate'; indent?: number } = {}
): JsonFormatResult {
  const { action = 'pretty', indent = 2 } = options;
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      output: '',
      error: { message: 'Enter JSON to format or validate.' }
    };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    const output =
      action === 'minify'
        ? JSON.stringify(parsed)
        : JSON.stringify(parsed, null, indent);

    const bytes = new TextEncoder().encode(output).length;
    const type = Array.isArray(parsed)
      ? `Array (${parsed.length} items)`
      : parsed === null
        ? 'null'
        : typeof parsed === 'object'
          ? `Object (${Object.keys(parsed as Record<string, unknown>).length} keys)`
          : typeof parsed;

    return {
      valid: true,
      output,
      stats: {
        bytes,
        lines: output.split('\n').length,
        type
      }
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Invalid JSON';
    let line: number | undefined;
    let column: number | undefined;

    const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (lineColMatch) {
      line = Number(lineColMatch[1]);
      column = Number(lineColMatch[2]);
    } else {
      const posMatch = rawMsg.match(/position\s+(\d+)/i);
      if (posMatch) {
        const loc = getLineColFromIndex(trimmed, Number(posMatch[1]));
        line = loc.line;
        column = loc.column;
      }
    }

    return {
      valid: false,
      output: '',
      error: {
        message: rawMsg,
        line,
        column
      }
    };
  }
}

export function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(base64: string): {
  valid: boolean;
  output: string;
  error?: string;
} {
  try {
    const cleaned = base64.trim().replace(/\s+/g, '');
    if (!cleaned) return { valid: true, output: '' };
    const normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const output = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { valid: true, output };
  } catch {
    return {
      valid: false,
      output: '',
      error: 'Invalid Base64 input or malformed UTF-8 sequence.'
    };
  }
}

export function encodeUrlComponentSafe(input: string): string {
  return encodeURIComponent(input);
}

export function decodeUrlComponentSafe(input: string): {
  valid: boolean;
  output: string;
  error?: string;
} {
  try {
    return { valid: true, output: decodeURIComponent(input) };
  } catch {
    return { valid: false, output: '', error: 'Malformed URI escape sequence.' };
  }
}

export interface JwtDecodeResult {
  valid: boolean;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signature?: string;
  expiryStatus: 'valid' | 'expired' | 'not-yet-valid' | 'no-exp';
  expiresAtIso?: string;
  issuedAtIso?: string;
  error?: string;
}

export function decodeJwt(
  token: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): JwtDecodeResult {
  const trimmed = token.trim();
  if (!trimmed) {
    return {
      valid: false,
      expiryStatus: 'no-exp',
      error: 'Paste a JWT token (header.payload.signature).'
    };
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return {
      valid: false,
      expiryStatus: 'no-exp',
      error: `JWT must have 3 dot-separated segments (found ${parts.length}).`
    };
  }

  const headerDecoded = decodeBase64Utf8(parts[0]);
  const payloadDecoded = decodeBase64Utf8(parts[1]);

  if (!headerDecoded.valid || !payloadDecoded.valid) {
    return {
      valid: false,
      expiryStatus: 'no-exp',
      error: 'Failed to Base64URL-decode JWT header or payload.'
    };
  }

  try {
    const header = JSON.parse(headerDecoded.output) as Record<string, unknown>;
    const payload = JSON.parse(payloadDecoded.output) as Record<string, unknown>;

    let expiryStatus: JwtDecodeResult['expiryStatus'] = 'no-exp';
    let expiresAtIso: string | undefined;
    let issuedAtIso: string | undefined;

    if (typeof payload.iat === 'number') {
      issuedAtIso = new Date(payload.iat * 1000).toISOString();
    }
    if (typeof payload.exp === 'number') {
      expiresAtIso = new Date(payload.exp * 1000).toISOString();
      if (nowSeconds >= payload.exp) {
        expiryStatus = 'expired';
      } else if (typeof payload.nbf === 'number' && nowSeconds < payload.nbf) {
        expiryStatus = 'not-yet-valid';
      } else {
        expiryStatus = 'valid';
      }
    }

    return {
      valid: true,
      header,
      payload,
      signature: parts[2],
      expiryStatus,
      expiresAtIso,
      issuedAtIso
    };
  } catch {
    return {
      valid: false,
      expiryStatus: 'no-exp',
      error: 'JWT header or payload is not valid JSON.'
    };
  }
}

export interface RegexMatchItem {
  index: number;
  end: number;
  match: string;
  groups: string[];
  namedGroups?: Record<string, string>;
}

export interface RegexSegment {
  text: string;
  isMatch: boolean;
  matchIdx?: number;
}

export interface RegexTestResult {
  valid: boolean;
  matches: RegexMatchItem[];
  segments: RegexSegment[];
  error?: string;
}

export function testRegex(
  pattern: string,
  flags: string,
  text: string
): RegexTestResult {
  if (!pattern) {
    return {
      valid: true,
      matches: [],
      segments: text ? [{ text, isMatch: false }] : []
    };
  }

  try {
    const normalizedFlags = flags.includes('g') ? flags : `${flags}g`;
    const regex = new RegExp(pattern, normalizedFlags);
    const matches: RegexMatchItem[] = [];

    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = regex.exec(text)) !== null && guard < 2000) {
      guard++;
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        match: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? { ...m.groups } : undefined
      });
      if (m[0].length === 0) {
        regex.lastIndex++;
      }
      if (!flags.includes('g')) break;
    }

    const segments: RegexSegment[] = [];
    let cursor = 0;
    matches.forEach((item, idx) => {
      if (item.index > cursor) {
        segments.push({ text: text.slice(cursor, item.index), isMatch: false });
      }
      if (item.end > item.index) {
        segments.push({
          text: text.slice(item.index, item.end),
          isMatch: true,
          matchIdx: idx
        });
      }
      cursor = Math.max(cursor, item.end);
    });
    if (cursor < text.length) {
      segments.push({ text: text.slice(cursor), isMatch: false });
    }

    return { valid: true, matches, segments };
  } catch (err) {
    return {
      valid: false,
      matches: [],
      segments: text ? [{ text, isMatch: false }] : [],
      error: err instanceof Error ? err.message : 'Invalid regular expression'
    };
  }
}

export function generateUuids(
  count = 5,
  options: { uppercase?: boolean; hyphens?: boolean } = {}
): string[] {
  const safeCount = Math.max(1, Math.min(100, Math.round(count)));
  const { uppercase = false, hyphens = true } = options;

  return Array.from({ length: safeCount }, () => {
    let uuid: string = globalThis.crypto.randomUUID();
    if (!hyphens) uuid = uuid.replace(/-/g, '');
    if (uppercase) uuid = uuid.toUpperCase();
    return uuid;
  });
}

export async function computeHash(
  input: string,
  algorithm: 'SHA-256' | 'SHA-512' | 'SHA-1' = 'SHA-256'
): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest(algorithm, bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function parseUnixTimestamp(input: string): {
  valid: boolean;
  seconds?: number;
  milliseconds?: number;
  iso?: string;
  utc?: string;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, error: 'Enter an epoch timestamp or date string.' };

  if (/^-?\d+$/.test(trimmed)) {
    const raw = Number(trimmed);
    const ms = Math.abs(raw) < 1e12 ? raw * 1000 : raw;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) {
      return { valid: false, error: 'Timestamp out of range.' };
    }
    return {
      valid: true,
      seconds: Math.floor(ms / 1000),
      milliseconds: ms,
      iso: date.toISOString(),
      utc: date.toUTCString()
    };
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    return { valid: false, error: 'Unable to parse timestamp or date string.' };
  }
  return {
    valid: true,
    seconds: Math.floor(parsed / 1000),
    milliseconds: parsed,
    iso: new Date(parsed).toISOString(),
    utc: new Date(parsed).toUTCString()
  };
}

export function chmodToSymbolic(octal: string): string {
  if (!/^[0-7]{3}$/.test(octal)) return 'Invalid';
  const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
  return octal
    .split('')
    .map((d) => map[Number(d)])
    .join('');
}

export function csvToJson(csv: string): { valid: boolean; output: string; error?: string } {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    return { valid: false, output: '', error: 'Provide CSV with header and at least one row.' };
  }
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
  return { valid: true, output: JSON.stringify(rows, null, 2) };
}

export function jsonToCsv(jsonStr: string): { valid: boolean; output: string; error?: string } {
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { valid: false, output: '', error: 'Provide a non-empty JSON array of objects.' };
    }
    const first = parsed[0] as Record<string, unknown>;
    const headers = Object.keys(first);
    const rows = parsed.map((row) =>
      headers
        .map((h) => {
          const val = String((row as Record<string, unknown>)[h] ?? '');
          return val.includes(',') || val.includes('"')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(',')
    );
    return { valid: true, output: [headers.join(','), ...rows].join('\n') };
  } catch (err) {
    return {
      valid: false,
      output: '',
      error: err instanceof Error ? err.message : 'Invalid JSON array'
    };
  }
}

export function parseQueryStringToJson(raw: string): string {
  const cleaned = raw.trim().replace(/^\?/, '');
  const urlQuery = cleaned.includes('?') ? cleaned.split('?')[1] : cleaned;
  const params = new URLSearchParams(urlQuery);
  const obj: Record<string, string | string[]> = {};
  for (const [k, v] of params.entries()) {
    if (k in obj) {
      const existing = obj[k];
      obj[k] = Array.isArray(existing) ? [...existing, v] : [existing, v];
    } else {
      obj[k] = v;
    }
  }
  return JSON.stringify(obj, null, 2);
}

export function escapeHtmlEntities(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function unescapeHtmlEntities(input: string): string {
  return input
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

export function envToJson(envText: string): string {
  const result: Record<string, string> = {};
  for (const rawLine of envText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) result[key] = val;
  }
  return JSON.stringify(result, null, 2);
}

export function explainCronExpression(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return 'Standard cron requires 5 fields: minute hour day-of-month month day-of-week';
  }
  const [min, hour, dom, mon, dow] = parts;
  return [
    `Minute: ${min === '*' ? 'every minute' : min}`,
    `Hour: ${hour === '*' ? 'every hour' : hour}`,
    `Day of Month: ${dom === '*' ? 'every day' : dom}`,
    `Month: ${mon === '*' ? 'every month' : mon}`,
    `Day of Week: ${dow === '*' ? 'every weekday' : dow}`
  ].join('\n');
}

export function compareSemver(a: string, b: string): string {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number(n) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return `${a} > ${b} (newer)`;
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return `${a} < ${b} (older)`;
  }
  return `${a} === ${b} (equal)`;
}

export const HTTP_STATUS_CODES: Array<{ code: number; title: string; detail: string }> = [
  { code: 200, title: 'OK', detail: 'Request succeeded.' },
  { code: 201, title: 'Created', detail: 'New resource created.' },
  { code: 204, title: 'No Content', detail: 'Succeeded with empty body.' },
  { code: 301, title: 'Moved Permanently', detail: 'Permanent URL redirect.' },
  { code: 304, title: 'Not Modified', detail: 'Cached version is still valid.' },
  { code: 400, title: 'Bad Request', detail: 'Malformed syntax or invalid payload.' },
  { code: 401, title: 'Unauthorized', detail: 'Authentication credentials missing or invalid.' },
  { code: 403, title: 'Forbidden', detail: 'Authenticated but lacks permission.' },
  { code: 404, title: 'Not Found', detail: 'Resource could not be found.' },
  { code: 409, title: 'Conflict', detail: 'State conflict with target resource.' },
  { code: 422, title: 'Unprocessable Entity', detail: 'Validation failed on request payload.' },
  { code: 429, title: 'Too Many Requests', detail: 'Rate limit exceeded.' },
  { code: 500, title: 'Internal Server Error', detail: 'Unexpected server error.' },
  { code: 502, title: 'Bad Gateway', detail: 'Invalid response from upstream.' },
  { code: 503, title: 'Service Unavailable', detail: 'Server temporarily overloaded or down.' },
  { code: 504, title: 'Gateway Timeout', detail: 'Upstream server timed out.' }
];

export const COMMON_MIME_TYPES: Array<{ ext: string; mime: string }> = [
  { ext: '.html', mime: 'text/html' },
  { ext: '.css', mime: 'text/css' },
  { ext: '.js / .mjs', mime: 'application/javascript' },
  { ext: '.json', mime: 'application/json' },
  { ext: '.svg', mime: 'image/svg+xml' },
  { ext: '.png', mime: 'image/png' },
  { ext: '.jpg / .jpeg', mime: 'image/jpeg' },
  { ext: '.webp', mime: 'image/webp' },
  { ext: '.pdf', mime: 'application/pdf' },
  { ext: '.woff2', mime: 'font/woff2' },
  { ext: '.csv', mime: 'text/csv' },
  { ext: '.xml', mime: 'application/xml' },
  { ext: '.zip', mime: 'application/zip' }
];
