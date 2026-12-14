// Pure Scientific Math, GPA, & CS/Digital Logic Evaluators (100% client-side)

// ---- 1. Scientific Calculator ----
export function evaluateScientificExpression(
  rawExpr: string,
  angleMode: 'DEG' | 'RAD' = 'DEG',
  ans = 0
): { valid: boolean; value: number; formatted: string; error?: string } {
  const trimmed = rawExpr.trim();
  if (!trimmed) return { valid: true, value: 0, formatted: '0' };

  try {
    // Support postfix factorial n! before tokenizing
    const normalized = trimmed
      .replace(/π/g, 'PI')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/(\d+(?:\.\d+)?)\s*!/g, 'fact($1)');

    type Tok = { type: 'num' | 'id' | 'op' | 'paren' | 'comma'; value: string };
    const tokens: Tok[] = [];
    let i = 0;

    while (i < normalized.length) {
      const ch = normalized[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < normalized.length && /[0-9.eE]/.test(normalized[i])) {
          if ((normalized[i] === 'e' || normalized[i] === 'E') && /[+-]/.test(normalized[i + 1] ?? '')) {
            num += normalized[i] + normalized[i + 1];
            i += 2;
          } else {
            num += normalized[i++];
          }
        }
        if (Number.isNaN(Number(num))) throw new Error('Invalid number');
        tokens.push({ type: 'num', value: num });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let id = '';
        while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) id += normalized[i++];
        tokens.push({ type: 'id', value: id });
        continue;
      }
      if ('+-*/^%'.includes(ch)) {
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
      throw new Error(`Unexpected symbol "${ch}"`);
    }

    const toRad = (x: number) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
    const fromRad = (x: number) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);
    const factorial = (n: number): number => {
      const k = Math.round(n);
      if (k < 0 || k > 170) throw new Error('Factorial out of range (0..170)');
      let res = 1;
      for (let m = 2; m <= k; m++) res *= m;
      return res;
    };

    const FUNCS: Record<string, (...a: number[]) => number> = {
      sin: (x) => Math.sin(toRad(x)),
      cos: (x) => Math.cos(toRad(x)),
      tan: (x) => Math.tan(toRad(x)),
      asin: (x) => fromRad(Math.asin(x)),
      acos: (x) => fromRad(Math.acos(x)),
      atan: (x) => fromRad(Math.atan(x)),
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      log: Math.log10,
      log10: Math.log10,
      ln: Math.log,
      log2: Math.log2,
      sqrt: Math.sqrt,
      cbrt: Math.cbrt,
      abs: Math.abs,
      exp: Math.exp,
      floor: Math.floor,
      ceil: Math.ceil,
      round: Math.round,
      fact: factorial,
      pow: Math.pow,
      min: Math.min,
      max: Math.max
    };

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseAdd = (): number => {
      let left = parseMul();
      while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMul();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMul = (): number => {
      let left = parsePow();
      while (peek()?.type === 'op' && '*/%'.includes(peek().value)) {
        const op = consume().value;
        const right = parsePow();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left /= right;
        } else {
          left %= right;
        }
      }
      return left;
    };

    const parsePow = (): number => {
      const base = parseUnary();
      if (peek()?.type === 'op' && peek().value === '^') {
        consume();
        return Math.pow(base, parsePow());
      }
      return base;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        return op === '-' ? -parseUnary() : parseUnary();
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Incomplete expression');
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
            args.push(parseAdd());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseAdd());
            }
          }
          if (consume()?.value !== ')') throw new Error('Missing )');
          const fn = FUNCS[tok.value.toLowerCase()];
          if (!fn) throw new Error(`Unknown function "${tok.value}"`);
          return fn(...args);
        }
        const key = tok.value.toUpperCase();
        if (key === 'PI') return Math.PI;
        if (key === 'E') return Math.E;
        if (key === 'ANS') return ans;
        throw new Error(`Unknown constant "${tok.value}"`);
      }
      if (tok.type === 'paren' && tok.value === '(') {
        consume();
        const val = parseAdd();
        if (consume()?.value !== ')') throw new Error('Missing )');
        return val;
      }
      throw new Error(`Unexpected token "${tok.value}"`);
    };

    const result = parseAdd();
    if (pos < tokens.length) throw new Error(`Unexpected "${tokens[pos].value}"`);
    if (!Number.isFinite(result)) throw new Error('Result is undefined / infinite');
    const clean = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
    return { valid: true, value: clean, formatted: String(clean) };
  } catch (err) {
    return {
      valid: false,
      value: 0,
      formatted: 'Error',
      error: err instanceof Error ? err.message : 'Invalid expression'
    };
  }
}

