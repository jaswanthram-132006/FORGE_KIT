import { describe, expect, it } from 'vitest';
import { TOOLS } from '@/registry';
import {
  computeLineDiff,
  computeTextStats,
  convertCase,
  dedupeAndSortLines,
  slugifyText
} from '@/engines/logic/text';
import {
  decodeBase64Utf8,
  decodeJwt,
  encodeBase64Utf8,
  formatJson,
  generateUuids,
  testRegex
} from '@/engines/logic/codec';
import {
  calculateAge,
  calculateDateDiff,
  generatePassword
} from '@/engines/logic/dateUtility';

describe('Phase 3 Text Logic', () => {
  it('computes accurate word, character, sentence, and paragraph statistics', () => {
    const sample = 'Hello world! How are you?\n\nSecond paragraph here.';
    const stats = computeTextStats(sample);
    expect(stats.words).toBe(8);
    expect(stats.characters).toBe(sample.length);
    expect(stats.charactersNoSpaces).toBe(sample.replace(/\s/g, '').length);
    expect(stats.sentences).toBe(3);
    expect(stats.paragraphs).toBe(2);
  });

  it('converts across camelCase, snake_case, kebab-case, Title Case, UPPER, lower, and Sentence case', () => {
    const src = 'hello_world-testCase';
    expect(convertCase(src, 'camel')).toBe('helloWorldTestCase');
    expect(convertCase(src, 'snake')).toBe('hello_world_test_case');
    expect(convertCase(src, 'kebab')).toBe('hello-world-test-case');
    expect(convertCase(src, 'title')).toBe('Hello World Test Case');
    expect(convertCase('Hello World', 'upper')).toBe('HELLO WORLD');
    expect(convertCase('Hello World', 'lower')).toBe('hello world');
    expect(convertCase('hello world. next sentence!', 'sentence')).toBe(
      'Hello world. Next sentence!'
    );
  });

  it('slugifies accented and punctuated strings cleanly', () => {
    expect(slugifyText('Café & Crème: 500+ Browser Tools!')).toBe(
      'cafe-creme-500-browser-tools'
    );
    expect(slugifyText('Hello World', { separator: '_', lowercase: false })).toBe(
      'Hello_World'
    );
  });

  it('deduplicates, trims, removes empty lines, and sorts lines', () => {
    const input = 'banana\n apple \nbanana\n\ncherry\napple';
    const res = dedupeAndSortLines(input, {
      dedupe: true,
      sort: 'asc',
      trim: true,
      removeEmpty: true
    });
    expect(res.output).toBe('apple\nbanana\ncherry');
    expect(res.resultLines).toBe(3);
    expect(res.removedCount).toBe(3);
  });

  it('computes accurate line-by-line diffs', () => {
    const diff = computeLineDiff('line1\nline2\nline3', 'line1\nline2-edited\nline3\nline4');
    expect(diff.unchanged).toBe(2);
    expect(diff.removed).toBe(1);
    expect(diff.added).toBe(2);
    expect(diff.lines.some((l) => l.type === 'removed' && l.text === 'line2')).toBe(true);
    expect(diff.lines.some((l) => l.type === 'added' && l.text === 'line2-edited')).toBe(true);
  });
});

