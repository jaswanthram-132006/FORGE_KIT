// Pure client-side helpers for Section 4 Converters, Text, Visual, and Everyday tools
import { hexToRgb, hslToRgb, normalizeHex, rgbToHex, rgbToHsl } from './visual';

// ---- CONVERTERS EXTRAS ----
const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 0) return twoDigitsToWords(rem);
  return `${ONES[h]} Hundred${rem ? ` ${twoDigitsToWords(rem)}` : ''}`;
}

export function numberToWordsSystems(raw: string): {
  valid: boolean;
  indian: string;
  international: string;
  error?: string;
} {
  const clean = raw.replace(/,/g, '').trim();
  if (!/^-?\d+$/.test(clean)) {
    return { valid: false, indian: '', international: '', error: 'Enter a whole integer (up to 15 digits).' };
  }
  const negative = clean.startsWith('-');
  const num = Number(negative ? clean.slice(1) : clean);
  if (!Number.isSafeInteger(num)) {
    return { valid: false, indian: '', international: '', error: 'Integer exceeds safe JS range (9,007,199,254,740,991).' };
  }
  if (num === 0) return { valid: true, indian: 'Zero', international: 'Zero' };

  const formatIndian = (n: number): string => {
    const parts: string[] = [];
    const crore = Math.floor(n / 10_000_000);
    const lakh = Math.floor((n % 10_000_000) / 100_000);
    const thousand = Math.floor((n % 100_000) / 1_000);
    const rest = n % 1_000;
    if (crore > 0) parts.push(`${crore >= 100 ? formatIndian(crore) : twoDigitsToWords(crore)} Crore`);
    if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    if (rest > 0) parts.push(threeDigitsToWords(rest));
    return parts.join(' ').trim();
  };

  const intlScales = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion'];
  const formatIntl = (n: number): string => {
    const groups: string[] = [];
    let rem = n;
    let scaleIdx = 0;
    while (rem > 0) {
      const chunk = rem % 1000;
      if (chunk > 0) {
        const w = threeDigitsToWords(chunk);
        groups.unshift(intlScales[scaleIdx] ? `${w} ${intlScales[scaleIdx]}` : w);
      }
      rem = Math.floor(rem / 1000);
      scaleIdx++;
    }
    return groups.join(' ').trim();
  };

  const prefix = negative ? 'Minus ' : '';
  return {
    valid: true,
    indian: `${prefix}${formatIndian(num)}`,
    international: `${prefix}${formatIntl(num)}`
  };
}

export function textToEncodingDetails(text: string): {
  binary: string;
  hex: string;
  asciiDecimals: string;
} {
  const bytes = new TextEncoder().encode(text);
  const arr = Array.from(bytes);
  return {
    binary: arr.map((b) => b.toString(2).padStart(8, '0')).join(' '),
    hex: arr.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '),
    asciiDecimals: arr.map((b) => String(b)).join(' ')
  };
}

export function binaryOrHexToText(raw: string, radix: 2 | 16): string {
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return '';
  const bytes = new Uint8Array(
    tokens.map((t) => {
      const parsed = parseInt(t, radix);
      return Number.isFinite(parsed) ? parsed & 0xff : 0x3f;
    })
  );
  return new TextDecoder().decode(bytes);
}

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', '-': '-....-'
};

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k])
);

export function encodeMorse(text: string): string {
  return text
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((word) =>
      Array.from(word)
        .map((ch) => MORSE_MAP[ch] ?? '')
        .filter(Boolean)
        .join(' ')
    )
    .filter(Boolean)
    .join(' / ');
}

export function decodeMorse(morse: string): string {
  return morse
    .trim()
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((code) => REVERSE_MORSE[code] ?? '')
        .join('')
    )
    .join(' ');
}

export function applyCaesarCipher(text: string, shift: number): string {
  const norm = ((Math.trunc(shift) % 26) + 26) % 26;
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + norm) % 26) + 65);
      }
      if (code >= 97 && code <= 122) {
        return String.fromCharCode(((code - 97 + norm) % 26) + 97);
      }
      return ch;
    })
    .join('');
}

// ---- TEXT EXTRAS ----
export interface WordFreqRow {
  word: string;
  count: number;
  percent: number;
}