// ---- 2. Anna University CGPA / SGPA & 4.0 GPA ----
export const ANNA_GRADE_POINTS: Record<string, number> = {
  O: 10,
  'A+': 9,
  A: 8,
  'B+': 7,
  B: 6,
  C: 5,
  'U/RA': 0
};

export const US_GPA_POINTS: Record<string, number> = {
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  F: 0.0
};

export interface CourseEntry {
  name: string;
  credits: number;
  grade: string;
}

export function calculateGpaSummary(
  courses: CourseEntry[],
  scaleMap: Record<string, number>,
  prevGpa = 0,
  prevCredits = 0
): {
  sgpa: number;
  cgpa: number;
  totalCredits: number;
  semesterCredits: number;
  totalPoints: number;
} {
  let semCredits = 0;
  let semPoints = 0;
  for (const c of courses) {
    const cr = Math.max(0, Number(c.credits) || 0);
    const pt = scaleMap[c.grade] ?? 0;
    semCredits += cr;
    semPoints += cr * pt;
  }
  const sgpa = semCredits > 0 ? semPoints / semCredits : 0;
  const pCr = Math.max(0, Number(prevCredits) || 0);
  const pGpa = Math.max(0, Number(prevGpa) || 0);
  const totalCredits = semCredits + pCr;
  const totalPoints = semPoints + pGpa * pCr;
  const cgpa = totalCredits > 0 ? totalPoints / totalCredits : sgpa;

  return {
    sgpa: Number(sgpa.toFixed(3)),
    cgpa: Number(cgpa.toFixed(3)),
    totalCredits,
    semesterCredits: semCredits,
    totalPoints: Number(totalPoints.toFixed(2))
  };
}

// ---- 3. Fraction, GCD/LCM, Prime Factorizer ----
export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function calculateFraction(
  n1: number,
  d1: number,
  op: '+' | '-' | '*' | '/',
  n2: number,
  d2: number
): { valid: boolean; num: number; den: number; mixed: string; decimal: string; error?: string } {
  if (d1 === 0 || d2 === 0) {
    return { valid: false, num: 0, den: 1, mixed: 'Undefined', decimal: '0', error: 'Denominator cannot be 0' };
  }
  let num = 0;
  let den = 1;
  if (op === '+') {
    num = n1 * d2 + n2 * d1;
    den = d1 * d2;
  } else if (op === '-') {
    num = n1 * d2 - n2 * d1;
    den = d1 * d2;
  } else if (op === '*') {
    num = n1 * n2;
    den = d1 * d2;
  } else {
    if (n2 === 0) {
      return { valid: false, num: 0, den: 1, mixed: 'Undefined', decimal: '0', error: 'Cannot divide by zero fraction' };
    }
    num = n1 * d2;
    den = d1 * n2;
  }

  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = num === 0 ? 1 : gcd(num, den);
  const sNum = num / g;
  const sDen = den / g;
  const whole = Math.trunc(sNum / sDen);
  const rem = Math.abs(sNum % sDen);
  const mixed =
    sDen === 1
      ? String(sNum)
      : whole !== 0
        ? `${whole} ${rem}/${sDen}`
        : `${sNum}/${sDen}`;

  return {
    valid: true,
    num: sNum,
    den: sDen,
    mixed,
    decimal: Number((sNum / sDen).toFixed(6)).toString()
  };
}

