import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp, Copy, RotateCcw, Share2, Table2 } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
import {
  evaluateFormula,
  type FormulaFieldConfig,
  type FormulaInputs,
  type FormulaMetricCard,
  type FormulaToolConfig
} from './math/formulas';

interface FormulaEngineProps {
  tool: ToolDefinition;
}

function buildDefaults(fields: FormulaFieldConfig[]): FormulaInputs {
  const defaults: FormulaInputs = {};
  for (const field of fields) {
    defaults[field.id] = field.defaultValue;
  }
  return defaults;
}

const ACCENT_RING: Record<NonNullable<FormulaMetricCard['accent']>, string> = {
  cyan: 'fk-text-accent',
  purple: 'fk-text-primary',
  pink: 'fk-text-secondary',
  emerald: 'text-emerald-700 dark:text-[#39FF14]',
  amber: 'text-amber-700 dark:text-amber-300'
};

export function FormulaEngine({ tool }: FormulaEngineProps) {
  const config = tool.config as unknown as FormulaToolConfig;
  const fields = config.fields ?? [];
  const defaults = useMemo(() => buildDefaults(fields), [fields]);

  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [inputs, setInputs] = useState<FormulaInputs>(() => {
    const initial: FormulaInputs = { ...defaults };
    for (const field of fields) {
      const param = searchParams.get(field.id);
      if (param !== null) {
        initial[field.id] = field.type === 'number' ? param : param;
      }
    }
    return initial;
  });

  const [copiedSummary, setCopiedSummary] = useState(false);
  const [tableOpen, setTableOpen] = useState(true);

  useEffect(() => {
    const initial: FormulaInputs = { ...defaults };
    for (const field of fields) {
      const param = searchParams.get(field.id);
      if (param !== null) {
        initial[field.id] = param;
      }
    }
    setInputs(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  const validationErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    for (const field of fields) {
      if (field.type !== 'number') continue;
      const raw = String(inputs[field.id] ?? '').trim();
      if (raw === '' && field.placeholder) {
        continue;
      }
      const num = Number(raw);
      if (raw === '' || !Number.isFinite(num)) {
        errors[field.id] = 'Enter a valid number';
      } else if (field.min !== undefined && num < field.min) {
        errors[field.id] = `Minimum ${field.min}${field.suffix ? ` ${field.suffix}` : ''}`;
      } else if (field.max !== undefined && num > field.max) {
        errors[field.id] = `Maximum ${field.max}${field.suffix ? ` ${field.suffix}` : ''}`;
      }
    }
    return errors;
  }, [fields, inputs]);

  const result = useMemo(() => evaluateFormula(config, inputs), [config, inputs]);

  const updateField = (id: string, value: string | number) => {
    setInputs((prev) => ({ ...prev, [id]: value }));
  };

  const handleReset = () => {
    setInputs(defaults);
    setSearchParams({}, { replace: true });
    showToast('Inputs reset to defaults', 'info');
  };

  const handleCopySummary = async () => {
    const lines = [
      `${tool.name} — ForgeKit`,
      ...result.primaryCards.map((c) => `${c.label}: ${c.formatted}`),
      ...(result.badgeText ? [result.badgeText] : []),
      ...result.secondaryMetrics.map((m) => `${m.label}: ${m.formatted}`)
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1500);
      showToast('Summary copied to clipboard', 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const handleShareUrl = async () => {
    const nextParams = new URLSearchParams();
    for (const field of fields) {
      nextParams.set(field.id, String(inputs[field.id] ?? field.defaultValue));
    }
    setSearchParams(nextParams, { replace: true });
    const url = `${window.location.origin}${window.location.pathname}?${nextParams.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable calculation URL copied', 'success');
    } catch {
      showToast('URL updated in address bar', 'info');
    }
  };

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="glass-pill fk-active-surface px-3 py-1 text-xs font-semibold">
              FORMULA ENGINE · {config.formula.toUpperCase()}
            </span>
            {result.badgeText && (
              <span className="fk-badge-secondary px-3 py-1 text-xs font-semibold">
                {result.badgeText}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="fk-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs"
            >
              {copiedSummary ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
            </button>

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

        {/* Inputs + Outputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Dynamic Form Controls */}
          <div className="lg:col-span-5 glass p-4 sm:p-5 space-y-4 min-w-0">
            {fields.map((field) => {
              const value = inputs[field.id] ?? field.defaultValue;
              const error = validationErrors[field.id];

              if (field.type === 'toggle' && field.options) {
                return (
                  <div key={field.id} className="space-y-1.5">
                    <span className="block text-xs font-semibold uppercase tracking-wider fk-text-muted">
                      {field.label}
                    </span>
                    <div className="glass-pill p-1 grid grid-cols-2 gap-1">
                      {field.options.map((opt) => {
                        const active = String(value) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateField(field.id, opt.value)}
                            className={`px-3 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                              active
                                ? 'fk-active-surface border'
                                : 'fk-text-secondary hover:fk-text-primary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (field.type === 'select' && field.options) {
                return (
                  <div key={field.id} className="space-y-1.5">
                    <label
                      htmlFor={`fk-field-${field.id}`}
                      className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                    >
                      {field.label}
                    </label>
                    <select
                      id={`fk-field-${field.id}`}
                      value={String(value)}
                      onChange={(e) => updateField(field.id, e.target.value)}
                      className="glass-input w-full px-3.5 py-2.5 text-sm font-medium cursor-pointer"
                    >
                      {field.options.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          className="fk-select-option"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === 'text') {
                return (
                  <div key={field.id} className="space-y-1.5">
                    <label
                      htmlFor={`fk-field-${field.id}`}
                      className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                    >
                      {field.label}
                    </label>
                    <textarea
                      id={`fk-field-${field.id}`}
                      rows={3}
                      value={String(value)}
                      onChange={(e) => updateField(field.id, e.target.value)}
                      placeholder="Enter numbers separated by commas, spaces, or new lines..."
                      className="glass-input w-full px-3.5 py-2.5 text-sm font-mono resize-y"
                    />
                  </div>
                );
              }

              return (
                <div key={field.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`fk-field-${field.id}`}
                      className="text-xs font-semibold uppercase tracking-wider fk-text-muted"
                    >
                      {field.label}
                    </label>
                    {error ? (
                      <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {error}
                      </span>
                    ) : String(value).trim() === '' && field.placeholder ? (
                      <span className="text-[11px] font-medium fk-text-muted">
                        User-entered
                      </span>
                    ) : null}
                  </div>

                  <div className="glass-input flex items-center gap-2 px-3.5 py-2.5">
                    {field.prefix && (
                      <span className="text-sm font-semibold fk-text-secondary shrink-0">
                        {field.prefix}
                      </span>
                    )}
                    <input
                      id={`fk-field-${field.id}`}
                      type="number"
                      min={field.min}
                      max={field.max}
                      step={field.step ?? 'any'}
                      placeholder={field.placeholder}
                      value={String(value)}
                      onChange={(e) => updateField(field.id, e.target.value)}
                      className="w-full bg-transparent text-base font-display font-bold fk-text-primary focus:outline-none"
                    />
                    {field.suffix && (
                      <span className="fk-badge-secondary px-2 py-0.5 text-xs font-semibold shrink-0">
                        {field.suffix}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Result Stat Cards + Visual Breakdown */}
          <div className="lg:col-span-7 space-y-4 min-w-0">
            {/* Primary Cards */}
            <div className="grid grid-cols-1 gap-4">
              {result.primaryCards.map((card) => (
                <div key={card.id} className="glass fk-active-surface p-5 sm:p-6">
                  <div className="text-xs font-semibold uppercase tracking-wider fk-text-secondary">
                    {card.label}
                  </div>
                  <div
                    className={`mt-1.5 font-display text-3xl sm:text-4xl font-bold ${
                      card.accent ? ACCENT_RING[card.accent] : 'fk-text-primary'
                    }`}
                  >
                    {card.formatted}
                  </div>
                </div>
              ))}
            </div>

            {/* Secondary Metrics */}
            {result.secondaryMetrics.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.secondaryMetrics.map((metric) => (
                  <div key={metric.id} className="glass p-4 space-y-1">
                    <div className="text-xs font-medium fk-text-muted">
                      {metric.label}
                    </div>
                    <div
                      className={`font-display text-lg sm:text-xl font-bold ${
                        metric.accent
                          ? ACCENT_RING[metric.accent]
                          : 'fk-text-primary'
                      }`}
                    >
                      {metric.formatted}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* SVG Visual Breakdown Bar */}
            {result.chartBreakdown && result.chartBreakdown.length > 0 && (
              <div className="glass p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  <span>Visual Breakdown</span>
                  <span>
                    {result.chartBreakdown
                      .map((s) => `${Math.round(s.percentage)}%`)
                      .join(' / ')}
                  </span>
                </div>

                <svg
                  viewBox="0 0 100 6"
                  preserveAspectRatio="none"
                  className="w-full h-3.5 rounded-full overflow-hidden bg-black/10 dark:bg-white/10 border fk-divider"
                  role="img"
                  aria-label="Calculation breakdown bar"
                >
                  {(() => {
                    let offset = 0;
                    return result.chartBreakdown.map((seg, idx) => {
                      const width = Math.max(0, Math.min(100 - offset, seg.percentage));
                      const x = offset;
                      offset += width;
                      const segColor =
                        idx === 0 ? 'var(--fk-accent)' : 'var(--fk-secondary-accent)';
                      return (
                        <rect
                          key={seg.label}
                          x={x}
                          y={0}
                          width={width}
                          height={6}
                          fill={segColor}
                        />
                      );
                    });
                  })()}
                </svg>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                  {result.chartBreakdown.map((seg, idx) => (
                    <div key={seg.label} className="inline-flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            idx === 0 ? 'var(--fk-accent)' : 'var(--fk-secondary-accent)'
                        }}
                      />
                      <span className="font-medium fk-text-secondary">
                        {seg.label}:
                      </span>
                      <span className="font-semibold fk-text-primary">
                        {seg.formatted}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Schedule / Breakdown Table */}
      {result.scheduleTable && result.scheduleTable.rows.length > 0 && (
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
                {result.scheduleTable.title}
              </span>
              <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-medium">
                {result.scheduleTable.rows.length} periods
              </span>
            </span>
            <span className="glass-pill p-1.5 fk-text-secondary">
              {tableOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          {tableOpen && (
            <div className="overflow-x-auto max-h-96 rounded-2xl border fk-divider">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="sticky top-0 backdrop-blur-xl bg-[#F2EFE7]/90 dark:bg-[#222222]/90 border-b fk-divider">
                  <tr>
                    {result.scheduleTable.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider fk-text-secondary ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y fk-divider">
                  {result.scheduleTable.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      {result.scheduleTable!.columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-2.5 whitespace-nowrap font-medium fk-text-primary ${
                            col.align === 'right' ? 'text-right font-mono text-xs sm:text-sm' : ''
                          }`}
                        >
                          {row[col.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default FormulaEngine;
