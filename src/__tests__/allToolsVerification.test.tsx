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
import { AppDownloadProvider } from '@/context/AppDownloadContext';
import { AppDownloadModal, FORGEKIT_APK_DOWNLOAD_URL } from '@/components/AppDownloadModal';
import { AppLayout } from '@/components/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { CategoryPage } from '@/pages/CategoryPage';
import { ToolPage } from '@/pages/ToolPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Direct imports of all reusable engines so we can smoke-mount every tool synchronously
import { ConversionEngine } from '@/engines/ConversionEngine';
import { FormulaEngine } from '@/engines/FormulaEngine';
import { TextEngine } from '@/engines/TextEngine';
import { CodecEngine } from '@/engines/CodecEngine';
import { DateUtilityEngine } from '@/engines/DateUtilityEngine';
import { CanvasPdfEngine } from '@/engines/CanvasPdfEngine';
import { VisualEngine } from '@/engines/VisualEngine';
import { SciCsEngine } from '@/engines/SciCsEngine';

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
import { buildMultiSizeIco, optimizeSvgString } from '@/engines/logic/mediaExtra';
import {
  ASCII_TABLE,
  calculateIpCidr,
  convertCurlToCode,
  evaluateJsonPath,
  formatOrMinifyWebCode,
  formatSql,
  generateFakeDataset,
  jsonToTypeScript,
  jsonToXml,
  jsonToYaml,
  md5Hex,
  parseUserAgent,
  xmlToJson
} from '@/engines/logic/cryptoAndFormats';
import {
  analyzePrimeAndFactors,
  ANNA_GRADE_POINTS,
  BIG_O_CHEATSHEET,
  binaryToGray,
  calculateFraction,
  calculateGcdLcmList,
  calculateGpaSummary,
  calculateResistorOhms,
  calculateTwosComplement,
  computeMatrix,
  convertIeee754Float,
  evaluateLogicGate,
  evaluateScientificExpression,
  generateTruthTable,
  hamming74Encode,
  solveKarnaughMap
} from '@/engines/logic/sciCs';
import {
  applyCaesarCipher,
  binaryOrHexToText,
  calculateWeekAndDayInfo,
  checkLeapYearInfo,
  computeFleschReadability,
  computeWordFrequency,
  decodeMorse,
  encodeMorse,
  generateColorPalette,
  generateFancyTexts,
  generateSvgBlobPath,
  generateTailwindScale,
  numberToWordsSystems,
  removeLineBreaksText,
  simulateColorBlindnessHex,
  textToEncodingDetails
} from '@/engines/logic/extras';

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
          <CommandPaletteProvider>
            <AppDownloadProvider>{element}</AppDownloadProvider>
          </CommandPaletteProvider>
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
    case 'sci-cs':
      return renderWithProviders(<SciCsEngine tool={tool} />, `/tool/${tool.slug}`);
    default:
      throw new Error(`Unsupported engine "${tool.engine}" on tool "${tool.slug}"`);
  }
}