export function calculateGcdLcmList(raw: string): {
  valid: boolean;
  numbers: number[];
  gcdValue: number;
  lcmValue: number;
  error?: string;
} {
  const numbers = raw
    .split(/[\s,;]+/)
    .map((s) => Math.abs(Math.trunc(Number(s.trim()))))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (numbers.length < 2) {
    return { valid: false, numbers, gcdValue: 0, lcmValue: 0, error: 'Enter at least 2 positive integers.' };
  }
  const gcdValue = numbers.reduce((acc, n) => gcd(acc, n));
  const lcmValue = numbers.reduce((acc, n) => lcm(acc, n));
  return { valid: true, numbers, gcdValue, lcmValue };
}

export function analyzePrimeAndFactors(inputNum: number): {
  n: number;
  isPrime: boolean;
  factors: Array<{ prime: number; power: number }>;
  expression: string;
  divisors: number[];
} {
  const n = Math.max(1, Math.min(1_000_000_000, Math.trunc(Math.abs(inputNum) || 1)));
  if (n === 1) {
    return { n: 1, isPrime: false, factors: [], expression: '1 (Unit)', divisors: [1] };
  }

  let temp = n;
  const factors: Array<{ prime: number; power: number }> = [];
  for (let p = 2; p * p <= temp; p++) {
    if (temp % p === 0) {
      let power = 0;
      while (temp % p === 0) {
        temp /= p;
        power++;
      }
      factors.push({ prime: p, power });
    }
  }
  if (temp > 1) factors.push({ prime: temp, power: 1 });

  const isPrime = factors.length === 1 && factors[0].power === 1;
  const expression = factors
    .map((f) => (f.power > 1 ? `${f.prime}^${f.power}` : String(f.prime)))
    .join(' × ');

  // Enumerate divisors safely
  let divisors = [1];
  for (const { prime, power } of factors) {
    const next: number[] = [];
    let mul = 1;
    for (let k = 0; k <= power; k++) {
      for (const d of divisors) next.push(d * mul);
      mul *= prime;
    }
    divisors = next;
  }
  divisors.sort((a, b) => a - b);

  return { n, isPrime, factors, expression, divisors: divisors.slice(0, 128) };
}

// ---- 4. Matrix Calculator (2x2 & 3x3) ----
export type MatrixOp = 'add' | 'sub' | 'mul' | 'det' | 'transpose' | 'inv';

export function computeMatrix(
  size: 2 | 3,
  a: number[][],
  b: number[][],
  op: MatrixOp
): { valid: boolean; resultMatrix?: number[][]; scalar?: number; error?: string } {
  const val = (m: number[][], r: number, c: number) => Number(m[r]?.[c] ?? 0) || 0;

  if (op === 'add' || op === 'sub') {
    const sign = op === 'add' ? 1 : -1;
    const out = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => Number((val(a, r, c) + sign * val(b, r, c)).toFixed(4)))
    );
    return { valid: true, resultMatrix: out };
  }

  if (op === 'mul') {
    const out = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        let sum = 0;
        for (let k = 0; k < size; k++) sum += val(a, r, k) * val(b, k, c);
        return Number(sum.toFixed(4));
      })
    );
    return { valid: true, resultMatrix: out };
  }

  if (op === 'transpose') {
    const out = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => val(a, c, r))
    );
    return { valid: true, resultMatrix: out };
  }

  const det2 = (m: number[][]) => val(m, 0, 0) * val(m, 1, 1) - val(m, 0, 1) * val(m, 1, 0);
  const det3 = (m: number[][]) =>
    val(m, 0, 0) * (val(m, 1, 1) * val(m, 2, 2) - val(m, 1, 2) * val(m, 2, 1)) -
    val(m, 0, 1) * (val(m, 1, 0) * val(m, 2, 2) - val(m, 1, 2) * val(m, 2, 0)) +
    val(m, 0, 2) * (val(m, 1, 0) * val(m, 2, 1) - val(m, 1, 1) * val(m, 2, 0));

  const det = size === 2 ? det2(a) : det3(a);
  if (op === 'det') {
    return { valid: true, scalar: Number(det.toFixed(4)) };
  }

  if (Math.abs(det) < 1e-10) {
    return { valid: false, error: 'Matrix is singular (determinant = 0) and has no inverse.' };
  }

  if (size === 2) {
    return {
      valid: true,
      resultMatrix: [
        [Number((val(a, 1, 1) / det).toFixed(4)), Number((-val(a, 0, 1) / det).toFixed(4))],
        [Number((-val(a, 1, 0) / det).toFixed(4)), Number((val(a, 0, 0) / det).toFixed(4))]
      ]
    };
  }

  const adj = Array.from({ length: 3 }, (_, r) =>
    Array.from({ length: 3 }, (_, c) => {
      const subRows = [0, 1, 2].filter((rr) => rr !== c);
      const subCols = [0, 1, 2].filter((cc) => cc !== r);
      const minor =
        val(a, subRows[0], subCols[0]) * val(a, subRows[1], subCols[1]) -
        val(a, subRows[0], subCols[1]) * val(a, subRows[1], subCols[0]);
      const sign = (r + c) % 2 === 0 ? 1 : -1;
      return Number(((sign * minor) / det).toFixed(4));
    })
  );
  return { valid: true, resultMatrix: adj };
}