export function computeWordFrequency(text: string, limit = 25): WordFreqRow[] {
  const words = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  if (words.length === 0) return [];
  const counts = new Map<string, number>();
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({
      word,
      count,
      percent: Number(((count / words.length) * 100).toFixed(1))
    }));
}

function countWordSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function computeFleschReadability(text: string): {
  words: number;
  sentences: number;
  syllables: number;
  readingEase: number;
  gradeLevel: number;
  difficultyLabel: string;
} {
  const wordMatches = text.match(/[a-zA-Z0-9']+/g) ?? [];
  const words = wordMatches.length;
  const sentences = Math.max(1, (text.match(/[.!?]+/g) ?? []).length || (words > 0 ? 1 : 0));
  const syllables = wordMatches.reduce((sum, w) => sum + countWordSyllables(w), 0);

  if (words === 0) {
    return {
      words: 0,
      sentences: 0,
      syllables: 0,
      readingEase: 0,
      gradeLevel: 0,
      difficultyLabel: 'Enter text'
    };
  }

  const wPerS = words / sentences;
  const sPerW = syllables / words;
  const readingEase = Math.max(0, Math.min(100, Number((206.835 - 1.015 * wPerS - 84.6 * sPerW).toFixed(1))));
  const gradeLevel = Math.max(0, Number((0.39 * wPerS + 11.8 * sPerW - 15.59).toFixed(1)));

  const difficultyLabel =
    readingEase >= 80
      ? 'Easy (Conversational)'
      : readingEase >= 60
        ? 'Standard (Plain English)'
        : readingEase >= 40
          ? 'Moderately Difficult'
          : 'Academic / Technical';

  return { words, sentences, syllables, readingEase, gradeLevel, difficultyLabel };
}

function mapUnicodeAlphabet(text: string, upperStart: number, lowerStart: number, digitStart?: number): string {
  return Array.from(text)
    .map((ch) => {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(upperStart + (c - 65));
      if (c >= 97 && c <= 122) return String.fromCodePoint(lowerStart + (c - 97));
      if (digitStart !== undefined && c >= 48 && c <= 57) {
        return String.fromCodePoint(digitStart + (c - 48));
      }
      return ch;
    })
    .join('');
}

export function generateFancyTexts(text: string): Array<{ label: string; value: string }> {
  return [
    { label: 'Bold Serif', value: mapUnicodeAlphabet(text, 0x1d400, 0x1d41a, 0x1d7ce) },
    { label: 'Bold Sans', value: mapUnicodeAlphabet(text, 0x1d5d4, 0x1d5ee, 0x1d7ec) },
    { label: 'Italic Sans', value: mapUnicodeAlphabet(text, 0x1d608, 0x1d622) },
    { label: 'Monospace', value: mapUnicodeAlphabet(text, 0x1d670, 0x1d68a, 0x1d7f6) },
    { label: 'Double-Struck', value: mapUnicodeAlphabet(text, 0x1d538, 0x1d552, 0x1d7d8) },
    { label: 'Circled', value: mapUnicodeAlphabet(text, 0x24b6, 0x24d0) },
    {
      label: 'Fullwidth Vaporwave',
      value: Array.from(text)
        .map((ch) => {
          const code = ch.charCodeAt(0);
          if (code === 32) return '\u3000';
          if (code >= 33 && code <= 126) return String.fromCodePoint(code + 0xfee0);
          return ch;
        })
        .join('')
    }
  ];
}

export function removeLineBreaksText(text: string, separator = ' '): string {
  return text
    .replace(/\r?\n+/g, separator)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// ---- VISUAL EXTRAS ----
export type PaletteScheme = 'analogous' | 'complementary' | 'triadic' | 'split' | 'tetradic' | 'monochromatic';

export function generateColorPalette(baseHex: string, scheme: PaletteScheme): string[] {
  const norm = normalizeHex(baseHex) ?? '#B89B72';
  const hsl = rgbToHsl(hexToRgb(norm)!);
  const wrapH = (h: number) => ((Math.round(h) % 360) + 360) % 360;
  const clampL = (l: number) => Math.max(8, Math.min(94, Math.round(l)));

  const fromHsl = (h: number, s: number, l: number) => rgbToHex(hslToRgb({ h: wrapH(h), s, l: clampL(l) }));

  switch (scheme) {
    case 'complementary':
      return [
        norm,
        fromHsl(hsl.h, hsl.s, hsl.l - 16),
        fromHsl(hsl.h, hsl.s, hsl.l + 18),
        fromHsl(hsl.h + 180, hsl.s, hsl.l),
        fromHsl(hsl.h + 180, hsl.s, hsl.l + 15)
      ];
    case 'analogous':
      return [
        fromHsl(hsl.h - 40, hsl.s, hsl.l),
        fromHsl(hsl.h - 20, hsl.s, hsl.l),
        norm,
        fromHsl(hsl.h + 20, hsl.s, hsl.l),
        fromHsl(hsl.h + 40, hsl.s, hsl.l)
      ];
    case 'triadic':
      return [
        norm,
        fromHsl(hsl.h + 120, hsl.s, hsl.l),
        fromHsl(hsl.h + 240, hsl.s, hsl.l),
        fromHsl(hsl.h + 120, hsl.s, hsl.l + 16),
        fromHsl(hsl.h + 240, hsl.s, hsl.l - 14)
      ];
    case 'split':
      return [
        norm,
        fromHsl(hsl.h + 150, hsl.s, hsl.l),
        fromHsl(hsl.h + 210, hsl.s, hsl.l),
        fromHsl(hsl.h, hsl.s, hsl.l + 18),
        fromHsl(hsl.h, hsl.s, hsl.l - 18)
      ];
    case 'tetradic':
      return [
        norm,
        fromHsl(hsl.h + 90, hsl.s, hsl.l),
        fromHsl(hsl.h + 180, hsl.s, hsl.l),
        fromHsl(hsl.h + 270, hsl.s, hsl.l),
        fromHsl(hsl.h, hsl.s, hsl.l + 20)
      ];
    case 'monochromatic':
      return [
        fromHsl(hsl.h, hsl.s, 90),
        fromHsl(hsl.h, hsl.s, 72),
        norm,
        fromHsl(hsl.h, hsl.s, 36),
        fromHsl(hsl.h, hsl.s, 18)
      ];
  }
}

export function generateTailwindScale(baseHex: string): Array<{ stop: number; hex: string }> {
  const norm = normalizeHex(baseHex) ?? '#38bdf8';
  const hsl = rgbToHsl(hexToRgb(norm)!);
  const stops: Array<{ stop: number; l: number }> = [
    { stop: 50, l: 96 },
    { stop: 100, l: 91 },
    { stop: 200, l: 82 },
    { stop: 300, l: 71 },
    { stop: 400, l: 60 },
    { stop: 500, l: 49 },
    { stop: 600, l: 41 },
    { stop: 700, l: 33 },
    { stop: 800, l: 25 },
    { stop: 900, l: 17 },
    { stop: 950, l: 10 }
  ];
  return stops.map((s) => ({
    stop: s.stop,
    hex: s.stop === 500 ? norm : rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: s.l }))
  }));
}

