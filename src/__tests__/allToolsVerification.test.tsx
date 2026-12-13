import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  ALL_TOOLS,
  CATEGORIES,
  getCategoryById,
  getRedirectTargetSlug,
  getRelatedTools,
  getToolById,
  getToolBySlug,
  getToolsByCategory,
  TOOL_REDIRECTS,
  TOOLS
} from '@/registry';
import { CATEGORY_IDS, VALID_ENGINES, type ToolDefinition } from '@/types/tool';
import { ToastProvider } from '@/components/Toast';
import { CommandPaletteProvider } from '@/context/CommandPaletteContext';
import { AppLayout } from '@/components/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { CategoryPage } from '@/pages/CategoryPage';
import { ToolPage } from '@/pages/ToolPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Direct imports of all 7 reusable engines so we can smoke-mount every tool synchronously
import { ConversionEngine } from '@/engines/ConversionEngine';
import { FormulaEngine } from '@/engines/FormulaEngine';
import { TextEngine } from '@/engines/TextEngine';
import { CodecEngine } from '@/engines/CodecEngine';
import { DateUtilityEngine } from '@/engines/DateUtilityEngine';
import { CanvasPdfEngine } from '@/engines/CanvasPdfEngine';
import { VisualEngine } from '@/engines/VisualEngine';

// Pure math & logic modules
import { convertAllUnits, type ConversionConfig } from '@/engines/math/conversion';
import {
  evaluateFormula,
  type FormulaInputs,
  type FormulaToolConfig
} from '@/engines/math/formulas';
import {
  addLineNumbers,
  checkPalindrome,
  cleanExtraWhitespace,
  computeLineDiff,
  computeTextStats,
  convertCase,
  csvToMarkdownTable,
  dedupeAndSortLines,
  extractFromText,
  findAndReplaceText,
  generateLoremIpsum,
  markdownToHtml,
  removeInvisibleChars,
  repeatText,
  reverseText,
  slugifyText,
  stripHtml,
  type CaseStyle
} from '@/engines/logic/text';
import {
  chmodToSymbolic,
  COMMON_MIME_TYPES,
  compareSemver,
  computeHash,
  csvToJson,
  decodeBase64Utf8,
  decodeJwt,
  decodeUrlComponentSafe,
  encodeBase64Utf8,
  encodeUrlComponentSafe,
  envToJson,
  escapeHtmlEntities,
  explainCronExpression,
  formatJson,
  generateUuids,
  HTTP_STATUS_CODES,
  jsonToCsv,
  parseQueryStringToJson,
  parseUnixTimestamp,
  testRegex
} from '@/engines/logic/codec';
import {
  addSubtractDate,
  calculateAge,
  calculateDateDiff,
  createPomodoroState,
  DEFAULT_WORLD_CLOCK_CITIES,
  formatTimerSeconds,
  formatWorldClock,
  generateMemorablePassphrase,
  generatePassword,
  pickRandomItems,
  randomIntInclusive,
  splitIntoTeams,
  tickPomodoroState
} from '@/engines/logic/dateUtility';
import {
  calculateAspectDimensions,
  calculateSavingsPercent,
  formatFileSize,
  getExtensionForMime,
  getLabelForMime,
  parsePageRanges,
  type ImageOutputMime
} from '@/engines/logic/media';
import {
  calculateAspectRatioInfo,
  generateBorderRadiusCss,
  generateBoxShadowCss,
  generateClampCss,
  generateCssFilterCss,
  generateGlassmorphismCss,
  generateGradientCss,
  generateTextShadowCss,
  getContrastRatio,
  hexToRgb,
  normalizeHex,
  rgbToHsl,
  rgbToOklch
} from '@/engines/logic/visual';

function renderWithProviders(element: React.ReactElement, initialEntry = '/') {
  const errSpy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    const first = String(args[0] ?? '');
    if (first.includes('useLayoutEffect does nothing on the server')) return;
    process.stderr.write(`${args.map(String).join(' ')}\n`);
  });
  try {
    return renderToStaticMarkup(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ToastProvider>
          <CommandPaletteProvider>{element}</CommandPaletteProvider>
        </ToastProvider>
      </MemoryRouter>
    );
  } finally {
    errSpy.mockRestore();
  }
}