// ---- 5. Boolean Truth Table Generator ----
export function generateTruthTable(rawExpr: string): {
  valid: boolean;
  variables: string[];
  rows: Array<{ inputs: number[]; output: number }>;
  minterms: number[];
  error?: string;
} {
  const expr = rawExpr.trim();
  if (!expr) return { valid: false, variables: [], rows: [], minterms: [], error: 'Enter a boolean expression.' };

  try {
    // Tokenize Boolean operators and variables cleanly without splitting keywords like AND/NAND
    const opMap: Record<string, string> = {
      '<->': 'XNOR',
      '↔': 'XNOR',
      '->': 'IMPLIES',
      '→': 'IMPLIES',
      '&&': 'AND',
      '&': 'AND',
      '·': 'AND',
      '*': 'AND',
      '||': 'OR',
      '|': 'OR',
      '!': 'NOT',
      '~': 'NOT',
      '^': 'XOR',
      '⊕': 'XOR'
    };
    const matched = expr.match(/<->|↔|->|→|&&|\|\||[A-Za-z]+|[()!&|~^·*⊕01]/g) ?? [];
    const rawTokens = matched.map((tok) => {
      if (opMap[tok]) return opMap[tok];
      const upper = tok.toUpperCase();
      if (['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR', 'XNOR', 'IMPLIES', 'TRUE', 'FALSE'].includes(upper)) {
        return upper;
      }
      return tok;
    });

    const varsSet = new Set<string>();
    for (const tok of rawTokens) {
      if (/^[A-D]$/i.test(tok)) varsSet.add(tok.toUpperCase());
    }
    const variables = Array.from(varsSet).sort();
    if (variables.length === 0) {
      return { valid: false, variables: [], rows: [], minterms: [], error: 'Use variables A, B, C, or D (e.g., (A AND B) OR NOT C).' };
    }

    const evalRow = (env: Record<string, boolean>): boolean => {
      let pos = 0;
      const peek = () => rawTokens[pos];
      const consume = () => rawTokens[pos++];

      const parseIff = (): boolean => {
        let l = parseImp();
        while (peek()?.toUpperCase() === 'XNOR') {
          consume();
          l = l === parseImp();
        }
        return l;
      };
      const parseImp = (): boolean => {
        let l = parseOr();
        while (peek()?.toUpperCase() === 'IMPLIES') {
          consume();
          l = !l || parseOr();
        }
        return l;
      };
      const parseOr = (): boolean => {
        let l = parseXor();
        while (peek()?.toUpperCase() === 'OR' || peek()?.toUpperCase() === 'NOR') {
          const op = consume().toUpperCase();
          const r = parseXor();
          l = op === 'NOR' ? !(l || r) : l || r;
        }
        return l;
      };
      const parseXor = (): boolean => {
        let l = parseAnd();
        while (peek()?.toUpperCase() === 'XOR') {
          consume();
          l = l !== parseAnd();
        }
        return l;
      };
      const parseAnd = (): boolean => {
        let l = parseNot();
        while (peek()?.toUpperCase() === 'AND' || peek()?.toUpperCase() === 'NAND') {
          const op = consume().toUpperCase();
          const r = parseNot();
          l = op === 'NAND' ? !(l && r) : l && r;
        }
        return l;
      };
      const parseNot = (): boolean => {
        if (peek()?.toUpperCase() === 'NOT') {
          consume();
          return !parseNot();
        }
        return parseAtom();
      };
      const parseAtom = (): boolean => {
        const t = consume();
        if (!t) throw new Error('Unexpected end of boolean expression');
        if (t === '(') {
          const v = parseIff();
          if (consume() !== ')') throw new Error('Missing closing )');
          return v;
        }
        if (t === '1' || t.toUpperCase() === 'TRUE') return true;
        if (t === '0' || t.toUpperCase() === 'FALSE') return false;
        if (/^[A-D]$/i.test(t)) return env[t.toUpperCase()];
        throw new Error(`Invalid boolean token "${t}"`);
      };

      const res = parseIff();
      if (pos < rawTokens.length) throw new Error(`Unexpected token "${rawTokens[pos]}"`);
      return res;
    };

    const totalRows = Math.pow(2, variables.length);
    const rows: Array<{ inputs: number[]; output: number }> = [];
    const minterms: number[] = [];

    for (let r = 0; r < totalRows; r++) {
      const inputs: number[] = [];
      const env: Record<string, boolean> = {};
      for (let v = 0; v < variables.length; v++) {
        const bit = (r >> (variables.length - 1 - v)) & 1;
        inputs.push(bit);
        env[variables[v]] = bit === 1;
      }
      const out = evalRow(env) ? 1 : 0;
      if (out === 1) minterms.push(r);
      rows.push({ inputs, output: out });
    }

    return { valid: true, variables, rows, minterms };
  } catch (err) {
    return {
      valid: false,
      variables: [],
      rows: [],
      minterms: [],
      error: err instanceof Error ? err.message : 'Invalid boolean expression'
    };
  }
}

