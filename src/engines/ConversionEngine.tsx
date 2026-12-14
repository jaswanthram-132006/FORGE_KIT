import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RotateCcw,
  Share2,
  Table2
} from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
import {
  convertAllUnits,
  convertNumeric,
  convertSpecial,
  formatNumericValue,
  type ConversionConfig
} from './math/conversion';
import {
  applyCaesarCipher,
  binaryOrHexToText,
  decodeMorse,
  encodeMorse,
  numberToWordsSystems,
  textToEncodingDetails
} from './logic/extras';

interface ConversionEngineProps {
  tool: ToolDefinition;
}

const PRECISION_OPTIONS = [0, 2, 4, 6, 8, 10] as const;

export function ConversionEngine({ tool }: ConversionEngineProps) {
  const rawConfig = (tool.config ?? {}) as Record<string, unknown>;
  const extraMode = typeof rawConfig.mode === 'string' ? rawConfig.mode : '';
  const isExtraTextConverter =
    extraMode === 'number-to-words' ||
    extraMode === 'text-binary-hex' ||
    extraMode === 'morse-code' ||
    extraMode === 'caesar-cipher';

  const config = tool.config as unknown as ConversionConfig;
  const units = config.units ?? [];
  const mode = config.mode ?? 'linear';
  const defaultFrom = config.defaultFrom ?? units[0]?.id ?? '';
  const defaultTo = config.defaultTo ?? units[1]?.id ?? units[0]?.id ?? '';
  const defaultValue = String(config.defaultValue ?? 1);
  const defaultPrecision = config.defaultPrecision ?? 6;

  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [inputValue, setInputValue] = useState<string>(() => {
    const paramVal = searchParams.get('v');
    return paramVal !== null ? paramVal : defaultValue;
  });

  const [fromId, setFromId] = useState<string>(() => {
    const paramFrom = searchParams.get('from');
    return paramFrom && units.some((u) => u.id === paramFrom) ? paramFrom : defaultFrom;
  });

  const [toId, setToId] = useState<string>(() => {
    const paramTo = searchParams.get('to');
    return paramTo && units.some((u) => u.id === paramTo) ? paramTo : defaultTo;
  });

  const [precision, setPrecision] = useState<number>(() => {
    const paramP = Number(searchParams.get('p'));
    return Number.isInteger(paramP) && paramP >= 0 && paramP <= 12
      ? paramP
      : defaultPrecision;
  });

  const [swapping, setSwapping] = useState(false);
  const [tableOpen, setTableOpen] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [textDir, setTextDir] = useState<'encode' | 'decode'>('encode');
  const [binaryRadix, setBinaryRadix] = useState<2 | 16>(2);
  const [caesarShift, setCaesarShift] = useState<number>(
    typeof rawConfig.defaultShift === 'number' ? rawConfig.defaultShift : 13
  );
  const [showAllShifts, setShowAllShifts] = useState(false);

  // Reset state if user navigates to a different converter tool
  useEffect(() => {
    const paramVal = searchParams.get('v');
    const paramFrom = searchParams.get('from');
    const paramTo = searchParams.get('to');
    const paramP = searchParams.get('p');

    setInputValue(
      paramVal !== null
        ? paramVal
        : isExtraTextConverter
        ? String(
            rawConfig.defaultValue ??
              (extraMode === 'number-to-words'
                ? '1254321'
                : extraMode === 'morse-code'
                ? 'HELLO FORGEKIT'
                : 'ForgeKit')
          )
        : defaultValue
    );
    setFromId(paramFrom && units.some((u) => u.id === paramFrom) ? paramFrom : defaultFrom);
    setToId(paramTo && units.some((u) => u.id === paramTo) ? paramTo : defaultTo);
    setPrecision(
      paramP !== null && Number.isInteger(Number(paramP)) ? Number(paramP) : defaultPrecision
    );
    setTextDir('encode');
    setCaesarShift(typeof rawConfig.defaultShift === 'number' ? rawConfig.defaultShift : 13);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  const fromUnit = units.find((u) => u.id === fromId) ?? units[0];
  const toUnit = units.find((u) => u.id === toId) ?? units[1] ?? units[0];

  const primaryResult = useMemo(() => {
    if (!fromUnit || !toUnit) return { valid: false, formatted: '—', rawString: '' };

    if (mode === 'number-base' || mode === 'roman') {
      const res = convertSpecial(inputValue, fromUnit, toUnit, mode);
      return {
        valid: res.numericValue !== null,
        formatted: res.formatted,
        rawString: res.numericValue !== null ? res.formatted : ''
      };
    }

    const trimmed = inputValue.trim();
    if (!trimmed) return { valid: false, formatted: '—', rawString: '' };
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric)) {
      return { valid: false, formatted: 'Enter a valid number', rawString: '' };
    }
    const converted = convertNumeric(numeric, fromUnit, toUnit, mode);
    if (!Number.isFinite(converted)) {
      return { valid: false, formatted: 'Undefined', rawString: '' };
    }
    const formatted = formatNumericValue(converted, precision);
    return {
      valid: true,
      formatted,
      rawString: formatted
    };
  }, [fromUnit, toUnit, inputValue, mode, precision]);

  const allUnitsRows = useMemo(
    () => convertAllUnits(inputValue, fromUnit?.id ?? '', units, mode, precision),
    [inputValue, fromUnit?.id, units, mode, precision]
  );

  const handleSwap = () => {
    setSwapping(true);
    setFromId(toId);
    setToId(fromId);
    window.setTimeout(() => setSwapping(false), 220);
  };

  const handleCopyValue = async (text: string, label?: string, rowId?: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (rowId) {
        setCopiedId(rowId);
        window.setTimeout(() => setCopiedId((prev) => (prev === rowId ? null : prev)), 1400);
      }
      showToast(label ? `Copied ${label}: ${text}` : `Copied ${text}`, 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const handleReset = () => {
    setInputValue(defaultValue);
    setFromId(defaultFrom);
    setToId(defaultTo);
    setPrecision(defaultPrecision);
    setSearchParams({}, { replace: true });
    showToast('Reset to default units', 'info');
  };

  const handleShareUrl = async () => {
    const nextParams = new URLSearchParams();
    nextParams.set('v', inputValue);
    if (!isExtraTextConverter) {
      nextParams.set('from', fromId);
      nextParams.set('to', toId);
      nextParams.set('p', String(precision));
    }
    setSearchParams(nextParams, { replace: true });

    const url = `${window.location.origin}${window.location.pathname}?${nextParams.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable conversion URL copied', 'success');
    } catch {
      showToast('URL updated in address bar', 'info');
    }
  };

  if (isExtraTextConverter) {
    const wordsResult =
      extraMode === 'number-to-words' ? numberToWordsSystems(inputValue) : null;
    const encodingResult =
      extraMode === 'text-binary-hex' ? textToEncodingDetails(inputValue) : null;
    const decodedFromBinHex =
      extraMode === 'text-binary-hex' && textDir === 'decode'
        ? binaryOrHexToText(inputValue, binaryRadix)
        : '';
    const morseOutput =
      extraMode === 'morse-code'
        ? textDir === 'encode'
          ? encodeMorse(inputValue)
          : decodeMorse(inputValue)
        : '';
    const caesarOutput =
      extraMode === 'caesar-cipher'
        ? applyCaesarCipher(inputValue, textDir === 'encode' ? caesarShift : -caesarShift)
        : '';

    return (
      <div className="space-y-5">
        <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="glass-pill fk-active-surface px-3 py-1 text-xs font-semibold uppercase">
              {extraMode.replace(/-/g, ' ')}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const def = String(
                    rawConfig.defaultValue ??
                      (extraMode === 'number-to-words'
                        ? '1254321'
                        : extraMode === 'morse-code'
                        ? 'HELLO FORGEKIT'
                        : 'ForgeKit')
                  );
                  setInputValue(def);
                  setTextDir('encode');
                  setCaesarShift(
                    typeof rawConfig.defaultShift === 'number' ? rawConfig.defaultShift : 13
                  );
                  setSearchParams({}, { replace: true });
                  showToast('Reset converter', 'info');
                }}
                className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium fk-text-primary min-h-[36px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleShareUrl}
                className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent min-h-[36px]"
              >
                <Share2 className="w-3.5 h-3.5 fk-icon-accent" />
                <span>Share URL</span>
              </button>
            </div>
          </div>

          {extraMode !== 'number-to-words' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="glass-pill p-1 inline-flex items-center gap-1">
                {(['encode', 'decode'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setTextDir(dir)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                      textDir === dir
                        ? 'fk-active-surface'
                        : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {extraMode === 'morse-code'
                      ? dir === 'encode'
                        ? 'Text → Morse'
                        : 'Morse → Text'
                      : extraMode === 'text-binary-hex'
                      ? dir === 'encode'
                        ? 'Text → Binary / Hex'
                        : 'Binary / Hex → Text'
                      : dir === 'encode'
                      ? 'Encrypt'
                      : 'Decrypt'}
                  </button>
                ))}
              </div>

              {extraMode === 'text-binary-hex' && textDir === 'decode' && (
                <div className="glass-pill p-1 inline-flex items-center gap-1">
                  {([
                    { r: 2 as const, label: 'Binary' },
                    { r: 16 as const, label: 'Hexadecimal' }
                  ]).map((opt) => (
                    <button
                      key={opt.r}
                      type="button"
                      onClick={() => setBinaryRadix(opt.r)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        binaryRadix === opt.r
                          ? 'fk-active-surface'
                          : 'border-transparent fk-text-secondary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {extraMode === 'caesar-cipher' && (
                <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold fk-text-primary">
                  <span>Shift: {caesarShift}</span>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={caesarShift}
                    onChange={(e) => setCaesarShift(Number(e.target.value))}
                    className="w-24 accent-current"
                  />
                </label>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="fk-extra-conv-input"
              className="block text-xs font-semibold uppercase tracking-wider fk-text-muted mb-2"
            >
              {extraMode === 'number-to-words' ? 'Enter Number' : 'Input'}
            </label>
            {extraMode === 'number-to-words' ? (
              <input
                id="fk-extra-conv-input"
                type="text"
                inputMode="decimal"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="e.g. 1254321.50"
                className="glass-input w-full px-4 py-3 text-xl sm:text-2xl font-display font-bold"
              />
            ) : (
              <textarea
                id="fk-extra-conv-input"
                rows={4}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type or paste content..."
                className="glass-input w-full px-4 py-3 text-sm sm:text-base font-mono resize-y"
              />
            )}
          </div>

          {extraMode === 'number-to-words' && wordsResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                { id: 'indian', label: 'Indian Numbering System (Lakh / Crore)', text: wordsResult.indian },
                { id: 'intl', label: 'International System (Million / Billion)', text: wordsResult.international }
              ]).map((card) => (
                <div key={card.id} className="glass p-4 sm:p-5 space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                      {card.label}
                    </span>
                    <button
                      type="button"
                      disabled={!wordsResult.valid}
                      onClick={() => handleCopyValue(card.text, card.id, card.id)}
                      className="fk-btn-primary px-3 py-1 inline-flex items-center gap-1.5 text-xs disabled:opacity-40"
                    >
                      {copiedId === card.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === card.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="font-display font-semibold text-base sm:text-lg fk-text-primary leading-relaxed break-words">
                    {wordsResult.valid ? card.text : 'Enter a valid number up to 15 digits'}
                  </p>
                </div>
              ))}
            </div>
          )}

          {extraMode === 'text-binary-hex' && (
            textDir === 'encode' && encodingResult ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {([
                  { id: 'bin', label: 'Binary (8-bit UTF-8)', value: encodingResult.binary },
                  { id: 'hex', label: 'Hexadecimal', value: encodingResult.hex },
                  { id: 'dec', label: 'Decimal Byte Codes', value: encodingResult.asciiDecimals },
                  {
                    id: 'oct',
                    label: 'Octal',
                    value: Array.from(new TextEncoder().encode(inputValue))
                      .map((b) => b.toString(8).padStart(3, '0'))
                      .join(' ')
                  }
                ]).map((item) => (
                  <div key={item.id} className="glass p-4 space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                        {item.label}
                      </span>
                      <button
                        type="button"
                        disabled={!item.value}
                        onClick={() => handleCopyValue(item.value, item.label, item.id)}
                        className="glass-pill px-2.5 py-1 text-xs font-semibold fk-text-primary inline-flex items-center gap-1"
                      >
                        {copiedId === item.id ? <Check className="w-3 h-3 fk-icon-accent" /> : <Copy className="w-3 h-3" />}
                        <span>Copy</span>
                      </button>
                    </div>
                    <pre className="glass-input p-3 text-xs sm:text-sm font-mono whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                      {item.value || '—'}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                    Decoded UTF-8 Text
                  </span>
                  <button
                    type="button"
                    disabled={!decodedFromBinHex}
                    onClick={() => handleCopyValue(decodedFromBinHex, 'Decoded text', 'bin-dec')}
                    className="fk-btn-primary px-3 py-1 text-xs inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
                <pre className="glass-input p-3 text-sm font-mono whitespace-pre-wrap break-words min-h-[72px]">
                  {decodedFromBinHex || 'Enter space-separated binary or hex bytes...'}
                </pre>
              </div>
            )
          )}

          {(extraMode === 'morse-code' || extraMode === 'caesar-cipher') && (
            <div className="space-y-4">
              <div className="glass p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                    {extraMode === 'morse-code'
                      ? textDir === 'encode'
                        ? 'Morse Code Output'
                        : 'Decoded Text'
                      : `Caesar Output (ROT${caesarShift})`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const out = extraMode === 'morse-code' ? morseOutput : caesarOutput;
                        setInputValue(out);
                        setTextDir((d) => (d === 'encode' ? 'decode' : 'encode'));
                      }}
                      className="glass-pill px-3 py-1 text-xs font-semibold fk-text-primary inline-flex items-center gap-1"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 fk-icon-accent" />
                      <span>Swap</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue(
                          extraMode === 'morse-code' ? morseOutput : caesarOutput,
                          'output',
                          'extra-out'
                        )
                      }
                      className="fk-btn-primary px-3.5 py-1 text-xs inline-flex items-center gap-1.5"
                    >
                      {copiedId === 'extra-out' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
                <pre className="glass-input p-4 text-sm sm:text-base font-mono whitespace-pre-wrap break-words min-h-[84px]">
                  {(extraMode === 'morse-code' ? morseOutput : caesarOutput) || '—'}
                </pre>
              </div>

              {extraMode === 'caesar-cipher' && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAllShifts((prev) => !prev)}
                    className="glass-pill px-3.5 py-1.5 text-xs font-semibold fk-text-primary inline-flex items-center gap-1.5"
                  >
                    {showAllShifts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    <span>{showAllShifts ? 'Hide' : 'Show'} All 25 Shift Combinations</span>
                  </button>
                  {showAllShifts && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {Array.from({ length: 25 }, (_, i) => i + 1).map((shift) => {
                        const shifted = applyCaesarCipher(inputValue, shift);
                        return (
                          <button
                            key={shift}
                            type="button"
                            onClick={() => handleCopyValue(shifted, `ROT${shift}`, `rot-${shift}`)}
                            className="glass-interactive text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-mono"
                          >
                            <span className="fk-text-accent font-bold shrink-0">+{shift}</span>
                            <span className="truncate fk-text-primary flex-1">{shifted}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Main Converter Glass Panel */}
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        {/* Toolbar row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="glass-pill fk-active-surface px-3 py-1 text-xs font-semibold">
              {config.dimension ? `${config.dimension.toUpperCase()} CONVERTER` : 'UNIT CONVERTER'}
            </span>
            <span className="fk-badge-secondary px-3 py-1 text-xs font-medium">
              {units.length} units
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode !== 'number-base' && mode !== 'roman' && (
              <label className="glass-pill px-3 py-1.5 inline-flex items-center gap-2 text-xs font-medium fk-text-secondary">
                <span>Precision</span>
                <select
                  value={precision}
                  onChange={(e) => setPrecision(Number(e.target.value))}
                  aria-label="Decimal precision"
                  className="bg-transparent font-semibold fk-text-primary focus:outline-none cursor-pointer"
                >
                  {PRECISION_OPTIONS.map((p) => (
                    <option key={p} value={p} className="fk-select-option">
                      {p} dec
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium fk-text-primary"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleShareUrl}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent"
            >
              <Share2 className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Share URL</span>
            </button>
          </div>
        </div>

        {/* Input / Swap / Output Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-stretch gap-4">
          {/* From Card */}
          <div className="glass p-4 sm:p-5 space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <label
                htmlFor="fk-conv-input"
                className="text-xs font-semibold uppercase tracking-wider fk-text-muted"
              >
                From
              </label>
              <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-semibold">
                {fromUnit?.symbol}
              </span>
            </div>

            <input
              id="fk-conv-input"
              type={mode === 'number-base' || mode === 'roman' ? 'text' : 'number'}
              step="any"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter value..."
              className="glass-input w-full px-4 py-3 text-xl sm:text-2xl font-display font-bold"
            />

            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              aria-label="Convert from unit"
              className="glass-input w-full px-3.5 py-2.5 text-sm font-medium cursor-pointer"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id} className="fk-select-option">
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* Animated Swap Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap units"
              title="Swap From and To units"
              className="fk-btn-primary w-12 h-12 flex items-center justify-center"
            >
              <ArrowLeftRight
                className={`w-5 h-5 transition-transform duration-300 ${
                  swapping ? 'rotate-180 scale-110' : ''
                }`}
              />
            </button>
          </div>

          {/* To Card */}
          <div className="glass p-4 sm:p-5 space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                To
              </span>
              <span className="glass-pill fk-active-surface px-2.5 py-0.5 text-xs font-semibold">
                {toUnit?.symbol}
              </span>
            </div>

            <div className="glass-input w-full px-4 py-3 flex items-center justify-between gap-3 min-h-[54px]">
              <output
                htmlFor="fk-conv-input"
                className="font-display text-xl sm:text-2xl font-bold fk-text-primary truncate"
              >
                {primaryResult.formatted}
              </output>
              <button
                type="button"
                disabled={!primaryResult.valid}
                onClick={() =>
                  handleCopyValue(
                    primaryResult.rawString,
                    toUnit?.symbol ?? 'result',
                    'primary'
                  )
                }
                aria-label="Copy converted result"
                className="fk-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs disabled:opacity-40 shrink-0"
              >
                {copiedId === 'primary' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'primary' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              aria-label="Convert to unit"
              className="glass-input w-full px-3.5 py-2.5 text-sm font-medium cursor-pointer"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id} className="fk-select-option">
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Collapsible All Units Table */}
      <section className="glass p-5 sm:p-6 space-y-4">
        <button
          type="button"
          onClick={() => setTableOpen((prev) => !prev)}
          aria-expanded={tableOpen}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <span className="inline-flex items-center gap-2.5">
            <Table2 className="w-5 h-5 fk-icon-accent" />
            <span className="font-display font-bold text-base sm:text-lg fk-text-primary">
              All Units Comparison
            </span>
            <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-medium">
              Click any row to copy
            </span>
          </span>
          <span className="glass-pill p-1.5 fk-text-secondary">
            {tableOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {tableOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {allUnitsRows.map((row) => {
              const isCurrentFrom = row.unit.id === fromUnit?.id;
              const isCopied = copiedId === row.unit.id;
              return (
                <button
                  key={row.unit.id}
                  type="button"
                  disabled={row.numericValue === null}
                  onClick={() =>
                    handleCopyValue(
                      row.formatted,
                      `${row.unit.label} (${row.unit.symbol})`,
                      row.unit.id
                    )
                  }
                  className={`glass-interactive text-left px-4 py-3 rounded-2xl flex items-center justify-between gap-3 ${
                    isCurrentFrom ? 'fk-active-surface' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium fk-text-muted truncate">
                      {row.unit.label}
                    </div>
                    <div className="font-display font-bold text-base fk-text-primary truncate">
                      {row.formatted}{' '}
                      <span className="text-xs font-semibold fk-text-accent">
                        {row.unit.symbol}
                      </span>
                    </div>
                  </div>
                  <span className="glass-pill p-1.5 shrink-0 fk-text-secondary">
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 fk-icon-accent" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default ConversionEngine;
