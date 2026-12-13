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

interface ConversionEngineProps {
  tool: ToolDefinition;
}

const PRECISION_OPTIONS = [0, 2, 4, 6, 8, 10] as const;

export function ConversionEngine({ tool }: ConversionEngineProps) {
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

  // Reset state if user navigates to a different converter tool
  useEffect(() => {
    const paramVal = searchParams.get('v');
    const paramFrom = searchParams.get('from');
    const paramTo = searchParams.get('to');
    const paramP = searchParams.get('p');

    setInputValue(paramVal !== null ? paramVal : defaultValue);
    setFromId(paramFrom && units.some((u) => u.id === paramFrom) ? paramFrom : defaultFrom);
    setToId(paramTo && units.some((u) => u.id === paramTo) ? paramTo : defaultTo);
    setPrecision(
      paramP !== null && Number.isInteger(Number(paramP)) ? Number(paramP) : defaultPrecision
    );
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
    nextParams.set('from', fromId);
    nextParams.set('to', toId);
    nextParams.set('p', String(precision));
    setSearchParams(nextParams, { replace: true });

    const url = `${window.location.origin}${window.location.pathname}?${nextParams.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable conversion URL copied', 'success');
    } catch {
      showToast('URL updated in address bar', 'info');
    }
  };

  return (
    <div className="space-y-5">
      {/* Main Converter Glass Panel */}
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        {/* Toolbar row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="glass-pill px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              {config.dimension ? `${config.dimension.toUpperCase()} CONVERTER` : 'UNIT CONVERTER'}
            </span>
            <span className="glass-pill px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              {units.length} units
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode !== 'number-base' && mode !== 'roman' && (
              <label className="glass-pill px-3 py-1 inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span>Precision</span>
                <select
                  value={precision}
                  onChange={(e) => setPrecision(Number(e.target.value))}
                  aria-label="Decimal precision"
                  className="bg-transparent font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                >
                  {PRECISION_OPTIONS.map((p) => (
                    <option key={p} value={p} className="bg-slate-900 text-white">
                      {p} dec
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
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

        {/* Input / Swap / Output Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-stretch gap-4">
          {/* From Card */}
          <div className="glass p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="fk-conv-input"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                From
              </label>
              <span className="glass-pill px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                <option key={u.id} value={u.id} className="bg-slate-900 text-white">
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
              className="glass-pill fk-gradient-border-active w-12 h-12 flex items-center justify-center text-slate-900 dark:text-white"
            >
              <ArrowLeftRight
                className={`w-5 h-5 transition-transform duration-200 ${
                  swapping ? 'rotate-180 scale-110' : ''
                }`}
              />
            </button>
          </div>

          {/* To Card */}
          <div className="glass p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                To
              </span>
              <span className="glass-pill px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                {toUnit?.symbol}
              </span>
            </div>

            <div className="glass-input w-full px-4 py-3 flex items-center justify-between gap-3 min-h-[54px]">
              <output
                htmlFor="fk-conv-input"
                className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate"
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
                className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 shrink-0"
              >
                {copiedId === 'primary' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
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
                <option key={u.id} value={u.id} className="bg-slate-900 text-white">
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
            <Table2 className="w-5 h-5 text-purple-600 dark:text-purple-300" />
            <span className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              All Units Comparison
            </span>
            <span className="glass-pill px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Click any row to copy
            </span>
          </span>
          <span className="glass-pill p-1.5 text-slate-700 dark:text-slate-200">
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
                    isCurrentFrom ? 'fk-gradient-border-active' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                      {row.unit.label}
                    </div>
                    <div className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                      {row.formatted}{' '}
                      <span className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                        {row.unit.symbol}
                      </span>
                    </div>
                  </div>
                  <span className="glass-pill p-1.5 shrink-0 text-slate-700 dark:text-slate-300">
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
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