// ---- 6. K-Map Solver (2, 3, 4 Variables -> Minimized SOP via Quine-McCluskey + Petrick) ----
export type KMapCell = 0 | 1 | 'X';

export function solveKarnaughMap(numVars: 2 | 3 | 4, cellsByIndex: KMapCell[]): {
  sop: string;
  minterms: number[];
  dontCares: number[];
} {
  const vars = ['A', 'B', 'C', 'D'].slice(0, numVars);
  const minterms: number[] = [];
  const dontCares: number[] = [];
  const total = Math.pow(2, numVars);

  for (let i = 0; i < total; i++) {
    const v = cellsByIndex[i] ?? 0;
    if (v === 1) minterms.push(i);
    else if (v === 'X') dontCares.push(i);
  }

  if (minterms.length === 0) {
    return { sop: '0', minterms, dontCares };
  }
  if (minterms.length + dontCares.length === total) {
    return { sop: '1', minterms, dontCares };
  }

  type Implicant = { pattern: string; covers: Set<number>; used: boolean };
  const toBin = (n: number) => n.toString(2).padStart(numVars, '0');
  const allOnes = [...minterms, ...dontCares];

  let current: Implicant[] = allOnes.map((m) => ({
    pattern: toBin(m),
    covers: new Set([m]),
    used: false
  }));

  const primes: Implicant[] = [];
  const seenPrimes = new Set<string>();

  while (current.length > 0) {
    const nextMap = new Map<string, Implicant>();
    for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        const p1 = current[i].pattern;
        const p2 = current[j].pattern;
        let diffs = 0;
        let diffIdx = -1;
        for (let k = 0; k < numVars; k++) {
          if (p1[k] !== p2[k]) {
            diffs++;
            diffIdx = k;
          }
        }
        if (diffs === 1) {
          current[i].used = true;
          current[j].used = true;
          const merged = `${p1.slice(0, diffIdx)}-${p1.slice(diffIdx + 1)}`;
          if (!nextMap.has(merged)) {
            nextMap.set(merged, {
              pattern: merged,
              covers: new Set([...current[i].covers, ...current[j].covers]),
              used: false
            });
          }
        }
      }
    }

    for (const imp of current) {
      if (!imp.used && !seenPrimes.has(imp.pattern)) {
        seenPrimes.add(imp.pattern);
        primes.push(imp);
      }
    }
    current = Array.from(nextMap.values());
  }

  // Greedy + essential prime implicants cover for minterms
  const remaining = new Set(minterms);
  const selected: Implicant[] = [];

  // Essential prime implicants first
  for (const m of Array.from(remaining)) {
    const covering = primes.filter((p) => p.covers.has(m));
    if (covering.length === 1) {
      const essential = covering[0];
      if (!selected.includes(essential)) {
        selected.push(essential);
        for (const cov of essential.covers) remaining.delete(cov);
      }
    }
  }

  // Greedy cover for remaining minterms
  while (remaining.size > 0) {
    let best: Implicant | null = null;
    let bestCount = -1;
    for (const p of primes) {
      if (selected.includes(p)) continue;
      let hit = 0;
      for (const m of remaining) if (p.covers.has(m)) hit++;
      if (hit > bestCount) {
        bestCount = hit;
        best = p;
      }
    }
    if (!best || bestCount <= 0) break;
    selected.push(best);
    for (const cov of best.covers) remaining.delete(cov);
  }

  const patternToTerm = (pat: string): string => {
    const parts: string[] = [];
    for (let k = 0; k < numVars; k++) {
      if (pat[k] === '1') parts.push(vars[k]);
      else if (pat[k] === '0') parts.push(`${vars[k]}'`);
    }
    return parts.length > 0 ? parts.join('') : '1';
  };

  const sop = selected.map((imp) => patternToTerm(imp.pattern)).join(' + ') || '0';
  return { sop, minterms, dontCares };
}

