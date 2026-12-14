export type FormulaName =
  | 'emi'
  | 'sip'
  | 'compound-interest'
  | 'gst'
  | 'bmi'
  | 'statistics'
  | 'custom';

export interface FormulaFieldOption {
  label: string;
  value: string;
}

export interface FormulaFieldConfig {
  id: string;
  label: string;
  type: 'number' | 'select' | 'toggle' | 'text';
  defaultValue: number | string;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  prefix?: string;
  placeholder?: string;
  options?: FormulaFieldOption[];
}

export interface SecondaryExpressionConfig {
  id: string;
  label: string;
  expression: string;
  unit?: string;
  prefix?: string;
  accent?: 'cyan' | 'purple' | 'pink' | 'emerald' | 'amber';
}

export interface FormulaToolConfig {
  formula: FormulaName;
  currencySymbol?: string;
  fields: FormulaFieldConfig[];
  customExpression?: string;
  customUnit?: string;
  customPrefix?: string;
  customTitle?: string;
  customDecimals?: number;
  secondaryExpressions?: SecondaryExpressionConfig[];
}

export interface FormulaMetricCard {
  id: string;
  label: string;
  value: number;
  formatted: string;
  isPrimary?: boolean;
  accent?: 'cyan' | 'purple' | 'pink' | 'emerald' | 'amber';
}

export interface FormulaChartSegment {
  label: string;
  value: number;
  formatted: string;
  percentage: number;
  color: string;
}

export interface FormulaTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export interface FormulaTableData {
  title: string;
  columns: FormulaTableColumn[];
  rows: Array<Record<string, string | number>>;
}

export interface FormulaResult {
  primaryCards: FormulaMetricCard[];
  secondaryMetrics: FormulaMetricCard[];
  chartBreakdown?: FormulaChartSegment[];
  scheduleTable?: FormulaTableData;
  badgeText?: string;
  raw: Record<string, number | string>;
}

export type FormulaInputs = Record<string, number | string>;

