import { describe, expect, it } from 'vitest';
import { getToolBySlug } from '@/registry';
import {
  convertAllUnits,
  convertNumeric,
  convertSpecial,
  swapUnits,
  type ConversionConfig
} from '@/engines/math/conversion';
import {
  evaluateCustomExpression,
  evaluateFormula,
  type FormulaToolConfig
} from '@/engines/math/formulas';

function getConversionConfig(slug: string): ConversionConfig {
  const tool = getToolBySlug(slug);
  if (!tool) throw new Error(`Missing converter tool: ${slug}`);
  return tool.config as unknown as ConversionConfig;
}

function getFormulaConfig(slug: string): FormulaToolConfig {
  const tool = getToolBySlug(slug);
  if (!tool) throw new Error(`Missing calculator tool: ${slug}`);
  return tool.config as unknown as FormulaToolConfig;
}

function findUnit(config: ConversionConfig, id: string) {
  const unit = config.units.find((u) => u.id === id);
  if (!unit) throw new Error(`Missing unit "${id}" in ${config.dimension}`);
  return unit;
}

describe('ConversionEngine Math Accuracy', () => {
  it('converts length units accurately (1000 m = 1 km, 1 mi ≈ 1.609344 km, 1 ft = 12 in)', () => {
    const cfg = getConversionConfig('length-converter');
    const m = findUnit(cfg, 'm');
    const km = findUnit(cfg, 'km');
    const mi = findUnit(cfg, 'mi');
    const ft = findUnit(cfg, 'ft');
    const inch = findUnit(cfg, 'in');

    expect(convertNumeric(1000, m, km, cfg.mode)).toBeCloseTo(1, 10);
    expect(convertNumeric(1, mi, km, cfg.mode)).toBeCloseTo(1.609344, 6);
    expect(convertNumeric(1, ft, inch, cfg.mode)).toBeCloseTo(12, 10);
  });

  it('converts temperature units accurately (0°C = 32°F = 273.15K, 100°C = 212°F, -40°C = -40°F)', () => {
    const cfg = getConversionConfig('temperature-converter');
    const C = findUnit(cfg, 'C');
    const F = findUnit(cfg, 'F');
    const K = findUnit(cfg, 'K');

    expect(convertNumeric(0, C, F, cfg.mode)).toBeCloseTo(32, 10);
    expect(convertNumeric(0, C, K, cfg.mode)).toBeCloseTo(273.15, 10);
    expect(convertNumeric(100, C, F, cfg.mode)).toBeCloseTo(212, 10);
    expect(convertNumeric(-40, C, F, cfg.mode)).toBeCloseTo(-40, 10);
    expect(convertNumeric(212, F, C, cfg.mode)).toBeCloseTo(100, 10);
  });

  it('converts mass units accurately (1 kg ≈ 2.20462 lb)', () => {
    const cfg = getConversionConfig('mass-weight-converter');
    const kg = findUnit(cfg, 'kg');
    const lb = findUnit(cfg, 'lb');

    expect(convertNumeric(1, kg, lb, cfg.mode)).toBeCloseTo(2.20462, 5);
  });

  it('converts data size units accurately (1 GiB = 1024 MiB)', () => {
    const cfg = getConversionConfig('data-size-converter');
    const gib = findUnit(cfg, 'GiB');
    const mib = findUnit(cfg, 'MiB');

    expect(convertNumeric(1, gib, mib, cfg.mode)).toBeCloseTo(1024, 10);
  });

  it('converts land area units accurately (1 acre = 100 cent = 43560 sq ft)', () => {
    const cfg = getConversionConfig('land-area-converter');
    const acre = findUnit(cfg, 'acre');
    const cent = findUnit(cfg, 'cent');
    const sqft = findUnit(cfg, 'sqft');

    expect(convertNumeric(1, acre, cent, cfg.mode)).toBeCloseTo(100, 10);
    expect(convertNumeric(1, acre, sqft, cfg.mode)).toBeCloseTo(43560, 10);
  });

  it('supports swapping units and computing an all-units comparison table', () => {
    const cfg = getConversionConfig('length-converter');
    const swapped = swapUnits('m', 'ft');
    expect(swapped).toEqual({ from: 'ft', to: 'm' });

    const allRows = convertAllUnits(1000, 'm', cfg.units, cfg.mode, 4);
    expect(allRows).toHaveLength(cfg.units.length);
    const kmRow = allRows.find((r) => r.unit.id === 'km');
    expect(kmRow?.numericValue).toBeCloseTo(1, 10);
    expect(kmRow?.formatted).toBe('1');
  });

  it('supports extensible special modes (number-base and roman numerals)', () => {
    const dec = { id: 'dec', label: 'Decimal', symbol: '10', radix: 10 };
    const hex = { id: 'hex', label: 'Hex', symbol: '16', radix: 16 };
    expect(convertSpecial('255', dec, hex, 'number-base').formatted).toBe('FF');

    const num = { id: 'dec', label: 'Number', symbol: '#' };
    const roman = { id: 'roman', label: 'Roman', symbol: 'RM' };
    expect(convertSpecial('2026', num, roman, 'roman').formatted).toBe('MMXXVI');
    expect(convertSpecial('MMXXVI', roman, num, 'roman').formatted).toBe('2026');
  });
});