// ---- 7. Logic Gates, Two's Complement, IEEE 754, Bitwise, Gray & Hamming ----
export type LogicGateName = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export function evaluateLogicGate(gate: LogicGateName, a: 0 | 1, b: 0 | 1): 0 | 1 {
  switch (gate) {
    case 'AND':
      return (a & b) as 0 | 1;
    case 'OR':
      return (a | b) as 0 | 1;
    case 'NOT':
      return a === 1 ? 0 : 1;
    case 'NAND':
      return (a & b) === 1 ? 0 : 1;
    case 'NOR':
      return (a | b) === 1 ? 0 : 1;
    case 'XOR':
      return (a ^ b) as 0 | 1;
    case 'XNOR':
      return (a ^ b) === 0 ? 1 : 0;
  }
}

export function calculateTwosComplement(
  rawValue: number,
  bits: 8 | 16 | 32 = 8
): {
  inRange: boolean;
  signed: number;
  unsigned: number;
  twosBinary: string;
  onesBinary: string;
  hex: string;
  rangeLabel: string;
} {
  const minVal = -Math.pow(2, bits - 1);
  const maxVal = Math.pow(2, bits - 1) - 1;
  const clamped = Math.max(minVal, Math.min(maxVal, Math.trunc(rawValue || 0)));
  const mask = bits === 32 ? 0xffffffff : (1 << bits) - 1;
  const unsigned = (clamped & mask) >>> 0;
  const twosBinary = unsigned.toString(2).padStart(bits, '0');
  const onesUnsigned = clamped < 0 ? ((Math.abs(clamped) ^ mask) >>> 0) : unsigned;
  const onesBinary = onesUnsigned.toString(2).padStart(bits, '0');
  const hex = `0x${unsigned.toString(16).toUpperCase().padStart(bits / 4, '0')}`;

  return {
    inRange: rawValue >= minVal && rawValue <= maxVal,
    signed: clamped,
    unsigned,
    twosBinary: twosBinary.replace(/(.{4})/g, '$1 ').trim(),
    onesBinary: onesBinary.replace(/(.{4})/g, '$1 ').trim(),
    hex,
    rangeLabel: `${minVal} to +${maxVal}`
  };
}

