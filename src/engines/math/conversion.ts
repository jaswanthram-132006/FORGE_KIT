export type ConversionMode = 'linear' | 'affine' | 'inverse' | 'number-base' | 'roman';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  /** Linear factor relative to base unit (base = value * factor) */
  factor?: number;
  /** Affine offset before scaling to base unit: base = (value - toBaseOffset) * scale */
  toBaseOffset?: number;
  /** Affine scale numerator/denominator for exact rational scaling (e.g. 5/9 for Fahrenheit) */
  scaleNum?: number;
  scaleDen?: number;
  /** For number-base mode: radix (2, 8, 10, 16, etc.) */
  radix?: number;
}

export interface ConversionResultRow {
  unit: UnitDefinition;
  numericValue: number | null;
  formatted: string;
}

export interface ConversionConfig {
  mode: ConversionMode;
  dimension: string;
  defaultFrom: string;
  defaultTo: string;
  defaultValue: number | string;
  defaultPrecision?: number;
  units: UnitDefinition[];
}

export function roundToPrecision(value: number, precision: number): number {
  if (!Number.isFinite(value)) return value;
  const clamped = Math.max(0, Math.min(12, Math.floor(precision)));
  const factor = Math.pow(10, clamped);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatNumericValue(value: number, precision = 6): string {
  if (!Number.isFinite(value)) return 'Invalid';
  if (Object.is(value, -0)) return '0';
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-8)) {
    return value.toExponential(Math.min(precision, 6));
  }
  const rounded = roundToPrecision(value, precision);
  // Trim trailing fractional zeros while keeping grouping for readability
  const fixed = rounded.toFixed(Math.max(0, Math.min(12, precision)));
  const trimmed = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  const [intPart, decPart] = trimmed.split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

function getAffineScale(unit: UnitDefinition): number {
  if (unit.scaleNum !== undefined && unit.scaleDen !== undefined && unit.scaleDen !== 0) {
    return unit.scaleNum / unit.scaleDen;
  }
  return unit.factor ?? 1;
}

function toBaseNumeric(value: number, unit: UnitDefinition, mode: ConversionMode): number {
  if (mode === 'affine') {
    const offset = unit.toBaseOffset ?? 0;
    const scale = getAffineScale(unit);
    return (value - offset) * scale;
  }
  if (mode === 'inverse') {
    const factor = unit.factor ?? 1;
    if (value === 0) return NaN;
    return factor / value;
  }
  const factor = unit.factor ?? 1;
  return value * factor;
}

function fromBaseNumeric(baseValue: number, unit: UnitDefinition, mode: ConversionMode): number {
  if (mode === 'affine') {
    const offset = unit.toBaseOffset ?? 0;
    const scale = getAffineScale(unit);
    return baseValue / scale + offset;
  }
  if (mode === 'inverse') {
    const factor = unit.factor ?? 1;
    if (baseValue === 0) return NaN;
    return factor / baseValue;
  }
  const factor = unit.factor ?? 1;
  return baseValue / factor;
}

export function convertNumeric(
  value: number,
  fromUnit: UnitDefinition,
  toUnit: UnitDefinition,
  mode: ConversionMode = 'linear'
): number {
  if (!Number.isFinite(value)) return NaN;
  if (fromUnit.id === toUnit.id) return value;
  const baseValue = toBaseNumeric(value, fromUnit, mode);
  return fromBaseNumeric(baseValue, toUnit, mode);
}

const ROMAN_TABLE: ReadonlyArray<[number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I']
];

export function intToRoman(num: number): string {
  if (!Number.isInteger(num) || num <= 0 || num >= 4000) return 'Out of range (1–3999)';
  let remaining = num;
  let out = '';
  for (const [val, sym] of ROMAN_TABLE) {
    while (remaining >= val) {
      out += sym;
      remaining -= val;
    }
  }
  return out;
}

export function romanToInt(raw: string): number {
  const s = raw.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return NaN;
  const map: Record<string, number> = {
    I: 1,
    V: 5,
    X: 10,
    L: 50,
    C: 100,
    D: 500,
    M: 1000
  };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const curr = map[s[i]];
    const next = map[s[i + 1]] ?? 0;
    total += curr < next ? -curr : curr;
  }
  return intToRoman(total) === s ? total : NaN;
}

export function convertSpecial(
  rawInput: string,
  fromUnit: UnitDefinition,
  toUnit: UnitDefinition,
  mode: 'number-base' | 'roman'
): { numericValue: number | null; formatted: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { numericValue: null, formatted: '—' };

  if (mode === 'number-base') {
    const fromRadix = fromUnit.radix ?? 10;
    const toRadix = toUnit.radix ?? 10;
    const parsed = parseInt(trimmed, fromRadix);
    if (Number.isNaN(parsed)) return { numericValue: null, formatted: 'Invalid input' };
    return {
      numericValue: parsed,
      formatted: parsed.toString(toRadix).toUpperCase()
    };
  }

  // Roman mode
  const isFromRoman = fromUnit.id === 'roman';
  const dec = isFromRoman ? romanToInt(trimmed) : Number(trimmed);
  if (!Number.isInteger(dec) || dec <= 0 || dec >= 4000) {
    return { numericValue: null, formatted: 'Invalid (1–3999)' };
  }
  if (toUnit.id === 'roman') {
    return { numericValue: dec, formatted: intToRoman(dec) };
  }
  return { numericValue: dec, formatted: String(dec) };
}

export function swapUnits(fromId: string, toId: string): { from: string; to: string } {
  return { from: toId, to: fromId };
}

export function convertAllUnits(
  rawInput: string | number,
  fromUnitId: string,
  units: UnitDefinition[],
  mode: ConversionMode = 'linear',
  precision = 6
): ConversionResultRow[] {
  const fromUnit = units.find((u) => u.id === fromUnitId);
  if (!fromUnit) return [];

  if (mode === 'number-base' || mode === 'roman') {
    const strInput = String(rawInput);
    return units.map((unit) => {
      const res = convertSpecial(strInput, fromUnit, unit, mode);
      return {
        unit,
        numericValue: res.numericValue,
        formatted: res.formatted
      };
    });
  }

  const num = typeof rawInput === 'number' ? rawInput : Number(String(rawInput).trim());
  const valid = String(rawInput).trim() !== '' && Number.isFinite(num);

  return units.map((unit) => {
    if (!valid) {
      return { unit, numericValue: null, formatted: '—' };
    }
    const result = convertNumeric(num, fromUnit, unit, mode);
    if (!Number.isFinite(result)) {
      return { unit, numericValue: null, formatted: '—' };
    }
    return {
      unit,
      numericValue: result,
      formatted: formatNumericValue(result, precision)
    };
  });
}