describe('FormulaEngine Math Accuracy', () => {
  it('calculates EMI accurately (₹10,00,000 at 8.5% for 20 years -> ₹8,678.23/mo)', () => {
    const cfg = getFormulaConfig('emi-calculator');
    const res = evaluateFormula(cfg, {
      principal: 1000000,
      annualRate: 8.5,
      tenure: 20,
      tenureUnit: 'years'
    });

    expect(Number(res.raw.emi)).toBeCloseTo(8678.23, 2);
    expect(res.scheduleTable?.rows).toHaveLength(20);
    expect(res.chartBreakdown).toHaveLength(2);
  });

  it('calculates SIP accurately (₹10,000/mo at 12% for 10 years -> ~₹23,23,391)', () => {
    const cfg = getFormulaConfig('sip-calculator');
    const res = evaluateFormula(cfg, {
      monthlyInvestment: 10000,
      annualReturn: 12,
      tenureYears: 10
    });

    expect(Math.round(Number(res.raw.totalValue))).toBe(2323391);
    expect(Number(res.raw.investedAmount)).toBe(1200000);
    expect(res.scheduleTable?.rows).toHaveLength(10);
  });

  it('calculates Compound Interest accurately (10,000 at 10% for 2 years annually -> 12,100)', () => {
    const cfg = getFormulaConfig('compound-interest-calculator');
    const res = evaluateFormula(cfg, {
      principal: 10000,
      annualRate: 10,
      timeYears: 2,
      frequency: '1'
    });

    expect(Number(res.raw.totalAmount)).toBeCloseTo(12100, 6);
    expect(Number(res.raw.compoundInterest)).toBeCloseTo(2100, 6);
  });

  it('calculates GST accurately (Add 18% to 1000 -> 1180; Remove 18% from 1180 -> 1000)', () => {
    const cfg = getFormulaConfig('gst-calculator');

    const added = evaluateFormula(cfg, { amount: 1000, gstRate: '18', mode: 'add' });
    expect(Number(added.raw.netAmount)).toBeCloseTo(1000, 6);
    expect(Number(added.raw.gstAmount)).toBeCloseTo(180, 6);
    expect(Number(added.raw.cgst)).toBeCloseTo(90, 6);
    expect(Number(added.raw.sgst)).toBeCloseTo(90, 6);
    expect(Number(added.raw.grossAmount)).toBeCloseTo(1180, 6);

    const removed = evaluateFormula(cfg, { amount: 1180, gstRate: '18', mode: 'remove' });
    expect(Number(removed.raw.netAmount)).toBeCloseTo(1000, 6);
    expect(Number(removed.raw.gstAmount)).toBeCloseTo(180, 6);
    expect(Number(removed.raw.grossAmount)).toBeCloseTo(1180, 6);
  });

  it('calculates BMI accurately (70 kg, 175 cm -> 22.86, Normal weight)', () => {
    const cfg = getFormulaConfig('bmi-calculator');
    const res = evaluateFormula(cfg, { weightKg: 70, heightCm: 175 });

    expect(Number(res.raw.bmi)).toBeCloseTo(22.86, 2);
    expect(res.raw.category).toBe('Normal weight');
  });

  it('supports custom expression fallback safely without eval', () => {
    expect(evaluateCustomExpression('sqrt(a^2 + b^2)', { a: 3, b: 4 })).toBeCloseTo(5, 10);
    expect(
      evaluateFormula(
        {
          formula: 'custom',
          customExpression: '(p * r * t) / 100',
          fields: []
        },
        { p: 5000, r: 8, t: 3 }
      ).raw.result
    ).toBeCloseTo(1200, 10);
  });
});