export function convertIeee754Float(
  decimalNum: number,
  precision: 32 | 64 = 32
): {
  signBit: string;
  exponentBits: string;
  mantissaBits: string;
  exponentDecimal: number;
  bias: number;
  hex: string;
  storedValue: number;
} {
  const buf = new ArrayBuffer(precision === 32 ? 4 : 8);
  const view = new DataView(buf);
  if (precision === 32) {
    view.setFloat32(0, decimalNum, false);
    const storedValue = view.getFloat32(0, false);
    const u32 = view.getUint32(0, false);
    const bin = u32.toString(2).padStart(32, '0');
    return {
      signBit: bin[0],
      exponentBits: bin.slice(1, 9),
      mantissaBits: bin.slice(9),
      exponentDecimal: parseInt(bin.slice(1, 9), 2),
      bias: 127,
      hex: `0x${u32.toString(16).toUpperCase().padStart(8, '0')}`,
      storedValue
    };
  }

  view.setFloat64(0, decimalNum, false);
  const storedValue = view.getFloat64(0, false);
  const hi = view.getUint32(0, false).toString(2).padStart(32, '0');
  const lo = view.getUint32(4, false).toString(2).padStart(32, '0');
  const bin = hi + lo;
  const hexHi = view.getUint32(0, false).toString(16).toUpperCase().padStart(8, '0');
  const hexLo = view.getUint32(4, false).toString(16).toUpperCase().padStart(8, '0');

  return {
    signBit: bin[0],
    exponentBits: bin.slice(1, 12),
    mantissaBits: bin.slice(12),
    exponentDecimal: parseInt(bin.slice(1, 12), 2),
    bias: 1023,
    hex: `0x${hexHi}${hexLo}`,
    storedValue
  };
}

export function binaryToGray(bin: string): string {
  const clean = bin.replace(/[^01]/g, '') || '0';
  let out = clean[0];
  for (let i = 1; i < clean.length; i++) {
    out += clean[i - 1] === clean[i] ? '0' : '1';
  }
  return out;
}

export function grayToBinary(gray: string): string {
  const clean = gray.replace(/[^01]/g, '') || '0';
  let out = clean[0];
  for (let i = 1; i < clean.length; i++) {
    const prev = Number(out[i - 1]);
    const g = Number(clean[i]);
    out += String(prev ^ g);
  }
  return out;
}

export function hamming74Encode(dataBits4: string): { code7: string; parityBits: string } {
  const clean = dataBits4.replace(/[^01]/g, '').padStart(4, '0').slice(-4);
  const [d1, d2, d3, d4] = Array.from(clean).map(Number);
  const p1 = d1 ^ d2 ^ d4;
  const p2 = d1 ^ d3 ^ d4;
  const p3 = d2 ^ d3 ^ d4;
  return {
    code7: `${p1}${p2}${d1}${p3}${d2}${d3}${d4}`,
    parityBits: `P1=${p1}, P2=${p2}, P3=${p3}`
  };
}

export function hamming74Decode(code7: string): {
  syndrome: number;
  errorPosition: number;
  corrected7: string;
  data4: string;
} {
  const clean = code7.replace(/[^01]/g, '').padStart(7, '0').slice(-7);
  const b = Array.from(clean).map(Number); // 1-indexed positions: b[0]=pos1 ... b[6]=pos7
  const c1 = b[0] ^ b[2] ^ b[4] ^ b[6];
  const c2 = b[1] ^ b[2] ^ b[5] ^ b[6];
  const c4 = b[3] ^ b[4] ^ b[5] ^ b[6];
  const syndrome = c4 * 4 + c2 * 2 + c1;
  const corrected = [...b];
  if (syndrome >= 1 && syndrome <= 7) {
    corrected[syndrome - 1] ^= 1;
  }
  return {
    syndrome,
    errorPosition: syndrome,
    corrected7: corrected.join(''),
    data4: `${corrected[2]}${corrected[4]}${corrected[5]}${corrected[6]}`
  };
}