function toNumber(value: number | string | undefined, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function formatCurrency(value: number, symbol = '₹', decimals = 2): string {
  if (!Number.isFinite(value)) return `${symbol}0`;
  const rounded = Math.round((value + Number.EPSILON) * Math.pow(10, decimals)) / Math.pow(10, decimals);
  const locale = symbol === '₹' ? 'en-IN' : 'en-US';
  return `${symbol}${rounded.toLocaleString(locale, {
    minimumFractionDigits: decimals === 0 ? 0 : Number.isInteger(rounded) ? 0 : decimals,
    maximumFractionDigits: decimals
  })}`;
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round((value + Number.EPSILON) * Math.pow(10, decimals)) / Math.pow(10, decimals);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
}

export function calculateEmi(inputs: FormulaInputs, currencySymbol = '₹'): FormulaResult {
  const principal = Math.max(0, toNumber(inputs.principal, 1000000));
  const annualRate = Math.max(0, toNumber(inputs.annualRate, 8.5));
  const tenure = Math.max(1, toNumber(inputs.tenure, 20));
  const tenureUnit = String(inputs.tenureUnit ?? 'years');

  const totalMonths = tenureUnit === 'months' ? Math.round(tenure) : Math.round(tenure * 12);
  const monthlyRate = annualRate / 12 / 100;

  let emi = 0;
  if (monthlyRate === 0) {
    emi = principal / totalMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, totalMonths);
    emi = (principal * monthlyRate * factor) / (factor - 1);
  }

  const totalPayment = emi * totalMonths;
  const totalInterest = Math.max(0, totalPayment - principal);

  // Build yearly amortization schedule
  const rows: Array<Record<string, string | number>> = [];
  let balance = principal;
  let yearlyPrincipal = 0;
  let yearlyInterest = 0;

  for (let m = 1; m <= totalMonths; m++) {
    const interestForMonth = balance * monthlyRate;
    const principalForMonth = Math.min(balance, Math.max(0, emi - interestForMonth));
    balance = Math.max(0, balance - principalForMonth);
    yearlyPrincipal += principalForMonth;
    yearlyInterest += interestForMonth;

    if (m % 12 === 0 || m === totalMonths) {
      const yearNum = Math.ceil(m / 12);
      rows.push({
        year: `Year ${yearNum}`,
        principal: formatCurrency(yearlyPrincipal, currencySymbol, 0),
        interest: formatCurrency(yearlyInterest, currencySymbol, 0),
        totalPaid: formatCurrency(yearlyPrincipal + yearlyInterest, currencySymbol, 0),
        balance: formatCurrency(balance, currencySymbol, 0)
      });
      yearlyPrincipal = 0;
      yearlyInterest = 0;
    }
  }

  const principalPct = totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
  const interestPct = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;

  return {
    primaryCards: [
      {
        id: 'monthlyEmi',
        label: 'Monthly EMI',
        value: emi,
        formatted: formatCurrency(emi, currencySymbol, 2),
        isPrimary: true,
        accent: 'cyan'
      }
    ],
    secondaryMetrics: [
      {
        id: 'principal',
        label: 'Principal Amount',
        value: principal,
        formatted: formatCurrency(principal, currencySymbol, 0),
        accent: 'purple'
      },
      {
        id: 'totalInterest',
        label: 'Total Interest',
        value: totalInterest,
        formatted: formatCurrency(totalInterest, currencySymbol, 0),
        accent: 'pink'
      },
      {
        id: 'totalPayment',
        label: 'Total Payment',
        value: totalPayment,
        formatted: formatCurrency(totalPayment, currencySymbol, 0),
        accent: 'emerald'
      }
    ],
    chartBreakdown: [
      {
        label: 'Principal',
        value: principal,
        formatted: formatCurrency(principal, currencySymbol, 0),
        percentage: principalPct,
        color: '#38bdf8'
      },
      {
        label: 'Total Interest',
        value: totalInterest,
        formatted: formatCurrency(totalInterest, currencySymbol, 0),
        percentage: interestPct,
        color: '#f472b6'
      }
    ],
    scheduleTable: {
      title: 'Yearly Amortization Schedule',
      columns: [
        { key: 'year', label: 'Period', align: 'left' },
        { key: 'principal', label: 'Principal Paid', align: 'right' },
        { key: 'interest', label: 'Interest Paid', align: 'right' },
        { key: 'totalPaid', label: 'Total Paid', align: 'right' },
        { key: 'balance', label: 'Ending Balance', align: 'right' }
      ],
      rows
    },
    raw: {
      emi,
      principal,
      totalInterest,
      totalPayment,
      totalMonths
    }
  };
}