export type ColorBlindType = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

const CVD_MATRICES: Record<ColorBlindType, number[]> = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114]
};

export function simulateColorBlindnessHex(hex: string, type: ColorBlindType): string {
  const rgb = hexToRgb(normalizeHex(hex) ?? '#38bdf8')!;
  const m = CVD_MATRICES[type];
  const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return rgbToHex({
    r: clamp255(rgb.r * m[0] + rgb.g * m[1] + rgb.b * m[2]),
    g: clamp255(rgb.r * m[3] + rgb.g * m[4] + rgb.b * m[5]),
    b: clamp255(rgb.r * m[6] + rgb.g * m[7] + rgb.b * m[8])
  });
}

export function extractDominantColorsFromRgba(data: Uint8ClampedArray, maxColors = 6): string[] {
  const buckets = new Map<string, { rSum: number; gSum: number; bSum: number; count: number }>();
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count++;
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }
  }
  return Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, maxColors)
    .map((b) =>
      rgbToHex({
        r: Math.round(b.rSum / b.count),
        g: Math.round(b.gSum / b.count),
        b: Math.round(b.bSum / b.count)
      })
    );
}

export function generateSvgBlobPath(points = 8, variance = 0.25, seed = 1): string {
  const n = Math.max(5, Math.min(14, Math.round(points)));
  const cx = 100;
  const cy = 100;
  const baseR = 72;
  const coords: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 * i) / n;
    const pseudo = Math.sin(seed * 12.9898 + i * 78.233) * 0.5 + 0.5;
    const r = baseR * (1 - variance * 0.5 + pseudo * variance);
    coords.push({
      x: Number((cx + Math.cos(angle) * r).toFixed(1)),
      y: Number((cy + Math.sin(angle) * r).toFixed(1))
    });
  }

  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = coords[i];
    const p1 = coords[(i + 1) % n];
    const midX = Number(((p0.x + p1.x) / 2).toFixed(1));
    const midY = Number(((p0.y + p1.y) / 2).toFixed(1));
    if (i === 0) {
      const prev = coords[n - 1];
      const startX = Number(((prev.x + p0.x) / 2).toFixed(1));
      const startY = Number(((prev.y + p0.y) / 2).toFixed(1));
      d += `M ${startX} ${startY} `;
    }
    d += `Q ${p0.x} ${p0.y} ${midX} ${midY} `;
  }
  return `${d.trim()} Z`;
}