describe('Phase 3 Codec Logic', () => {
  it('formats, minifies, and reports syntax errors for JSON', () => {
    const pretty = formatJson('{"a":1,"b":[2,3]}', { action: 'pretty', indent: 2 });
    expect(pretty.valid).toBe(true);
    expect(pretty.output).toBe('{\n  "a": 1,\n  "b": [\n    2,\n    3\n  ]\n}');

    const minified = formatJson('{\n  "a": 1,\n  "b": true\n}', { action: 'minify' });
    expect(minified.valid).toBe(true);
    expect(minified.output).toBe('{"a":1,"b":true}');

    const invalid = formatJson('{\n  "a": 1,\n  "b": \n}', { action: 'validate' });
    expect(invalid.valid).toBe(false);
    expect(invalid.error?.message).toBeTruthy();
  });

  it('round-trips UTF-8 strings cleanly through Base64', () => {
    const text = 'ForgeKit 🚀 — नमस्ते café';
    const encoded = encodeBase64Utf8(text);
    const decoded = decodeBase64Utf8(encoded);
    expect(decoded.valid).toBe(true);
    expect(decoded.output).toBe(text);

    expect(decodeBase64Utf8('%%%invalid%%%').valid).toBe(false);
  });

  it('decodes JWT header, payload, and checks expiry status', () => {
    const header = encodeBase64Utf8(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const payload = encodeBase64Utf8(
      JSON.stringify({ sub: '123', name: 'Asha', exp: 2000000000 })
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const token = `${header}.${payload}.sig`;

    const validRes = decodeJwt(token, 1700000000);
    expect(validRes.valid).toBe(true);
    expect(validRes.header?.alg).toBe('HS256');
    expect(validRes.payload?.name).toBe('Asha');
    expect(validRes.expiryStatus).toBe('valid');

    const expiredRes = decodeJwt(token, 2100000000);
    expect(expiredRes.valid).toBe(true);
    expect(expiredRes.expiryStatus).toBe('expired');
  });

  it('extracts regex matches and capture groups accurately', () => {
    const res = testRegex('([A-Z]+)-(\\d+)', 'g', 'Items: FK-101, FK-202');
    expect(res.valid).toBe(true);
    expect(res.matches).toHaveLength(2);
    expect(res.matches[0].match).toBe('FK-101');
    expect(res.matches[0].groups).toEqual(['FK', '101']);
    expect(res.matches[1].match).toBe('FK-202');

    const bad = testRegex('([unclosed', 'g', 'abc');
    expect(bad.valid).toBe(false);
  });

  it('generates valid RFC 4122 UUID v4 strings', () => {
    const uuids = generateUuids(5);
    expect(uuids).toHaveLength(5);
    const v4Regex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    for (const id of uuids) {
      expect(id).toMatch(v4Regex);
    }
  });
});

describe('Phase 3 Date & Utility Logic', () => {
  it('calculates exact age in years, months, days, and next birthday countdown', () => {
    const age = calculateAge('2000-02-29', '2026-03-01');
    expect(age.valid).toBe(true);
    expect(age.years).toBe(26);
    expect(age.months).toBe(0);
    expect(age.days).toBe(1);

    const sameDay = calculateAge('1995-08-15', '2026-08-15');
    expect(sameDay.valid).toBe(true);
    expect(sameDay.years).toBe(31);
    expect(sameDay.isBirthdayToday).toBe(true);
    expect(sameDay.nextBirthdayDays).toBe(0);
  });

  it('calculates date differences including weeks and business days', () => {
    // 2026-06-01 (Monday) to 2026-06-08 (Monday) = 7 days, 5 business days, 2 weekend days
    const diff = calculateDateDiff('2026-06-01', '2026-06-08', false);
    expect(diff.valid).toBe(true);
    expect(diff.totalDays).toBe(7);
    expect(diff.weeks).toBe(1);
    expect(diff.remainingDays).toBe(0);
    expect(diff.businessDays).toBe(5);
    expect(diff.weekendDays).toBe(2);
  });

  it('generates secure passwords respecting length and enabled character sets', () => {
    const pw = generatePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true
    });
    expect(pw.password).toHaveLength(20);
    expect(/[A-Z]/.test(pw.password)).toBe(true);
    expect(/[a-z]/.test(pw.password)).toBe(true);
    expect(/[0-9]/.test(pw.password)).toBe(true);
    expect(/[^A-Za-z0-9]/.test(pw.password)).toBe(true);
    expect(pw.entropyBits).toBeGreaterThan(100);

    const digitsOnly = generatePassword({
      length: 12,
      uppercase: false,
      lowercase: false,
      numbers: true,
      symbols: false
    });
    expect(digitsOnly.password).toMatch(/^\d{12}$/);
  });

  it('registers all Phase 3 tools across text, developer, and date-everyday categories', () => {
    const phase3Tools = TOOLS.filter((t) =>
      ['text', 'developer', 'date-everyday'].includes(t.category)
    );
    expect(phase3Tools.length).toBeGreaterThanOrEqual(15);
    expect(TOOLS.length).toBeGreaterThanOrEqual(25);
  });
});