// ---- 8. Big-O & Resistor Colour Code ----
export const BIG_O_CHEATSHEET = [
  { name: 'Array / Hash Table Access', best: 'O(1)', avg: 'O(1)', worst: 'O(n)', space: 'O(n)' },
  { name: 'Binary Search', best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
  { name: 'Quick Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
  { name: 'Merge Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
  { name: 'Heap Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
  { name: 'Insertion Sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  { name: 'Breadth / Depth-First Search', best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
  { name: 'Dijkstra Shortest Path (Heap)', best: 'O((V+E) log V)', avg: 'O((V+E) log V)', worst: 'O((V+E) log V)', space: 'O(V)' }
];

export const RESISTOR_COLORS: Array<{
  id: string;
  label: string;
  hex: string;
  digit?: number;
  multiplier?: number;
  tolerance?: number;
}> = [
  { id: 'black', label: 'Black', hex: '#18181b', digit: 0, multiplier: 1 },
  { id: 'brown', label: 'Brown', hex: '#78350f', digit: 1, multiplier: 10, tolerance: 1 },
  { id: 'red', label: 'Red', hex: '#dc2626', digit: 2, multiplier: 100, tolerance: 2 },
  { id: 'orange', label: 'Orange', hex: '#ea580c', digit: 3, multiplier: 1000 },
  { id: 'yellow', label: 'Yellow', hex: '#eab308', digit: 4, multiplier: 10000 },
  { id: 'green', label: 'Green', hex: '#16a34a', digit: 5, multiplier: 100000, tolerance: 0.5 },
  { id: 'blue', label: 'Blue', hex: '#2563eb', digit: 6, multiplier: 1000000, tolerance: 0.25 },
  { id: 'violet', label: 'Violet', hex: '#7c3aed', digit: 7, multiplier: 10000000, tolerance: 0.1 },
  { id: 'grey', label: 'Grey', hex: '#64748b', digit: 8, tolerance: 0.05 },
  { id: 'white', label: 'White', hex: '#f8fafc', digit: 9 },
  { id: 'gold', label: 'Gold', hex: '#ca8a04', multiplier: 0.1, tolerance: 5 },
  { id: 'silver', label: 'Silver', hex: '#94a3b8', multiplier: 0.01, tolerance: 10 }
];

export function calculateResistorOhms(
  band1: string,
  band2: string,
  band3OrMult: string,
  band4OrMult: string,
  band5Tol: string,
  isFiveBand: boolean
): { ohms: number; formatted: string; tolerancePct: number } {
  const byId = (id: string) => RESISTOR_COLORS.find((c) => c.id === id) ?? RESISTOR_COLORS[0];
  const d1 = byId(band1).digit ?? 0;
  const d2 = byId(band2).digit ?? 0;

  let base = 0;
  let mult = 1;
  let tol = 5;

  if (isFiveBand) {
    const d3 = byId(band3OrMult).digit ?? 0;
    mult = byId(band4OrMult).multiplier ?? 1;
    tol = byId(band5Tol).tolerance ?? 1;
    base = d1 * 100 + d2 * 10 + d3;
  } else {
    mult = byId(band3OrMult).multiplier ?? 1;
    tol = byId(band4OrMult).tolerance ?? 5;
    base = d1 * 10 + d2;
  }

  const ohms = base * mult;
  let formatted = `${ohms} Ω`;
  if (ohms >= 1_000_000) formatted = `${Number((ohms / 1_000_000).toFixed(3))} MΩ`;
  else if (ohms >= 1_000) formatted = `${Number((ohms / 1_000).toFixed(3))} kΩ`;
  else formatted = `${Number(ohms.toFixed(3))} Ω`;

  return { ohms, formatted: `${formatted} ±${tol}%`, tolerancePct: tol };
}