export function generateSvgWavePath(amplitude = 26, frequency = 2, phase = 0): string {
  const width = 1200;
  const height = 220;
  const midY = 120;
  const steps = 24;
  const pts: string[] = [`M 0 ${height}`, `L 0 ${midY}`];
  for (let i = 0; i <= steps; i++) {
    const x = Math.round((width * i) / steps);
    const y = Math.round(midY + Math.sin((i / steps) * Math.PI * 2 * frequency + phase) * amplitude);
    pts.push(`L ${x} ${y}`);
  }
  pts.push(`L ${width} ${height}`, 'Z');
  return pts.join(' ');
}

// ---- DATE & EVERYDAY EXTRAS ----
export function calculateWeekAndDayInfo(isoDateStr: string): {
  valid: boolean;
  weekday: string;
  isoWeek: number;
  dayOfYear: number;
  quarter: number;
  daysLeftInYear: number;
  error?: string;
} {
  const m = isoDateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return { valid: false, weekday: '', isoWeek: 0, dayOfYear: 0, quarter: 0, daysLeftInYear: 0, error: 'Enter YYYY-MM-DD' };
  }
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo || dt.getUTCDate() !== d) {
    return { valid: false, weekday: '', isoWeek: 0, dayOfYear: 0, quarter: 0, daysLeftInYear: 0, error: 'Invalid calendar date' };
  }

  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(dt);
  const startOfYear = Date.UTC(y, 0, 1);
  const dayOfYear = Math.floor((dt.getTime() - startOfYear) / 86_400_000) + 1;
  const daysInYear = isLeapYearBool(y) ? 366 : 365;
  const daysLeftInYear = daysInYear - dayOfYear;
  const quarter = Math.floor(mo / 3) + 1;

  // ISO week date calculation
  const temp = new Date(dt.getTime());
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const isoWeek = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);

  return { valid: true, weekday, isoWeek, dayOfYear, quarter, daysLeftInYear };
}

export function isLeapYearBool(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function checkLeapYearInfo(rawYear: number): {
  year: number;
  isLeap: boolean;
  daysInYear: number;
  reason: string;
  nextLeapYear: number;
} {
  const year = Math.max(1, Math.min(9999, Math.trunc(rawYear || 2026)));
  const isLeap = isLeapYearBool(year);
  const reason =
    year % 400 === 0
      ? `${year} is divisible by 400 (Leap Year)`
      : year % 100 === 0
        ? `${year} is divisible by 100 but not 400 (Common Year)`
        : year % 4 === 0
          ? `${year} is divisible by 4 and not by 100 (Leap Year)`
          : `${year} is not divisible by 4 (Common Year)`;

  let next = year + 1;
  while (!isLeapYearBool(next)) next++;

  return { year, isLeap, daysInYear: isLeap ? 366 : 365, reason, nextLeapYear: next };
}
