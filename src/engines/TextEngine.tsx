import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, RotateCcw, Share2, Sparkles } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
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
  type CaseStyle,
  type TextToolMode
} from './logic/text';

interface TextEngineConfig {
  mode: TextToolMode;
  defaultInput?: string;
  defaultSecondaryInput?: string;
  defaultCase?: CaseStyle;
  defaultSeparator?: string;
  defaultDedupe?: boolean;
  defaultSort?: 'none' | 'asc' | 'desc';
  defaultTrim?: boolean;
  defaultRemoveEmpty?: boolean;
  defaultExtractKind?: 'emails' | 'urls' | 'numbers';
  defaultReverseBy?: 'chars' | 'words' | 'lines';
  defaultLoremUnit?: 'paragraphs' | 'sentences' | 'words';
  defaultLoremCount?: number;
  defaultRepeatCount?: number;
  defaultFind?: string;
  defaultReplace?: string;
  defaultUseRegex?: boolean;
  defaultCaseInsensitive?: boolean;
  placeholder?: string;
}

interface TextEngineProps {
  tool: ToolDefinition;
}

const CASE_OPTIONS: Array<{ id: CaseStyle; label: string }> = [
  { id: 'camel', label: 'camelCase' },
  { id: 'pascal', label: 'PascalCase' },
  { id: 'snake', label: 'snake_case' },
  { id: 'kebab', label: 'kebab-case' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' }
];

export function TextEngine({ tool }: TextEngineProps) {
  const config = tool.config as unknown as TextEngineConfig;
  const mode = config.mode ?? 'word-counter';
  const defaultInput = config.defaultInput ?? '';
  const defaultSecondary = config.defaultSecondaryInput ?? '';

  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [input, setInput] = useState<string>(() => searchParams.get('text') ?? defaultInput);
  const [secondaryInput, setSecondaryInput] = useState<string>(
    () => searchParams.get('textB') ?? defaultSecondary
  );

  // Mode-specific state
  const [caseStyle, setCaseStyle] = useState<CaseStyle>(config.defaultCase ?? 'camel');
  const [slugSep, setSlugSep] = useState<string>(config.defaultSeparator ?? '-');
  const [slugLower, setSlugLower] = useState<boolean>(true);
  const [dedupeEnabled, setDedupeEnabled] = useState<boolean>(config.defaultDedupe ?? true);
  const [sortOrder, setSortOrder] = useState<'none' | 'asc' | 'desc'>(
    config.defaultSort ?? 'asc'
  );
  const [trimLines, setTrimLines] = useState<boolean>(config.defaultTrim ?? true);
  const [removeEmpty, setRemoveEmpty] = useState<boolean>(config.defaultRemoveEmpty ?? true);
  const [findPattern, setFindPattern] = useState<string>(config.defaultFind ?? '');
  const [replaceWith, setReplaceWith] = useState<string>(config.defaultReplace ?? '');
  const [useRegex, setUseRegex] = useState<boolean>(config.defaultUseRegex ?? false);
  const [caseInsensitive, setCaseInsensitive] = useState<boolean>(
    config.defaultCaseInsensitive ?? false
  );
  const [loremCount, setLoremCount] = useState<number>(config.defaultLoremCount ?? 3);
  const [loremUnit, setLoremUnit] = useState<'paragraphs' | 'sentences' | 'words'>(
    config.defaultLoremUnit ?? 'paragraphs'
  );
  const [extractKind, setExtractKind] = useState<'emails' | 'urls' | 'numbers'>(
    config.defaultExtractKind ?? 'emails'
  );
  const [reverseBy, setReverseBy] = useState<'chars' | 'words' | 'lines'>(
    config.defaultReverseBy ?? 'chars'
  );
  const [repeatCount, setRepeatCount] = useState<number>(config.defaultRepeatCount ?? 3);
  const [repeatSep, setRepeatSep] = useState<string>('\n');
  const [lineStart, setLineStart] = useState<number>(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setInput(searchParams.get('text') ?? defaultInput);
    setSecondaryInput(searchParams.get('textB') ?? defaultSecondary);
    setCaseStyle(config.defaultCase ?? 'camel');
    setSlugSep(config.defaultSeparator ?? '-');
    setDedupeEnabled(config.defaultDedupe ?? true);
    setSortOrder(config.defaultSort ?? 'asc');
    setTrimLines(config.defaultTrim ?? true);
    setRemoveEmpty(config.defaultRemoveEmpty ?? true);
    setExtractKind(config.defaultExtractKind ?? 'emails');
    setReverseBy(config.defaultReverseBy ?? 'chars');
    setLoremUnit(config.defaultLoremUnit ?? 'paragraphs');
    setLoremCount(config.defaultLoremCount ?? 3);
    setRepeatCount(config.defaultRepeatCount ?? 3);
    setFindPattern(config.defaultFind ?? '');
    setReplaceWith(config.defaultReplace ?? '');
    setUseRegex(config.defaultUseRegex ?? false);
    setCaseInsensitive(config.defaultCaseInsensitive ?? false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  const stats = useMemo(() => computeTextStats(input), [input]);

  const diffResult = useMemo(() => {
    if (mode !== 'text-diff') return null;
    return computeLineDiff(input, secondaryInput);
  }, [mode, input, secondaryInput]);

  const dedupeResult = useMemo(() => {
    if (mode !== 'dedupe-sort') return null;
    return dedupeAndSortLines(input, {
      dedupe: dedupeEnabled,
      sort: sortOrder,
      trim: trimLines,
      removeEmpty
    });
  }, [mode, input, dedupeEnabled, sortOrder, trimLines, removeEmpty]);

  const findReplaceResult = useMemo(() => {
    if (mode !== 'find-replace') return null;
    return findAndReplaceText(input, findPattern, replaceWith, {
      useRegex,
      caseInsensitive
    });
  }, [mode, input, findPattern, replaceWith, useRegex, caseInsensitive]);

  const invisibleResult = useMemo(() => {
    if (mode !== 'invisible-clean') return null;
    return removeInvisibleChars(input);
  }, [mode, input]);

  const transformedOutput = useMemo(() => {
    switch (mode) {
      case 'case-converter':
        return convertCase(input, caseStyle);
      case 'slugify':
        return slugifyText(input, { separator: slugSep, lowercase: slugLower });
      case 'dedupe-sort':
        return dedupeResult?.output ?? '';
      case 'find-replace':
        return findReplaceResult?.output ?? input;
      case 'markdown-html':
        return markdownToHtml(input);
      case 'extract':
        return extractFromText(input, extractKind).join('\n');
      case 'reverse':
        return reverseText(input, reverseBy);
      case 'palindrome':
        return input.trim()
          ? checkPalindrome(input)
            ? 'Palindrome (reads the same forward and backward)'
            : 'Not a palindrome'
          : '';
      case 'lorem-ipsum':
        return generateLoremIpsum(loremCount, loremUnit);
      case 'strip-html':
        return stripHtml(input);
      case 'line-numbers':
        return addLineNumbers(input, lineStart);
      case 'whitespace-clean':
        return cleanExtraWhitespace(input);
      case 'text-repeat':
        return repeatText(input, repeatCount, repeatSep);
      case 'invisible-clean':
        return invisibleResult?.output ?? input;
      case 'csv-to-markdown':
        return csvToMarkdownTable(input);
      default:
        return input;
    }
  }, [
    mode,
    input,
    caseStyle,
    slugSep,
    slugLower,
    dedupeResult,
    findReplaceResult,
    extractKind,
    reverseBy,
    loremCount,
    loremUnit,
    lineStart,
    repeatCount,
    repeatSep,
    invisibleResult
  ]);

  const handleCopyOutput = async () => {
    const textToCopy =
      mode === 'word-counter'
        ? `Words: ${stats.words}\nCharacters: ${stats.characters}\nCharacters (no spaces): ${stats.charactersNoSpaces}\nSentences: ${stats.sentences}\nParagraphs: ${stats.paragraphs}\nReading time: ${stats.readingTimeLabel}`
        : mode === 'text-diff' && diffResult
          ? diffResult.lines
              .map((l) =>
                l.type === 'added'
                  ? `+ ${l.text}`
                  : l.type === 'removed'
                    ? `- ${l.text}`
                    : `  ${l.text}`
              )
              .join('\n')
          : transformedOutput;

    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      showToast('Copied to clipboard', 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const handleReset = () => {
    setInput(defaultInput);
    setSecondaryInput(defaultSecondary);
    setSearchParams({}, { replace: true });
    showToast('Reset text workspace', 'info');
  };

  const handleShareUrl = async () => {
    const params = new URLSearchParams();
    if (input) params.set('text', input.slice(0, 1500));
    if (mode === 'text-diff' && secondaryInput) {
      params.set('textB', secondaryInput.slice(0, 1500));
    }
    setSearchParams(params, { replace: true });
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable URL copied to clipboard', 'success');
    } catch {
      showToast('URL updated in address bar', 'info');
    }
  };

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="glass-pill px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>TEXT ENGINE · {mode.toUpperCase()}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyOutput}
              className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              )}
              <span>{copied ? 'Copied' : mode === 'word-counter' ? 'Copy Stats' : 'Copy Output'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear / Reset</span>
            </button>

            <button
              type="button"
              onClick={handleShareUrl}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share URL</span>
            </button>
          </div>
        </div>

        {/* Live Text Statistics Bar */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Words', value: stats.words },
            { label: 'Characters', value: stats.characters },
            { label: 'No Spaces', value: stats.charactersNoSpaces },
            { label: 'Sentences', value: stats.sentences },
            { label: 'Paragraphs', value: stats.paragraphs },
            { label: 'Reading Time', value: stats.readingTimeLabel }
          ].map((stat) => (
            <span
              key={stat.label}
              className="glass-pill px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              <span className="opacity-75">{stat.label}:</span>{' '}
              <span className="font-bold text-slate-900 dark:text-white">{stat.value}</span>
            </span>
          ))}
        </div>

        {/* Mode-Specific Controls */}
        {mode === 'case-converter' && (
          <div className="flex flex-wrap gap-2">
            {CASE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCaseStyle(opt.id)}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                  caseStyle === opt.id
                    ? 'fk-gradient-border-active text-slate-900 dark:text-white'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {mode === 'slugify' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {[
                { label: 'Hyphen (-)', value: '-' },
                { label: 'Underscore (_)', value: '_' }
              ].map((sep) => (
                <button
                  key={sep.value}
                  type="button"
                  onClick={() => setSlugSep(sep.value)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    slugSep === sep.value
                      ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sep.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlugLower((p) => !p)}
              aria-pressed={slugLower}
              className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                slugLower
                  ? 'fk-gradient-border-active text-slate-900 dark:text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Lowercase: {slugLower ? 'On' : 'Off'}
            </button>
          </div>
        )}

        {mode === 'dedupe-sort' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDedupeEnabled((p) => !p)}
              className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                dedupeEnabled
                  ? 'fk-gradient-border-active text-slate-900 dark:text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Deduplicate: {dedupeEnabled ? 'On' : 'Off'}
            </button>

            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(
                [
                  { id: 'none', label: 'Original Order' },
                  { id: 'asc', label: 'Sort A–Z' },
                  { id: 'desc', label: 'Sort Z–A' }
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortOrder(s.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    sortOrder === s.id
                      ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTrimLines((p) => !p)}
              className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                trimLines
                  ? 'fk-gradient-border-active text-slate-900 dark:text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Trim Lines: {trimLines ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => setRemoveEmpty((p) => !p)}
              className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                removeEmpty
                  ? 'fk-gradient-border-active text-slate-900 dark:text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Skip Empty: {removeEmpty ? 'On' : 'Off'}
            </button>

            {dedupeResult && (
              <span className="glass-pill px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                {dedupeResult.resultLines} kept · {dedupeResult.removedCount} removed
              </span>
            )}
          </div>
        )}

        {mode === 'find-replace' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={findPattern}
              onChange={(e) => setFindPattern(e.target.value)}
              placeholder="Find text or regex..."
              className="glass-input px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              placeholder="Replace with..."
              className="glass-input px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setUseRegex((p) => !p)}
              className={`glass-pill px-3 py-2 text-xs font-semibold ${
                useRegex ? 'fk-gradient-border-active' : ''
              }`}
            >
              Regex: {useRegex ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setCaseInsensitive((p) => !p)}
              className={`glass-pill px-3 py-2 text-xs font-semibold ${
                caseInsensitive ? 'fk-gradient-border-active' : ''
              }`}
            >
              Case Insensitive: {caseInsensitive ? 'On' : 'Off'}
            </button>
          </div>
        )}

        {mode === 'extract' && (
          <div className="flex flex-wrap gap-2">
            {(['emails', 'urls', 'numbers'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setExtractKind(kind)}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  extractKind === kind ? 'fk-gradient-border-active' : ''
                }`}
              >
                Extract {kind}
              </button>
            ))}
          </div>
        )}

        {mode === 'reverse' && (
          <div className="flex gap-2">
            {(['chars', 'words', 'lines'] as const).map((by) => (
              <button
                key={by}
                type="button"
                onClick={() => setReverseBy(by)}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  reverseBy === by ? 'fk-gradient-border-active' : ''
                }`}
              >
                Reverse {by}
              </button>
            ))}
          </div>
        )}

        {mode === 'lorem-ipsum' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(['paragraphs', 'sentences', 'words'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setLoremUnit(unit)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                    loremUnit === unit ? 'fk-gradient-border-active border' : ''
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              max={200}
              value={loremCount}
              onChange={(e) => setLoremCount(Number(e.target.value) || 1)}
              className="glass-input w-24 px-3 py-1.5 text-sm font-bold"
            />
          </div>
        )}

        {mode === 'line-numbers' && (
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Start At
            </label>
            <input
              type="number"
              value={lineStart}
              onChange={(e) => setLineStart(Number(e.target.value) || 1)}
              className="glass-input w-24 px-3 py-1.5 text-sm font-bold"
            />
          </div>
        )}

        {mode === 'text-repeat' && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="glass-pill px-3 py-1.5 inline-flex items-center gap-2 text-xs font-semibold">
              <span>Repeat</span>
              <input
                type="number"
                min={1}
                max={200}
                value={repeatCount}
                onChange={(e) => setRepeatCount(Number(e.target.value) || 1)}
                className="w-14 bg-transparent font-bold text-center focus:outline-none"
              />
            </label>
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {[
                { label: 'New Line', sep: '\n' },
                { label: 'Space', sep: ' ' },
                { label: 'Comma', sep: ', ' }
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setRepeatSep(opt.sep)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    repeatSep === opt.sep ? 'fk-gradient-border-active border' : ''
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'invisible-clean' && invisibleResult && (
          <span className="glass-pill px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-block">
            {invisibleResult.removedCount} invisible character(s) removed
          </span>
        )}

        {/* Main Workspace Body */}
        {mode === 'word-counter' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-2">
              <label
                htmlFor="fk-text-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                Your Text
              </label>
              <textarea
                id="fk-text-input"
                rows={11}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  config.placeholder ??
                  'Paste or type text to count words, characters, sentences, and reading time...'
                }
                className="glass-input w-full p-4 text-sm sm:text-base leading-relaxed resize-y"
              />
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 content-start">
              {[
                { label: 'Words', value: stats.words, accent: 'text-cyan-600 dark:text-cyan-300' },
                {
                  label: 'Characters',
                  value: stats.characters,
                  accent: 'text-purple-600 dark:text-purple-300'
                },
                {
                  label: 'No Spaces',
                  value: stats.charactersNoSpaces,
                  accent: 'text-pink-600 dark:text-pink-300'
                },
                {
                  label: 'Sentences',
                  value: stats.sentences,
                  accent: 'text-emerald-600 dark:text-emerald-300'
                },
                {
                  label: 'Paragraphs',
                  value: stats.paragraphs,
                  accent: 'text-amber-600 dark:text-amber-300'
                },
                {
                  label: 'Reading Time',
                  value: stats.readingTimeLabel,
                  accent: 'text-cyan-600 dark:text-cyan-300'
                }
              ].map((card) => (
                <div key={card.label} className="glass p-4 space-y-1">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {card.label}
                  </div>
                  <div className={`font-display text-2xl font-bold ${card.accent}`}>
                    {card.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : mode === 'text-diff' && diffResult ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="fk-diff-original"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Original Text
                </label>
                <textarea
                  id="fk-diff-original"
                  rows={8}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Paste original text..."
                  className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="fk-diff-modified"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Modified Text
                </label>
                <textarea
                  id="fk-diff-modified"
                  rows={8}
                  value={secondaryInput}
                  onChange={(e) => setSecondaryInput(e.target.value)}
                  placeholder="Paste modified text..."
                  className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
                />
              </div>
            </div>

            <div className="glass p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Line-by-Line Diff
                </span>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="glass-pill px-2.5 py-0.5 text-emerald-600 dark:text-emerald-300">
                    +{diffResult.added} added
                  </span>
                  <span className="glass-pill px-2.5 py-0.5 text-rose-600 dark:text-rose-300">
                    -{diffResult.removed} removed
                  </span>
                  <span className="glass-pill px-2.5 py-0.5 text-slate-700 dark:text-slate-300">
                    {diffResult.unchanged} unchanged
                  </span>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden border border-white/15 divide-y divide-white/10 font-mono text-xs sm:text-sm max-h-96 overflow-y-auto">
                {diffResult.lines.length === 0 ? (
                  <div className="p-4 text-center text-slate-600 dark:text-slate-400">
                    Enter text in both panes to see the line diff.
                  </div>
                ) : (
                  diffResult.lines.map((line, idx) => (
                    <div
                      key={idx}
                      className={`px-3.5 py-1.5 flex items-start gap-3 ${
                        line.type === 'added'
                          ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                          : line.type === 'removed'
                            ? 'bg-rose-500/15 text-rose-900 dark:text-rose-200'
                            : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="w-8 shrink-0 text-right opacity-60 select-none">
                        {line.oldLine ?? ''}
                      </span>
                      <span className="w-8 shrink-0 text-right opacity-60 select-none">
                        {line.newLine ?? ''}
                      </span>
                      <span className="w-4 shrink-0 font-bold select-none">
                        {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{line.text || ' '}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {mode !== 'lorem-ipsum' && (
              <div className="space-y-2">
                <label
                  htmlFor="fk-text-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Input Text
                </label>
                <textarea
                  id="fk-text-input"
                  rows={10}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={config.placeholder ?? 'Paste or type text here...'}
                  className="glass-input w-full p-4 text-sm leading-relaxed resize-y"
                />
              </div>
            )}

            <div className={`space-y-2 ${mode === 'lorem-ipsum' ? 'lg:col-span-2' : ''}`}>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="fk-text-output"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Transformed Output
                </label>
                {findReplaceResult?.error && (
                  <span className="text-xs font-medium text-rose-500">
                    {findReplaceResult.error}
                  </span>
                )}
              </div>
              <textarea
                id="fk-text-output"
                rows={10}
                readOnly
                value={transformedOutput}
                placeholder="Live output appears here..."
                className="glass-input w-full p-4 text-sm leading-relaxed resize-y"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default TextEngine;