export function calculateSip(inputs: FormulaInputs, currencySymbol = '₹'): FormulaResult {
  const monthlyInvestment = Math.max(0, toNumber(inputs.monthlyInvestment, 10000));
  const annualReturn = Math.max(0, toNumber(inputs.annualReturn, 12));
  const tenureYears = Math.max(1, Math.round(toNumber(inputs.tenureYears, 10)));

  const months = tenureYears * 12;
  const monthlyRate = annualReturn / 12 / 100;

  let totalValue = 0;
  if (monthlyRate === 0) {
    totalValue = monthlyInvestment * months;
  } else {
    totalValue =
      monthlyInvestment *
      ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
      (1 + monthlyRate);
  }

  const investedAmount = monthlyInvestment * months;
  const estimatedReturns = Math.max(0, totalValue - investedAmount);

  const rows: Array<Record<string, string | number>> = [];
  for (let year = 1; year <= tenureYears; year++) {
    const m = year * 12;
    const inv = monthlyInvestment * m;
    const val =
      monthlyRate === 0
        ? inv
        : monthlyInvestment *
          ((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate) *
          (1 + monthlyRate);
    const gain = Math.max(0, val - inv);
    rows.push({
      year: `Year ${year}`,
      invested: formatCurrency(inv, currencySymbol, 0),
      returns: formatCurrency(gain, currencySymbol, 0),
      totalValue: formatCurrency(val, currencySymbol, 0)
    });
  }

  const investedPct = totalValue > 0 ? (investedAmount / totalValue) * 100 : 100;
  const returnsPct = totalValue > 0 ? (estimatedReturns / totalValue) * 100 : 0;

  return {
    primaryCards: [
      {
        id: 'totalValue',
        label: 'Expected Future Value',
        value: totalValue,
        formatted: formatCurrency(totalValue, currencySymbol, 0),
        isPrimary: true,
        accent: 'cyan'
      }
    ],
    secondaryMetrics: [
      {
        id: 'investedAmount',
        label: 'Invested Amount',
        value: investedAmount,
        formatted: formatCurrency(investedAmount, currencySymbol, 0),
        accent: 'purple'
      },
      {
        id: 'estimatedReturns',
        label: 'Estimated Returns',
        value: estimatedReturns,
        formatted: formatCurrency(estimatedReturns, currencySymbol, 0),
        accent: 'pink'
      },
      {
        id: 'wealthMultiple',
        label: 'Wealth Multiplier',
        value: investedAmount > 0 ? totalValue / investedAmount : 0,
        formatted: `${formatNumber(investedAmount > 0 ? totalValue / investedAmount : 0, 2)}×`,
        accent: 'emerald'
      }
    ],
    chartBreakdown: [
      {
        label: 'Invested Amount',
        value: investedAmount,
        formatted: formatCurrency(investedAmount, currencySymbol, 0),
        percentage: investedPct,
        color: '#38bdf8'
      },
      {
        label: 'Estimated Returns',
        value: estimatedReturns,
        formatted: formatCurrency(estimatedReturns, currencySymbol, 0),
        percentage: returnsPct,
        color: '#a855f7'
      }
    ],
    scheduleTable: {
      title: 'Yearly SIP Growth Projection',
      columns: [
        { key: 'year', label: 'Year', align: 'left' },
        { key: 'invested', label: 'Total Invested', align: 'right' },
        { key: 'returns', label: 'Est. Returns', align: 'right' },
        { key: 'totalValue', label: 'Corpus Value', align: 'right' }
      ],
      rows
    },
    raw: {
      investedAmount,
      estimatedReturns,
      totalValue,
      months
    }
  };
}

export function calculateCompoundInterest(
  inputs: FormulaInputs,
  currencySymbol = '₹'
): FormulaResult {
  const principal = Math.max(0, toNumber(inputs.principal, 10000));
  const annualRate = Math.max(0, toNumber(inputs.annualRate, 10));
  const timeYears = Math.max(0.1, toNumber(inputs.timeYears, 2));
  const frequency = Math.max(1, Math.round(toNumber(inputs.frequency, 1)));

  const r = annualRate / 100;
  const totalAmount = principal * Math.pow(1 + r / frequency, frequency * timeYears);
  const compoundInterest = Math.max(0, totalAmount - principal);
  const effectiveAnnualRate = (Math.pow(1 + r / frequency, frequency) - 1) * 100;

  const wholeYears = Math.max(1, Math.ceil(timeYears));
  const rows: Array<Record<string, string | number>> = [];
  for (let y = 1; y <= wholeYears; y++) {
    const t = Math.min(y, timeYears);
    const amt = principal * Math.pow(1 + r / frequency, frequency * t);
    const interest = amt - principal;
    rows.push({
      year: t === y ? `Year ${y}` : `Year ${t}`,
      principal: formatCurrency(principal, currencySymbol, 2),
      interest: formatCurrency(interest, currencySymbol, 2),
      balance: formatCurrency(amt, currencySymbol, 2)
    });
  }

  const principalPct = totalAmount > 0 ? (principal / totalAmount) * 100 : 100;
  const interestPct = totalAmount > 0 ? (compoundInterest / totalAmount) * 100 : 0;

  return {
    primaryCards: [
      {
        id: 'totalAmount',
        label: 'Maturity Amount',
        value: totalAmount,
        formatted: formatCurrency(totalAmount, currencySymbol, 2),
        isPrimary: true,
        accent: 'cyan'
      }
    ],
    secondaryMetrics: [
      {
        id: 'principal',
        label: 'Principal',
        value: principal,
        formatted: formatCurrency(principal, currencySymbol, 2),
        accent: 'purple'
      },
      {
        id: 'compoundInterest',
        label: 'Compound Interest',
        value: compoundInterest,
        formatted: formatCurrency(compoundInterest, currencySymbol, 2),
        accent: 'pink'
      },
      {
        id: 'effectiveRate',
        label: 'Effective Annual Yield',
        value: effectiveAnnualRate,
        formatted: `${formatNumber(effectiveAnnualRate, 2)}%`,
        accent: 'emerald'
      }
    ],
    chartBreakdown: [
      {
        label: 'Principal',
        value: principal,
        formatted: formatCurrency(principal, currencySymbol, 2),
        percentage: principalPct,
        color: '#38bdf8'
      },
      {
        label: 'Compound Interest',
        value: compoundInterest,
        formatted: formatCurrency(compoundInterest, currencySymbol, 2),
        percentage: interestPct,
        color: '#f472b6'
      }
    ],
    scheduleTable: {
      title: 'Compounding Schedule',
      columns: [
        { key: 'year', label: 'Period', align: 'left' },
        { key: 'principal', label: 'Principal', align: 'right' },
        { key: 'interest', label: 'Accrued Interest', align: 'right' },
        { key: 'balance', label: 'Total Balance', align: 'right' }
      ],
      rows
    },
    raw: {
      principal,
      compoundInterest,
      totalAmount,
      effectiveAnnualRate,
      frequency
    }
  };
}

export function calculateGst(inputs: FormulaInputs, currencySymbol = '₹'): FormulaResult {
  const amount = Math.max(0, toNumber(inputs.amount, 1000));
  const gstRate = Math.max(0, toNumber(inputs.gstRate, 0));
  const mode = String(inputs.mode ?? 'add');

  let netAmount = 0;
  let gstAmount = 0;
  let grossAmount = 0;

  if (mode === 'remove') {
    grossAmount = amount;
    netAmount = amount / (1 + gstRate / 100);
    gstAmount = grossAmount - netAmount;
  } else {
    netAmount = amount;
    gstAmount = amount * (gstRate / 100);
    grossAmount = netAmount + gstAmount;
  }

  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;
  const netPct = grossAmount > 0 ? (netAmount / grossAmount) * 100 : 100;
  const gstPct = grossAmount > 0 ? (gstAmount / grossAmount) * 100 : 0;

  return {
    primaryCards: [
      {
        id: mode === 'remove' ? 'netAmount' : 'grossAmount',
        label: mode === 'remove' ? 'Net Amount (Excl. GST)' : 'Gross Total (Incl. GST)',
        value: mode === 'remove' ? netAmount : grossAmount,
        formatted: formatCurrency(mode === 'remove' ? netAmount : grossAmount, currencySymbol, 2),
        isPrimary: true,
        accent: 'cyan'
      }
    ],
    secondaryMetrics: [
      {
        id: 'netAmount',
        label: 'Net Price',
        value: netAmount,
        formatted: formatCurrency(netAmount, currencySymbol, 2),
        accent: 'purple'
      },
      {
        id: 'gstAmount',
        label: `Total GST (${gstRate}%)`,
        value: gstAmount,
        formatted: formatCurrency(gstAmount, currencySymbol, 2),
        accent: 'pink'
      },
      {
        id: 'cgst',
        label: `CGST (${gstRate / 2}%)`,
        value: cgst,
        formatted: formatCurrency(cgst, currencySymbol, 2),
        accent: 'emerald'
      },
      {
        id: 'sgst',
        label: `SGST (${gstRate / 2}%)`,
        value: sgst,
        formatted: formatCurrency(sgst, currencySymbol, 2),
        accent: 'amber'
      }
    ],
    chartBreakdown: [
      {
        label: 'Base Net Price',
        value: netAmount,
        formatted: formatCurrency(netAmount, currencySymbol, 2),
        percentage: netPct,
        color: '#38bdf8'
      },
      {
        label: 'GST Tax',
        value: gstAmount,
        formatted: formatCurrency(gstAmount, currencySymbol, 2),
        percentage: gstPct,
        color: '#a855f7'
      }
    ],
    raw: {
      netAmount,
      gstAmount,
      cgst,
      sgst,
      grossAmount,
      gstRate
    }
  };
}

export function getBmiCategory(bmi: number): {
  label: string;
  accent: 'cyan' | 'emerald' | 'amber' | 'pink';
} {
  if (bmi < 18.5) return { label: 'Underweight', accent: 'cyan' };
  if (bmi < 25) return { label: 'Normal weight', accent: 'emerald' };
  if (bmi < 30) return { label: 'Overweight', accent: 'amber' };
  return { label: 'Obese', accent: 'pink' };
}

export function calculateBmi(inputs: FormulaInputs): FormulaResult {
  const weightKg = Math.max(1, toNumber(inputs.weightKg, 70));
  const heightCm = Math.max(30, toNumber(inputs.heightCm, 175));

  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const category = getBmiCategory(bmi);

  const minHealthyKg = 18.5 * heightM * heightM;
  const maxHealthyKg = 24.9 * heightM * heightM;
  const ponderalIndex = weightKg / Math.pow(heightM, 3);
  const bmiPrime = bmi / 25;

  // Visual gauge breakdown across 15..40 BMI scale
  const clampedPosition = Math.max(0, Math.min(100, ((bmi - 12) / (40 - 12)) * 100));

  return {
    primaryCards: [
      {
        id: 'bmi',
        label: 'Body Mass Index (BMI)',
        value: bmi,
        formatted: formatNumber(bmi, 2),
        isPrimary: true,
        accent: category.accent
      }
    ],
    badgeText: `WHO Category: ${category.label}`,
    secondaryMetrics: [
      {
        id: 'minHealthyKg',
        label: 'Healthy Min Weight',
        value: minHealthyKg,
        formatted: `${formatNumber(minHealthyKg, 1)} kg`,
        accent: 'cyan'
      },
      {
        id: 'maxHealthyKg',
        label: 'Healthy Max Weight',
        value: maxHealthyKg,
        formatted: `${formatNumber(maxHealthyKg, 1)} kg`,
        accent: 'emerald'
      },
      {
        id: 'bmiPrime',
        label: 'BMI Prime',
        value: bmiPrime,
        formatted: formatNumber(bmiPrime, 2),
        accent: 'purple'
      },
      {
        id: 'ponderalIndex',
        label: 'Ponderal Index',
        value: ponderalIndex,
        formatted: `${formatNumber(ponderalIndex, 1)} kg/m³`,
        accent: 'pink'
      }
    ],
    chartBreakdown: [
      {
        label: `Current BMI (${formatNumber(bmi, 1)})`,
        value: clampedPosition,
        formatted: `${formatNumber(bmi, 2)} (${category.label})`,
        percentage: clampedPosition,
        color:
          category.accent === 'emerald'
            ? '#34d399'
            : category.accent === 'cyan'
              ? '#38bdf8'
              : category.accent === 'amber'
                ? '#fbbf24'
                : '#f472b6'
      },
      {
        label: 'Scale Remainder (to 40 BMI)',
        value: 100 - clampedPosition,
        formatted: `Healthy range: ${formatNumber(minHealthyKg, 1)}–${formatNumber(maxHealthyKg, 1)} kg`,
        percentage: 100 - clampedPosition,
        color: 'rgba(255,255,255,0.18)'
      }
    ],
    raw: {
      bmi,
      category: category.label,
      minHealthyKg,
      maxHealthyKg,
      bmiPrime,
      ponderalIndex
    }
  };
}

/**
 * Safe recursive-descent math expression evaluator for custom formula configs.
 * Supports +, -, *, /, %, ^, parentheses, identifiers, and basic Math functions.
 */
export function evaluateCustomExpression(
  expression: string,
  variables: Record<string, number>
): number {
  const tokens: Array<{ type: 'num' | 'id' | 'op' | 'paren' | 'comma'; value: string }> = [];
  let i = 0;

  while (i < expression.length) {
    const ch = expression[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expression.length && /[0-9.]/.test(expression[i])) {
        numStr += expression[i++];
      }
      tokens.push({ type: 'num', value: numStr });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let idStr = '';
      while (i < expression.length && /[a-zA-Z0-9_]/.test(expression[i])) {
        idStr += expression[i++];
      }
      tokens.push({ type: 'id', value: idStr });
      continue;
    }
    if ('+-*/%^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const factorial = (n: number): number => {
    const k = Math.max(0, Math.min(170, Math.floor(n)));
    let res = 1;
    for (let j = 2; j <= k; j++) res *= j;
    return res;
  };

  const FUNCTIONS: Record<string, (...args: number[]) => number> = {
    sqrt: Math.sqrt,
    abs: Math.abs,
    round: Math.round,
    floor: Math.floor,
    ceil: Math.ceil,
    pow: Math.pow,
    min: Math.min,
    max: Math.max,
    log: Math.log10,
    ln: Math.log,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    fact: factorial,
    nCr: (n: number, r: number) => {
      const nn = Math.floor(n);
      const rr = Math.floor(r);
      if (rr < 0 || rr > nn) return 0;
      return factorial(nn) / (factorial(rr) * factorial(nn - rr));
    },
    nPr: (n: number, r: number) => {
      const nn = Math.floor(n);
      const rr = Math.floor(r);
      if (rr < 0 || rr > nn) return 0;
      return factorial(nn) / factorial(nn - rr);
    },
    ifgt: (a: number, b: number, t: number, f: number) => (a > b ? t : f),
    ifgte: (a: number, b: number, t: number, f: number) => (a >= b ? t : f),
    ifeq: (a: number, b: number, t: number, f: number) => (a === b ? t : f)
  };

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      (peek().value === '*' || peek().value === '/' || peek().value === '%')
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') left /= right;
      else left %= right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek().value === '^') {
      consume();
      return Math.pow(base, parsePower());
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      consume();
      return Number(tok.value);
    }

    if (tok.type === 'id') {
      consume();
      if (peek()?.type === 'paren' && peek().value === '(') {
        consume();
        const args: number[] = [];
        if (peek()?.value !== ')') {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        if (consume()?.value !== ')') throw new Error('Missing closing parenthesis');
        const fn = FUNCTIONS[tok.value];
        if (!fn) throw new Error(`Unknown function "${tok.value}"`);
        return fn(...args);
      }
      if (tok.value === 'PI') return Math.PI;
      if (tok.value === 'E') return Math.E;
      return variables[tok.value] ?? 0;
    }

    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseExpression();
      if (consume()?.value !== ')') throw new Error('Missing closing parenthesis');
      return val;
    }

    throw new Error(`Unexpected token "${tok.value}"`);
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token "${tokens[pos].value}"`);
  }
  return result;
}

export function calculateStatistics(inputs: FormulaInputs): FormulaResult {
  const rawStr = String(inputs.values ?? '12, 18, 22, 18, 30, 42');
  const numbers = rawStr
    .split(/[\s,;]+/)
    .map((token) => Number(token.trim()))
    .filter((n) => tokenIsValidNumber(n));

  if (numbers.length === 0) {
    return {
      primaryCards: [
        {
          id: 'mean',
          label: 'Mean (Average)',
          value: 0,
          formatted: '0',
          isPrimary: true,
          accent: 'cyan'
        }
      ],
      secondaryMetrics: [
        { id: 'median', label: 'Median', value: 0, formatted: '0', accent: 'purple' },
        { id: 'mode', label: 'Mode', value: 0, formatted: 'None', accent: 'pink' },
        { id: 'stdDev', label: 'Std Dev (Pop)', value: 0, formatted: '0', accent: 'emerald' },
        { id: 'variance', label: 'Variance (Pop)', value: 0, formatted: '0', accent: 'amber' }
      ],
      raw: { mean: 0, median: 0, mode: 'None', stdDev: 0, variance: 0, count: 0, sum: 0 }
    };
  }

  const count = numbers.length;
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  const mean = sum / count;

  const sorted = [...numbers].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[count - 1];
  const range = max - min;
  const mid = Math.floor(count / 2);
  const median = count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  const freqMap = new Map<number, number>();
  let maxFreq = 1;
  for (const n of numbers) {
    const f = (freqMap.get(n) ?? 0) + 1;
    freqMap.set(n, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = maxFreq > 1
    ? Array.from(freqMap.entries())
        .filter(([, f]) => f === maxFreq)
        .map(([n]) => formatNumber(n, 4))
    : [];
  const modeText = modes.length > 0 ? modes.join(', ') : 'None (all unique)';

  const sqDiffSum = numbers.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0);
  const variance = sqDiffSum / count;
  const popStdDev = Math.sqrt(variance);
  const sampleVariance = count > 1 ? sqDiffSum / (count - 1) : 0;
  const sampleStdDev = count > 1 ? Math.sqrt(sampleVariance) : 0;

  return {
    primaryCards: [
      {
        id: 'mean',
        label: 'Mean (Average)',
        value: mean,
        formatted: formatNumber(mean, 4),
        isPrimary: true,
        accent: 'cyan'
      }
    ],
    secondaryMetrics: [
      { id: 'median', label: 'Median', value: median, formatted: formatNumber(median, 4), accent: 'purple' },
      { id: 'mode', label: 'Mode', value: modes.length > 0 ? Number(modes[0]) || 0 : 0, formatted: modeText, accent: 'pink' },
      { id: 'stdDev', label: 'Std Dev (Pop / Sample)', value: popStdDev, formatted: `${formatNumber(popStdDev, 4)} / ${formatNumber(sampleStdDev, 4)}`, accent: 'emerald' },
      { id: 'variance', label: 'Variance (Pop / Sample)', value: variance, formatted: `${formatNumber(variance, 4)} / ${formatNumber(sampleVariance, 4)}`, accent: 'amber' },
      { id: 'range', label: 'Min / Max / Range', value: range, formatted: `${formatNumber(min, 4)} / ${formatNumber(max, 4)} / ${formatNumber(range, 4)}`, accent: 'purple' },
      { id: 'sumCount', label: 'Sum / Count', value: sum, formatted: `${formatNumber(sum, 4)} (${count} items)`, accent: 'emerald' }
    ],
    badgeText: `${count} values analyzed`,
    raw: {
      mean,
      median,
      mode: modeText,
      stdDev: popStdDev,
      sampleStdDev,
      variance,
      sampleVariance,
      range,
      min,
      max,
      sum,
      count
    }
  };
}

function tokenIsValidNumber(n: number): boolean {
  return typeof n === 'number' && Number.isFinite(n);
}

export function evaluateFormula(config: FormulaToolConfig, inputs: FormulaInputs): FormulaResult {
  const currency = config.currencySymbol ?? '₹';

  switch (config.formula) {
    case 'emi':
      return calculateEmi(inputs, currency);
    case 'sip':
      return calculateSip(inputs, currency);
    case 'compound-interest':
      return calculateCompoundInterest(inputs, currency);
    case 'gst':
      return calculateGst(inputs, currency);
    case 'bmi':
      return calculateBmi(inputs);
    case 'statistics':
      return calculateStatistics(inputs);
    case 'custom': {
      const vars: Record<string, number> = {};
      for (const [k, v] of Object.entries(inputs)) {
        vars[k] = toNumber(v, 0);
      }
      const decimals = config.customDecimals ?? 2;
      const safeEval = (expr: string) => {
        try {
          const val = evaluateCustomExpression(expr, vars);
          return Number.isFinite(val) ? val : 0;
        } catch {
          return 0;
        }
      };
      const value = config.customExpression ? safeEval(config.customExpression) : 0;
      const formatCustomVal = (val: number, prefix?: string, unit?: string) => {
        const numStr = prefix ? formatCurrency(val, prefix, decimals).slice(prefix.length) : formatNumber(val, decimals);
        return `${prefix ?? ''}${numStr}${unit ? ` ${unit}` : ''}`;
      };

      const secondaryMetrics: FormulaMetricCard[] = (config.secondaryExpressions ?? []).map(
        (sec, idx) => {
          const secVal = safeEval(sec.expression);
          const accents: Array<NonNullable<FormulaMetricCard['accent']>> = [
            'purple',
            'pink',
            'emerald',
            'amber'
          ];
          return {
            id: sec.id,
            label: sec.label,
            value: secVal,
            formatted: formatCustomVal(secVal, sec.prefix, sec.unit),
            accent: sec.accent ?? accents[idx % accents.length]
          };
        }
      );

      const raw: Record<string, number | string> = { result: value };
      for (const sec of secondaryMetrics) {
        raw[sec.id] = sec.value;
      }

      return {
        primaryCards: [
          {
            id: 'result',
            label: config.customTitle ?? 'Result',
            value,
            formatted: formatCustomVal(value, config.customPrefix, config.customUnit),
            isPrimary: true,
            accent: 'cyan'
          }
        ],
        secondaryMetrics,
        raw
      };
    }
  }
}