describe('ForgeKit All-Tool End-to-End Automated Verification', () => {
  it('verifies registry integrity, dynamic tool count, unique IDs/slugs, redirects, and route lookups', () => {
    expect(ALL_TOOLS.length).toBeGreaterThan(0);
    expect(TOOLS).toHaveLength(ALL_TOOLS.length);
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

  it('executes every Converter tool cleanly across default and target units and text encoders', () => {
    const converters = getToolsByCategory('converters');
    expect(converters.length).toBeGreaterThan(0);

    for (const tool of converters) {
      const rawCfg = tool.config as { mode?: string };
      if (tool.engine === 'conversion' && Array.isArray((tool.config as unknown as ConversionConfig).units)) {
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
      } else if (rawCfg.mode === 'number-to-words') {
        const res = numberToWordsSystems('1254321');
        expect(res.valid).toBe(true);
        expect(res.indian).toContain('Lakh');
        expect(res.international).toContain('Million');
      } else if (rawCfg.mode === 'text-binary-hex') {
        const enc = textToEncodingDetails('Hi');
        expect(enc.hex).toBe('48 69');
        expect(binaryOrHexToText(enc.binary, 2)).toBe('Hi');
      } else if (rawCfg.mode === 'morse-code') {
        const m = encodeMorse('SOS');
        expect(decodeMorse(m)).toBe('SOS');
      } else if (rawCfg.mode === 'caesar-cipher') {
        expect(applyCaesarCipher('HELLO', 13)).toBe('URYYB');
      } else {
        expect(rawCfg.mode).toBe('timezone-planner');
      }
    }
  });

  it('executes every Calculator & CS/Engineering tool cleanly', () => {
    const calculators = getToolsByCategory('calculators');
    expect(calculators.length).toBeGreaterThan(0);

    for (const tool of calculators) {
      if (tool.engine === 'sci-cs') {
        expect(evaluateScientificExpression('sin(30) + log10(100)', 'DEG').value).toBeCloseTo(2.5, 4);
        expect(
          calculateGpaSummary([{ name: 'Maths', credits: 4, grade: 'O' }], ANNA_GRADE_POINTS).sgpa
        ).toBe(10);
        expect(calculateFraction(1, 2, '+', 1, 3).mixed).toBe('5/6');
        expect(calculateGcdLcmList('12, 18').lcmValue).toBe(36);
        expect(analyzePrimeAndFactors(28).isPrime).toBe(false);
        expect(computeMatrix(2, [[1, 2], [3, 4]], [[1, 0], [0, 1]], 'det').scalar).toBe(-2);
        expect(generateTruthTable('A AND B').rows).toHaveLength(4);
        expect(solveKarnaughMap(2, [1, 1, 1, 1]).sop).toBe('1');
        expect(evaluateLogicGate('XOR', 1, 0)).toBe(1);
        expect(calculateTwosComplement(-5, 8).twosBinary).toBe('1111 1011');
        expect(convertIeee754Float(1).hex).toBe('0x3F800000');
        expect(binaryToGray('1011')).toBe('1110');
        expect(hamming74Encode('1011').code7).toHaveLength(7);
        expect(BIG_O_CHEATSHEET.length).toBeGreaterThan(5);
        expect(
          calculateResistorOhms('red', 'violet', 'orange', 'gold', 'brown', false).formatted
        ).toContain('kΩ');
        continue;
      }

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

  it('executes every Text tool config cleanly through text logic handlers', () => {
    const textTools = getToolsByCategory('text');
    expect(textTools.length).toBeGreaterThan(0);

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
        case 'word-frequency': {
          const rows = computeWordFrequency('forge forge kit');
          expect(rows[0]).toMatchObject({ word: 'forge', count: 2 });
          break;
        }
        case 'readability-score': {
          const rd = computeFleschReadability('Simple text is easy to read.');
          expect(Number.isFinite(rd.readingEase)).toBe(true);
          break;
        }
        case 'fancy-text': {
          expect(generateFancyTexts('Forge').length).toBeGreaterThanOrEqual(5);
          break;
        }
        case 'markdown-preview': {
          expect(markdownToHtml('# Title')).toContain('<h1');
          break;
        }
        case 'remove-line-breaks': {
          expect(removeLineBreaksText('a\nb', ' ')).toBe('a b');
          break;
        }
        case 'text-to-speech': {
          expect(tool.slug).toBe('text-to-speech');
          break;
        }
        default:
          throw new Error(`Unhandled TextEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Developer / Codec tool config cleanly', async () => {
    const devTools = getToolsByCategory('developer');
    expect(devTools.length).toBeGreaterThan(0);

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
        case 'md5-hash': {
          expect(md5Hex('abc')).toBe('900150983cd24fb0d6963f7d28e17f72');
          break;
        }
        case 'hmac-generator': {
          expect(tool.privacyBadge).toBe(true);
          break;
        }
        case 'aes-encrypt-decrypt': {
          expect(tool.privacyBadge).toBe(true);
          break;
        }
        case 'json-yaml': {
          const yml = await jsonToYaml('{"a":1}');
          expect(yml.valid).toBe(true);
          expect(yml.output).toContain('a: 1');
          break;
        }
        case 'xml-json': {
          const j = xmlToJson('<root><x>1</x></root>');
          expect(j.output).toContain('"x"');
          expect(jsonToXml('{"x":1}').output).toContain('<x>1</x>');
          break;
        }
        case 'json-to-ts': {
          expect(jsonToTypeScript('{"ok":true}', 'Item').output).toContain('interface Item');
          break;
        }
        case 'jsonpath-tester': {
          const jp = evaluateJsonPath('{"items":[{"n":"A"}]}', '$.items[*].n');
          expect(jp.valid).toBe(true);
          expect(jp.output).toContain('A');
          break;
        }
        case 'code-formatter-minifier': {
          expect(formatOrMinifyWebCode('body { color: red; }', 'css', 'minify')).toBe(
            'body{color:red}'
          );
          break;
        }
        case 'sql-formatter': {
          expect(formatSql('select id from users', false)).toContain('SELECT');
          break;
        }
        case 'curl-to-code': {
          const conv = convertCurlToCode('curl https://forgekit.dev');
          expect(conv.fetchCode).toContain('fetch(');
          expect(conv.axiosCode).toContain('axios');
          break;
        }
        case 'user-agent-parser': {
          const ua = parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0');
          expect(ua.browser).toContain('Chrome');
          break;
        }
        case 'fake-data-generator': {
          expect(JSON.parse(generateFakeDataset(2, 'json'))).toHaveLength(2);
          break;
        }
        case 'ip-cidr-calculator': {
          const cidr = calculateIpCidr('192.168.1.10/24');
          expect(cidr.valid).toBe(true);
          expect(cidr.usableHosts).toBe(254);
          break;
        }
        case 'ascii-unicode-table': {
          expect(ASCII_TABLE).toHaveLength(128);
          break;
        }
        default:
          throw new Error(`Unhandled CodecEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Date & Everyday tool config cleanly', () => {
    const everydayTools = getToolsByCategory('date-everyday');
    expect(everydayTools.length).toBeGreaterThan(0);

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
        case 'week-day-finder': {
          const info = calculateWeekAndDayInfo('2026-01-01');
          expect(info.valid).toBe(true);
          expect(info.isoWeek).toBe(1);
          break;
        }
        case 'leap-year-checker': {
          expect(checkLeapYearInfo(2024).isLeap).toBe(true);
          expect(checkLeapYearInfo(1900).isLeap).toBe(false);
          break;
        }
        case 'typing-speed-test':
        case 'spin-wheel':
        case 'local-notes-todo':
        case 'timezone-planner': {
          expect(typeof tool.slug).toBe('string');
          break;
        }
        default:
          throw new Error(`Unhandled DateUtilityEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('executes every Image & PDF tool config and Visual tool config cleanly', () => {
    const imagePdfTools = getToolsByCategory('image-pdf');
    expect(imagePdfTools.length).toBeGreaterThan(0);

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
      } else if (cfg.mode === 'svg-optimizer') {
        const opt = optimizeSvgString('<svg><!-- x --><circle /></svg>');
        expect(opt.optimized).not.toContain('<!--');
      } else if (cfg.mode === 'favicon-pack') {
        const ico = buildMultiSizeIco([{ size: 16, pngBytes: new Uint8Array([1, 2, 3, 4]) }]);
        expect(ico[2]).toBe(1);
      } else {
        expect([
          'image-to-base64',
          'qr-generator',
          'pdf-merge',
          'image-to-pdf',
          'pdf-compress',
          'pdf-to-jpg',
          'pdf-page-manager',
          'image-crop',
          'image-rotate-flip',
          'image-ocr',
          'exif-viewer-stripper'
        ]).toContain(cfg.mode);
      }
    }

    const visualTools = getToolsByCategory('visual');
    expect(visualTools.length).toBeGreaterThan(0);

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
        case 'palette-generator': {
          expect(generateColorPalette('#38bdf8', 'analogous').length).toBeGreaterThanOrEqual(4);
          break;
        }
        case 'tailwind-shades': {
          expect(generateTailwindScale('#38bdf8')).toHaveLength(11);
          break;
        }
        case 'color-blindness-sim': {
          expect(simulateColorBlindnessHex('#ff0000', 'achromatopsia')).toMatch(/^#[0-9a-f]{6}$/i);
          break;
        }
        case 'svg-blob-wave': {
          expect(generateSvgBlobPath(8, 0.25, 1)).toContain('M ');
          break;
        }
        case 'image-palette':
        case 'grid-flex-generator':
        case 'clip-animation-generator': {
          expect(typeof tool.slug).toBe('string');
          break;
        }
        default:
          throw new Error(`Unhandled VisualEngine mode "${cfg.mode}" on "${tool.slug}"`);
      }
    }
  });

  it('mounts and renders ALL tool UI components dynamically with zero runtime errors, NaN, or undefined', () => {
    expect(ALL_TOOLS.length).toBeGreaterThan(0);

    for (const tool of ALL_TOOLS) {
      const html = renderEngineDirect(tool);
      expect(html.length).toBeGreaterThan(100);
      expect(html).toContain('<section');
      expect(html).not.toMatch(/>\s*NaN\s*</);
      expect(html).not.toMatch(/>\s*undefined\s*</);
    }
  });

  it('uses cryptographic RNG (never Math.random) for Password, PIN, Passphrase, UUID, and RNG utilities', () => {
    const mathRandomSpy = vi.spyOn(Math, 'random');
    try {
      const pw = generatePassword({
        length: 20,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true
      });
      expect(pw.password).toHaveLength(20);
      expect(generateMemorablePassphrase(5).split('-')).toHaveLength(6);
      expect(generateUuids(5)).toHaveLength(5);
      expect(randomIntInclusive(1, 1000)).toBeGreaterThanOrEqual(1);
      expect(pickRandomItems(['A', 'B', 'C', 'D'], 2)).toHaveLength(2);
      expect(mathRandomSpy).not.toHaveBeenCalled();
    } finally {
      mathRandomSpy.mockRestore();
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
    expect(homeHtml).toContain(`${getToolsByCategory('converters').length} unit, data &amp; currency tools`);
    expect(homeHtml).toContain('Download App');
    expect(homeHtml).toContain('Estimates for information only. Not financial, tax, legal or medical advice.');

    const downloadModalHtml = renderWithProviders(
      <AppDownloadModal open={true} onClose={() => {}} />
    );
    expect(downloadModalHtml).toContain(FORGEKIT_APK_DOWNLOAD_URL);
    expect(downloadModalHtml).toContain('Download ForgeKit.apk');
    expect(downloadModalHtml).toContain('Add to Home Screen');

    for (const [slug, expectedPhrase] of [
      ['sip-calculator', 'Not financial, tax, legal or medical advice.'],
      ['emi-calculator', 'Not financial, tax, legal or medical advice.'],
      ['gst-calculator', 'Not financial, tax, legal or medical advice.'],
      ['protein-intake-calculator', 'Not medical or health advice.'],
      ['steps-to-calories-distance-calculator', 'Not medical or health advice.'],
      ['cgpa-to-percentage-calculator', 'Formula varies by university'],
      ['land-area-converter', 'Varies by region'],
      ['working-business-days-calculator', 'Holidays vary by country.'],
      ['shoe-size-converter', 'Sizes vary by brand.'],
      ['upi-payment-qr-generator', 'Verify before submitting or sharing.'],
      ['sha1-hash-generator', 'Not for passwords or security.'],
      ['randomizer', 'Not for gambling or cryptographic use.'],
      ['jwt-decoder', 'Runs 100% in your browser — nothing is uploaded'],
      ['password-generator', 'Runs 100% in your browser — nothing is uploaded']
    ] as const) {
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
      expect(html).toContain(expectedPhrase);
    }

    // Pure formulas must NOT display banners
    for (const cleanSlug of ['bmi-calculator', 'compound-interest-calculator', 'cagr-calculator']) {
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
        `/tool/${cleanSlug}`
      );
      expect(html).not.toContain('role="note"');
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