function renderEngineDirect(tool: ToolDefinition): string {
  switch (tool.engine) {
    case 'conversion':
      return renderWithProviders(<ConversionEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'formula':
      return renderWithProviders(<FormulaEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'text':
      return renderWithProviders(<TextEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'codec':
      return renderWithProviders(<CodecEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'date-utility':
      return renderWithProviders(<DateUtilityEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'canvas-pdf':
      return renderWithProviders(<CanvasPdfEngine tool={tool} />, `/tool/${tool.slug}`);
    case 'visual':
      return renderWithProviders(<VisualEngine tool={tool} />, `/tool/${tool.slug}`);
    default:
      throw new Error(`Unsupported engine "${tool.engine}" on tool "${tool.slug}"`);
  }
}

describe('ForgeKit All-Tool End-to-End Automated Verification', () => {
  it('verifies registry integrity, exact 438 tool count, unique IDs/slugs, redirects, and route lookups', () => {
    expect(ALL_TOOLS).toHaveLength(438);
    expect(TOOLS).toHaveLength(438);
    expect(CATEGORIES).toHaveLength(7);

    const seenIds = new Set<string>();
    const seenSlugs = new Set<string>();
    const validCategories = new Set<string>(CATEGORY_IDS);
    const validEngines = new Set<string>(VALID_ENGINES.filter((e) => e !== 'placeholder'));

    for (const tool of ALL_TOOLS) {
      expect(seenIds.has(tool.id)).toBe(false);
      expect(seenSlugs.has(tool.slug)).toBe(false);
      seenIds.add(tool.id);
      seenSlugs.add(tool.slug);

      expect(validCategories.has(tool.category)).toBe(true);
      expect(validEngines.has(tool.engine)).toBe(true);
      expect(getCategoryById(tool.category)).toBeDefined();
      expect(getToolBySlug(tool.slug)?.id).toBe(tool.id);
      expect(getToolById(tool.id)?.slug).toBe(tool.slug);
      expect(tool.seo.title).toMatch(/ForgeKit$/);
      expect(tool.tags.length).toBeGreaterThan(0);

      const related = getRelatedTools(tool, 3);
      expect(related.every((r) => r.id !== tool.id)).toBe(true);
    }

    for (const [oldSlug, targetSlug] of Object.entries(TOOL_REDIRECTS)) {
      expect(getRedirectTargetSlug(oldSlug)).toBe(targetSlug);
      expect(getToolBySlug(targetSlug)).toBeDefined();
    }

    for (const cat of CATEGORIES) {
      expect(getToolsByCategory(cat.id).length).toBeGreaterThan(0);
    }
  });

  it('executes every Converter tool (152 tools) cleanly across default and target units', () => {
    const converters = getToolsByCategory('converters');
    expect(converters).toHaveLength(152);

    for (const tool of converters) {
      const cfg = tool.config as unknown as ConversionConfig;
      expect(cfg.units.length).toBeGreaterThanOrEqual(2);
      const rows = convertAllUnits(cfg.defaultValue, cfg.defaultFrom, cfg.units, cfg.mode, 4);
      expect(rows.length).toBe(cfg.units.length);

      const fromRow = rows.find((r) => r.unit.id === cfg.defaultFrom);
      const toRow = rows.find((r) => r.unit.id === cfg.defaultTo);
      expect(fromRow).toBeDefined();
      expect(toRow).toBeDefined();
      expect(fromRow?.formatted).not.toContain('NaN');
      expect(toRow?.formatted).not.toContain('NaN');

      if (cfg.mode !== 'number-base' && cfg.mode !== 'roman') {
        expect(Number.isFinite(toRow?.numericValue)).toBe(true);
      }
    }
  });

  it('executes every Calculator tool (138 tools) cleanly at default, min, and max bounds', () => {
    const calculators = getToolsByCategory('calculators');
    expect(calculators).toHaveLength(138);

    for (const tool of calculators) {
      const cfg = tool.config as unknown as FormulaToolConfig;
      expect(Array.isArray(cfg.fields)).toBe(true);
      expect(cfg.fields.length).toBeGreaterThan(0);

      const defaults: FormulaInputs = {};
      const mins: FormulaInputs = {};
      const maxs: FormulaInputs = {};

      for (const field of cfg.fields) {
        defaults[field.id] = field.defaultValue;
        if (field.type === 'number') {
          mins[field.id] = field.min ?? field.defaultValue;
          maxs[field.id] = field.max ?? field.defaultValue;
        } else {
          mins[field.id] = field.defaultValue;
          maxs[field.id] = field.defaultValue;
        }
      }

      for (const sampleInputs of [defaults, mins, maxs]) {
        const res = evaluateFormula(cfg, sampleInputs);
        expect(res.primaryCards.length).toBeGreaterThan(0);
        for (const card of res.primaryCards) {
          expect(Number.isFinite(card.value)).toBe(true);
          expect(card.formatted).not.toContain('NaN');
          expect(card.formatted).not.toContain('undefined');
        }
        for (const metric of res.secondaryMetrics) {
          expect(metric.formatted).not.toContain('NaN');
          expect(metric.formatted).not.toContain('undefined');
        }
      }
    }
  });

  it('executes every Text tool config (44 tools) cleanly through text logic handlers', () => {
    const textTools = getToolsByCategory('text');
    expect(textTools).toHaveLength(44);

    for (const tool of textTools) {
      const cfg = tool.config as {
        mode: string;
        defaultCase?: CaseStyle;
        defaultSeparator?: string;
        defaultSort?: 'none' | 'asc' | 'desc';
        defaultBy?: 'chars' | 'words' | 'lines';
        defaultExtract?: 'emails' | 'urls' | 'numbers';
        defaultUnit?: 'paragraphs' | 'sentences' | 'words';
        defaultStart?: number;
        defaultCount?: number;
      };
      expect(typeof cfg.mode).toBe('string');

      switch (cfg.mode) {
        case 'word-counter': {
          const stats = computeTextStats('ForgeKit builds 610 browser tools.\nZero backend latency.');
          expect(stats.words).toBeGreaterThan(0);
          expect(stats.readingTimeLabel.length).toBeGreaterThan(0);
          break;
        }
        case 'case-converter': {
          const out = convertCase('Hello ForgeKit World', cfg.defaultCase ?? 'camel');
          expect(out.length).toBeGreaterThan(0);
          break;
        }
        case 'text-diff': {
          const diff = computeLineDiff('alpha\nbeta', 'alpha\ngamma');
          expect(diff.added).toBe(1);
          expect(diff.removed).toBe(1);
          break;
        }
        case 'dedupe-sort': {
          const out = dedupeAndSortLines('b\na\nb', {
            dedupe: true,
            sort: cfg.defaultSort ?? 'asc',
            trim: true,
            removeEmpty: true
          });
          expect(out.output.length).toBeGreaterThan(0);
          break;
        }
        case 'slugify': {
          const out = slugifyText('ForgeKit 610 Tools!', {
            separator: cfg.defaultSeparator ?? '-',
            lowercase: true
          });
          expect(out).toMatch(/^forgekit/);
          break;
        }
        case 'find-replace': {
          const out = findAndReplaceText('hello world', 'world', 'forgekit', {
            useRegex: false,
            caseInsensitive: true
          });
          expect(out.output).toBe('hello forgekit');
          break;
        }
        case 'line-numbers': {
          const out = addLineNumbers('a\nb', cfg.defaultStart ?? 1);
          expect(out).toContain('a');
          break;
        }
        case 'whitespace-clean': {
          expect(cleanExtraWhitespace('a   b \n\n\n c')).toBe('a b\n\nc');
          break;
        }
        case 'invisible-clean': {
          const res = removeInvisibleChars('hi\u200Bthere');
          expect(res.output).toBe('hithere');
          expect(res.removedCount).toBe(1);
          break;
        }
        case 'text-repeat': {
          expect(repeatText('x', cfg.defaultCount ?? 3, '-')).toBe('x-x-x');
          break;
        }
        case 'csv-to-markdown': {
          const md = csvToMarkdownTable('Name,Role\nForgeKit,Tools');
          expect(md).toContain('| Name | Role |');
          break;
        }
        case 'markdown-html': {
          expect(markdownToHtml('# ForgeKit')).toContain('<h1>ForgeKit</h1>');
          break;
        }
        case 'strip-html': {
          expect(stripHtml('<p>Hello <b>ForgeKit</b></p>')).toContain('Hello ForgeKit');
          break;
        }
        case 'extract': {
          const res = extractFromText(
            'dev@forgekit.app https://forgekit.dev 42',
            cfg.defaultExtract ?? 'emails'
          );
          expect(Array.isArray(res)).toBe(true);
          expect(res.length).toBeGreaterThan(0);
          break;
        }
        case 'reverse': {
          expect(reverseText('abc def', cfg.defaultBy ?? 'chars').length).toBeGreaterThan(0);
          break;
        }
        case 'palindrome': {
          expect(checkPalindrome('racecar')).toBe(true);
          break;
        }
        case 'lorem-ipsum': {
          expect(
            generateLoremIpsum(cfg.defaultCount ?? 2, cfg.defaultUnit ?? 'paragraphs').length
          ).toBeGreaterThan(10);
          break;
        }
        default:
          throw new Error(`Unhandled TextEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Developer / Codec tool config (42 tools) cleanly', async () => {
    const devTools = getToolsByCategory('developer');
    expect(devTools).toHaveLength(42);

    const sampleJwt =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
      'eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkZvcmdlS2l0In0.' +
      'signature';

    for (const tool of devTools) {
      const cfg = tool.config as {
        mode: string;
        defaultAction?: 'pretty' | 'minify' | 'validate';
        defaultDirection?: 'encode' | 'decode';
        defaultAlgo?: 'SHA-256' | 'SHA-512' | 'SHA-1';
        defaultPattern?: string;
        defaultFlags?: string;
      };
      expect(typeof cfg.mode).toBe('string');

      switch (cfg.mode) {
        case 'json-format': {
          const res = formatJson('{"b":2,"a":1}', {
            action: cfg.defaultAction ?? 'pretty',
            indent: 2
          });
          expect(res.valid).toBe(true);
          break;
        }
        case 'base64': {
          const enc = encodeBase64Utf8('ForgeKit 🚀');
          const dec = decodeBase64Utf8(enc);
          expect(dec.valid).toBe(true);
          expect(dec.output).toBe('ForgeKit 🚀');
          break;
        }
        case 'url-codec': {
          const enc = encodeUrlComponentSafe('hello world?a=1');
          const dec = decodeUrlComponentSafe(enc);
          expect(dec.valid).toBe(true);
          expect(dec.output).toBe('hello world?a=1');
          break;
        }
        case 'jwt-decode': {
          const jwt = decodeJwt(sampleJwt);
          expect(jwt.valid).toBe(true);
          break;
        }
        case 'regex-tester': {
          const rx = testRegex(
            cfg.defaultPattern ?? '\\w+',
            cfg.defaultFlags ?? 'g',
            'test@example.com 192.168.1.1 +1-555-123-4567 https://forgekit.dev'
          );
          expect(rx.valid).toBe(true);
          break;
        }
        case 'uuid-generator': {
          const ids = generateUuids(3, { uppercase: false, hyphens: true });
          expect(ids).toHaveLength(3);
          break;
        }
        case 'hash-generator': {
          const digest = await computeHash('forgekit', cfg.defaultAlgo ?? 'SHA-256');
          expect(digest.length).toBeGreaterThanOrEqual(40);
          break;
        }
        case 'unix-timestamp': {
          const parsed = parseUnixTimestamp('1700000000');
          expect(parsed.valid).toBe(true);
          break;
        }
        case 'chmod-calculator': {
          expect(chmodToSymbolic('755')).toContain('rwxr-xr-x');
          break;
        }
        case 'csv-json': {
          const j = csvToJson('a,b\n1,2');
          expect(j.valid).toBe(true);
          const c = jsonToCsv('[{"a":1,"b":2}]');
          expect(c.valid).toBe(true);
          break;
        }
        case 'html-escape': {
          expect(escapeHtmlEntities('<div>')).toBe('&lt;div&gt;');
          break;
        }
        case 'query-string': {
          expect(parseQueryStringToJson('?a=1&b=2')).toContain('"a": "1"');
          break;
        }
        case 'env-to-json': {
          expect(envToJson('PORT=3000\nHOST=localhost')).toContain('"PORT": "3000"');
          break;
        }
        case 'cron-explainer': {
          expect(explainCronExpression('0 9 * * 1').length).toBeGreaterThan(5);
          break;
        }
        case 'http-status': {
          expect(HTTP_STATUS_CODES.length).toBeGreaterThan(0);
          break;
        }
        case 'mime-types': {
          expect(COMMON_MIME_TYPES.length).toBeGreaterThan(0);
          break;
        }
        case 'semver-compare': {
          expect(compareSemver('1.2.3', '1.3.0')).toContain('<');
          break;
        }
        default:
          throw new Error(`Unhandled CodecEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Date & Everyday tool config (18 tools) cleanly', () => {
    const everydayTools = getToolsByCategory('date-everyday');
    expect(everydayTools).toHaveLength(18);

    for (const tool of everydayTools) {
      const cfg = tool.config as {
        mode: string;
        defaultLength?: number;
        defaultPreset?: 'strong' | 'pin' | 'memorable';
        defaultBirthDate?: string;
        defaultStartDate?: string;
        defaultEndDate?: string;
        defaultOperation?: 'add' | 'subtract';
        defaultAmount?: number;
        defaultUnit?: 'days' | 'weeks' | 'months' | 'years';
        defaultWorkMinutes?: number;
        defaultBreakMinutes?: number;
        defaultMinutes?: number;
      };

      switch (cfg.mode) {
        case 'password-generator': {
          if (cfg.defaultPreset === 'memorable') {
            expect(generateMemorablePassphrase(4).split('-').length).toBe(5);
          } else {
            const pw = generatePassword({
              length: cfg.defaultLength ?? 16,
              uppercase: cfg.defaultPreset !== 'pin',
              lowercase: cfg.defaultPreset !== 'pin',
              numbers: true,
              symbols: cfg.defaultPreset !== 'pin'
            });
            expect(pw.password).toHaveLength(cfg.defaultLength ?? 16);
          }
          break;
        }
        case 'age-calculator': {
          const age = calculateAge(cfg.defaultBirthDate ?? '1998-05-15', '2026-12-14');
          expect(age.valid).toBe(true);
          expect(Number.isFinite(age.totalDays)).toBe(true);
          break;
        }
        case 'date-diff': {
          const diff = calculateDateDiff(
            cfg.defaultStartDate ?? '2026-01-01',
            cfg.defaultEndDate ?? '2026-12-31',
            false
          );
          expect(diff.valid).toBe(true);
          expect(Number.isFinite(diff.businessDays)).toBe(true);
          break;
        }
        case 'date-math': {
          const math = addSubtractDate(
            '2026-06-15',
            cfg.defaultAmount ?? 10,
            cfg.defaultUnit ?? 'days',
            cfg.defaultOperation ?? 'add'
          );
          expect(math.valid).toBe(true);
          expect(math.isoDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          break;
        }
        case 'world-clock': {
          for (const city of DEFAULT_WORLD_CLOCK_CITIES.slice(0, 3)) {
            const clk = formatWorldClock(new Date('2026-06-15T12:00:00Z'), city.timeZone);
            expect(clk.time.length).toBeGreaterThan(0);
          }
          break;
        }
        case 'pomodoro-timer': {
          const st = createPomodoroState('work', {
            work: (cfg.defaultWorkMinutes ?? 25) * 60,
            'short-break': (cfg.defaultBreakMinutes ?? 5) * 60,
            'long-break': Math.max(10, (cfg.defaultBreakMinutes ?? 5) * 3) * 60
          });
          const next = tickPomodoroState({ ...st, running: true });
          expect(next.secondsLeft).toBeLessThan(st.secondsLeft);
          break;
        }
        case 'countdown':
        case 'stopwatch': {
          expect(formatTimerSeconds((cfg.defaultMinutes ?? 5) * 60)).toMatch(/^\d{2}:\d{2}$/);
          break;
        }
        case 'randomizer': {
          const n = randomIntInclusive(1, 10);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(10);
          expect(pickRandomItems(['A', 'B', 'C'], 1)).toHaveLength(1);
          expect(splitIntoTeams(['A', 'B', 'C', 'D'], 2)).toHaveLength(2);
          break;
        }
        default:
          throw new Error(`Unhandled DateUtilityEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Image & PDF tool config (30 tools) and Visual tool config (14 tools) cleanly', () => {
    const imagePdfTools = getToolsByCategory('image-pdf');
    expect(imagePdfTools).toHaveLength(30);

    for (const tool of imagePdfTools) {
      const cfg = tool.config as {
        mode: string;
        defaultFormat?: ImageOutputMime;
        defaultQuality?: number;
        defaultWidth?: number;
        defaultHeight?: number;
      };
      expect(typeof cfg.mode).toBe('string');

      if (cfg.mode === 'image-compress-convert') {
        const mime = cfg.defaultFormat ?? 'image/webp';
        expect(getExtensionForMime(mime).length).toBeGreaterThan(0);
        expect(getLabelForMime(mime).length).toBeGreaterThan(0);
        expect(calculateSavingsPercent(1000, 400)).toBe(60);
        expect(formatFileSize(1024 * 50)).toContain('KB');
      } else if (cfg.mode === 'image-resize') {
        const dims = calculateAspectDimensions(
          1600,
          900,
          cfg.defaultWidth ?? 800,
          cfg.defaultHeight ?? 450,
          'width',
          true
        );
        expect(dims.width).toBeGreaterThan(0);
        expect(dims.height).toBeGreaterThan(0);
      } else if (cfg.mode === 'pdf-split') {
        const parsed = parsePageRanges('1-2, 4', 5);
        expect(parsed.pages).toEqual([0, 1, 3]);
      } else {
        expect(['image-to-base64', 'qr-generator', 'pdf-merge']).toContain(cfg.mode);
      }
    }

    const visualTools = getToolsByCategory('visual');
    expect(visualTools).toHaveLength(14);

    for (const tool of visualTools) {
      const cfg = tool.config as {
        mode: string;
        defaultHex?: string;
        defaultFg?: string;
        defaultBg?: string;
        defaultGradType?: 'linear' | 'radial' | 'conic';
      };

      switch (cfg.mode) {
        case 'color-converter': {
          const hex = normalizeHex(cfg.defaultHex ?? '#38bdf8');
          expect(hex).toBeTruthy();
          const rgb = hexToRgb(hex!)!;
          expect(rgbToHsl(rgb)).toBeDefined();
          expect(rgbToOklch(rgb)).toBeDefined();
          break;
        }
        case 'wcag-contrast': {
          const res = getContrastRatio(cfg.defaultFg ?? '#ffffff', cfg.defaultBg ?? '#0f172a');
          expect(res).not.toBeNull();
          expect(Number.isFinite(res?.ratio)).toBe(true);
          break;
        }
        case 'gradient-generator': {
          expect(
            generateGradientCss({
              type: cfg.defaultGradType ?? 'linear',
              angle: 135,
              stops: [
                { color: '#B89B72', position: 0 },
                { color: '#202321', position: 100 }
              ]
            })
          ).toContain('gradient');
          break;
        }
        case 'glassmorphism-generator': {
          expect(
            generateGlassmorphismCss({
              blur: 16,
              opacity: 0.55,
              saturation: 160,
              borderOpacity: 0.25,
              borderRadius: 24,
              tintHex: '#ffffff'
            })
          ).toContain('backdrop-filter');
          break;
        }
        case 'box-shadow-generator': {
          expect(
            generateBoxShadowCss({
              x: 0,
              y: 12,
              blur: 32,
              spread: 0,
              color: '#000000',
              opacity: 0.2,
              inset: false
            })
          ).toContain('box-shadow');
          break;
        }
        case 'border-radius-generator': {
          expect(
            generateBorderRadiusCss({ topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 24 })
          ).toContain('border-radius');
          break;
        }
        case 'clamp-generator': {
          expect(
            generateClampCss({
              minFontPx: 16,
              maxFontPx: 48,
              minViewportPx: 320,
              maxViewportPx: 1280
            })
          ).toContain('clamp(');
          break;
        }
        case 'text-shadow-generator': {
          expect(
            generateTextShadowCss({ x: 0, y: 2, blur: 8, color: '#000000', opacity: 0.25 })
          ).toContain('text-shadow');
          break;
        }
        case 'css-filter-generator': {
          expect(
            generateCssFilterCss({
              blur: 0,
              brightness: 100,
              contrast: 100,
              saturate: 100,
              grayscale: 0,
              hueRotate: 0
            })
          ).toContain('filter:');
          break;
        }
        case 'aspect-ratio-calculator': {
          const ar = calculateAspectRatioInfo(1920, 1080);
          expect(ar.ratioText).toBe('16:9');
          break;
        }
        default:
          throw new Error(`Unhandled VisualEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('mounts and renders ALL 438 tool UI components cleanly with zero runtime errors, NaN, or undefined', () => {
    expect(ALL_TOOLS).toHaveLength(438);

    for (const tool of ALL_TOOLS) {
      const html = renderEngineDirect(tool);
      expect(html.length).toBeGreaterThan(100);
      expect(html).toContain('<section');
      expect(html).not.toMatch(/>\s*NaN\s*</);
      expect(html).not.toMatch(/>\s*undefined\s*</);
    }
  });

  it('mounts and renders AppLayout, HomePage, CategoryPages, ToolPage disclaimers, and NotFoundPage cleanly', () => {
    const homeHtml = renderWithProviders(
      <AppLayout theme="light" onToggleTheme={() => {}} favoriteCount={2}>
        <HomePage
          favoriteTools={TOOLS.slice(0, 2)}
          recentTools={TOOLS.slice(2, 4)}
          isFavorite={(id) => id === TOOLS[0].id}
          onToggleFavorite={() => {}}
          onClearRecents={() => {}}
        />
      </AppLayout>,
      '/'
    );
    expect(homeHtml).not.toContain('<aside');
    expect(homeHtml).toContain('Quick Search');
    expect(homeHtml).toContain('Forge your workflow.');
    expect(homeHtml).toContain('Build without limits.');
    expect(homeHtml).toContain(`${ALL_TOOLS.length} Live Tools`);
    expect(homeHtml).toContain('Pinned Favorites');
    expect(homeHtml).toContain('Recently Opened');
    expect(homeHtml).toContain('All 7 Categories');
    expect(homeHtml).toContain('152 unit, data &amp; currency tools');

    for (const slug of [
      'sip-calculator',
      'emi-calculator',
      'bmi-calculator',
      'pe-ratio-calculator',
      'ups-backup-time-calculator',
      'chmod-calculator'
    ]) {
      const html = renderWithProviders(
        <Routes>
          <Route
            path="/tool/:slug"
            element={
              <ToolPage
                isFavorite={() => false}
                onToggleFavorite={() => {}}
                onRecordRecent={() => {}}
              />
            }
          />
        </Routes>,
        `/tool/${slug}`
      );
      expect(html).toContain('role="note"');
    }

    const innerShellHtml = renderWithProviders(
      <AppLayout theme="light" onToggleTheme={() => {}} favoriteCount={1}>
        <Routes>
          <Route
            path="/category/:categoryId"
            element={<CategoryPage isFavorite={() => false} onToggleFavorite={() => {}} />}
          />
        </Routes>
      </AppLayout>,
      '/category/converters'
    );
    expect(innerShellHtml).toContain('<aside');

    for (const cat of CATEGORIES) {
      const catHtml = renderWithProviders(
        <Routes>
          <Route
            path="/category/:categoryId"
            element={<CategoryPage isFavorite={() => false} onToggleFavorite={() => {}} />}
          />
        </Routes>,
        `/category/${cat.id}`
      );
      expect(catHtml).toContain(cat.name.replace(/&/g, '&amp;'));
      expect(catHtml).not.toMatch(/>\s*undefined\s*</);
    }

    const toolHtml = renderWithProviders(
      <Routes>
        <Route
          path="/tool/:slug"
          element={
            <ToolPage
              isFavorite={() => false}
              onToggleFavorite={() => {}}
              onRecordRecent={() => {}}
            />
          }
        />
      </Routes>,
      `/tool/${TOOLS[0].slug}`
    );
    expect(toolHtml).toContain(TOOLS[0].name);

    const notFoundHtml = renderWithProviders(<NotFoundPage />, '/missing-route');
    expect(notFoundHtml).toContain('404');
  });
});
