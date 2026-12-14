import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Cpu, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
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
  grayToBinary,
  hamming74Decode,
  hamming74Encode,
  RESISTOR_COLORS,
  solveKarnaughMap,
  US_GPA_POINTS,
  type CourseEntry,
  type KMapCell,
  type LogicGateName,
  type MatrixOp
} from './logic/sciCs';

export type SciCsMode =
  | 'scientific-calc'
  | 'anna-cgpa'
  | 'gpa-4-calc'
  | 'fraction-calc'
  | 'gcd-lcm'
  | 'prime-factorizer'
  | 'matrix-calc'
  | 'truth-table'
  | 'kmap-solver'
  | 'logic-gate-sim'
  | 'twos-complement'
  | 'ieee-754'
  | 'bitwise-calc'
  | 'gray-hamming'
  | 'big-o-cheatsheet'
  | 'resistor-color-code';

interface SciCsConfig {
  mode: SciCsMode;
}

export function SciCsEngine({ tool }: { tool: ToolDefinition }) {
  const config = tool.config as unknown as SciCsConfig;
  const mode = config.mode ?? 'scientific-calc';
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  // Scientific Calc
  const [sciExpr, setSciExpr] = useState('sin(30) + sqrt(144) * 2^3');
  const [angleMode, setAngleMode] = useState<'DEG' | 'RAD'>('DEG');
  const [memoryVal, setMemoryVal] = useState<number>(0);
  const [lastAns, setLastAns] = useState<number>(0);
  const [history, setHistory] = useState<Array<{ expr: string; ans: string }>>([]);

  // GPA (Anna Univ & 4.0)
  const [annaCourses, setAnnaCourses] = useState<CourseEntry[]>([
    { name: 'Mathematics III', credits: 4, grade: 'O' },
    { name: 'Data Structures', credits: 3, grade: 'A+' },
    { name: 'Digital Logic Design', credits: 3, grade: 'A' },
    { name: 'DS Lab', credits: 2, grade: 'O' }
  ]);
  const [usCourses, setUsCourses] = useState<CourseEntry[]>([
    { name: 'Calculus II', credits: 4, grade: 'A' },
    { name: 'Algorithms', credits: 3, grade: 'A-' },
    { name: 'Operating Systems', credits: 3, grade: 'B+' }
  ]);
  const [prevGpa, setPrevGpa] = useState<number>(0);
  const [prevCredits, setPrevCredits] = useState<number>(0);

  // Fraction
  const [n1, setN1] = useState(3);
  const [d1, setD1] = useState(4);
  const [fracOp, setFracOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [n2, setN2] = useState(5);
  const [d2, setD2] = useState(6);

  // GCD/LCM & Prime
  const [gcdInput, setGcdInput] = useState('24, 36, 60');
  const [primeInput, setPrimeInput] = useState(360);

  // Matrix
  const [matSize, setMatSize] = useState<2 | 3>(2);
  const [matOp, setMatOp] = useState<MatrixOp>('mul');
  const [matA, setMatA] = useState<number[][]>([
    [2, 1, 0],
    [1, 3, 2],
    [0, 1, 4]
  ]);
  const [matB, setMatB] = useState<number[][]>([
    [1, 4, 0],
    [2, 0, 1],
    [1, 3, 2]
  ]);

  // CS & Digital Logic
  const [boolExpr, setBoolExpr] = useState('(A AND B) OR (NOT C)');
  const [kmapVars, setKmapVars] = useState<2 | 3 | 4>(3);
  const [kmapCells, setKmapCells] = useState<KMapCell[]>(() => {
    const arr = Array<KMapCell>(16).fill(0);
    arr[1] = 1;
    arr[3] = 1;
    arr[5] = 1;
    arr[7] = 1;
    return arr;
  });
  const [gateName, setGateName] = useState<LogicGateName>('XOR');
  const [gateA, setGateA] = useState<0 | 1>(1);
  const [gateB, setGateB] = useState<0 | 1>(0);
  const [twosInput, setTwosInput] = useState(-42);
  const [twosBits, setTwosBits] = useState<8 | 16 | 32>(8);
  const [ieeeVal, setIeeeVal] = useState('3.14159');
  const [ieeeBits, setIeeeBits] = useState<32 | 64>(32);
  const [bitA, setBitA] = useState(42);
  const [bitB, setBitB] = useState(15);
  const [bitOp, setBitOp] = useState<'AND' | 'OR' | 'XOR' | 'LSHIFT' | 'RSHIFT'>('AND');
  const [grayTab, setGrayTab] = useState<'gray' | 'hamming'>('gray');
  const [grayInput, setGrayInput] = useState('1011');
  const [grayDir, setGrayDir] = useState<'bin2gray' | 'gray2bin'>('bin2gray');
  const [hammingData4, setHammingData4] = useState('1011');
  const [hammingRx7, setHammingRx7] = useState('0110011');
  const [bigOQuery, setBigOQuery] = useState('');

  // Resistor
  const [isFiveBand, setIsFiveBand] = useState(false);
  const [band1, setBand1] = useState('brown');
  const [band2, setBand2] = useState('black');
  const [band3, setBand3] = useState('red');
  const [band4, setBand4] = useState('gold');
  const [band5, setBand5] = useState('brown');

  useEffect(() => {
    setCopied(false);
  }, [tool.id]);

  const sciResult = useMemo(
    () => evaluateScientificExpression(sciExpr, angleMode, lastAns),
    [sciExpr, angleMode, lastAns]
  );

  const gpaResult = useMemo(() => {
    if (mode === 'anna-cgpa') return calculateGpaSummary(annaCourses, ANNA_GRADE_POINTS, prevGpa, prevCredits);
    return calculateGpaSummary(usCourses, US_GPA_POINTS, prevGpa, prevCredits);
  }, [mode, annaCourses, usCourses, prevGpa, prevCredits]);

  const fracResult = useMemo(
    () => calculateFraction(n1, d1, fracOp, n2, d2),
    [n1, d1, fracOp, n2, d2]
  );

  const gcdResult = useMemo(() => calculateGcdLcmList(gcdInput), [gcdInput]);
  const primeResult = useMemo(() => analyzePrimeAndFactors(primeInput), [primeInput]);
  const matrixResult = useMemo(() => computeMatrix(matSize, matA, matB, matOp), [matSize, matA, matB, matOp]);
  const truthResult = useMemo(() => generateTruthTable(boolExpr), [boolExpr]);
  const kmapResult = useMemo(() => solveKarnaughMap(kmapVars, kmapCells), [kmapVars, kmapCells]);
  const twosResult = useMemo(() => calculateTwosComplement(twosInput, twosBits), [twosInput, twosBits]);
  const ieeeResult = useMemo(() => convertIeee754Float(Number(ieeeVal) || 0, ieeeBits), [ieeeVal, ieeeBits]);
  const hammingEnc = useMemo(() => hamming74Encode(hammingData4), [hammingData4]);
  const hammingDec = useMemo(() => hamming74Decode(hammingRx7), [hammingRx7]);
  const resistorResult = useMemo(
    () => calculateResistorOhms(band1, band2, band3, band4, band5, isFiveBand),
    [band1, band2, band3, band4, band5, isFiveBand]
  );

  const bitwiseOutput = useMemo(() => {
    const a = Math.trunc(bitA) >>> 0;
    const b = Math.trunc(bitB) >>> 0;
    let res = 0;
    if (bitOp === 'AND') res = (a & b) >>> 0;
    else if (bitOp === 'OR') res = (a | b) >>> 0;
    else if (bitOp === 'XOR') res = (a ^ b) >>> 0;
    else if (bitOp === 'LSHIFT') res = (a << (b & 31)) >>> 0;
    else res = a >>> (b & 31);
    return {
      dec: res,
      hex: `0x${res.toString(16).toUpperCase().padStart(8, '0')}`,
      bin: res.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()
    };
  }, [bitA, bitB, bitOp]);

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      showToast('Copied result to clipboard', 'success');
    } catch {
      showToast('Clipboard unavailable', 'info');
    }
  };

  const commitSciEval = () => {
    if (!sciResult.valid) return;
    setLastAns(sciResult.value);
    setHistory((prev) => [{ expr: sciExpr, ans: sciResult.formatted }, ...prev].slice(0, 6));
  };

  const kmapRowGray = [0, 1, 3, 2];
  const kmapColGray = kmapVars === 2 ? [0, 1] : [0, 1, 3, 2];
  const kmapRowCount = kmapVars === 4 ? 4 : 2;

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 fk-icon-accent" />
            <span>SCIENTIFIC &amp; CS ENGINE · {mode.toUpperCase()}</span>
          </span>

          {mode === 'scientific-calc' && (
            <div className="flex items-center gap-2">
              <div className="glass-pill p-1 inline-flex gap-1">
                {(['DEG', 'RAD'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAngleMode(m)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      angleMode === m ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => copyText(sciResult.formatted)}
                className="fk-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
          )}
        </div>

        {/* Scientific Calculator */}
        {mode === 'scientific-calc' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <div className="glass p-4 space-y-2">
                <input
                  type="text"
                  value={sciExpr}
                  onChange={(e) => setSciExpr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitSciEval();
                    }
                  }}
                  aria-label="Scientific expression"
                  className="glass-input w-full px-4 py-3 font-mono text-base sm:text-lg font-bold"
                />
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs fk-text-muted">
                    {sciResult.valid ? `Mem: ${memoryVal} · Ans: ${lastAns}` : sciResult.error}
                  </span>
                  <span className="font-display text-2xl sm:text-3xl font-bold fk-text-accent">
                    = {sciResult.formatted}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[
                  'sin(', 'cos(', 'tan(', 'log(', 'ln(',
                  'asin(', 'acos(', 'atan(', 'sqrt(', '^',
                  '(', ')', 'PI', 'E', '!',
                  '7', '8', '9', '/', 'MC',
                  '4', '5', '6', '*', 'MR',
                  '1', '2', '3', '-', 'M+',
                  '0', '.', '%', '+', '='
                ].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      if (key === '=') commitSciEval();
                      else if (key === 'MC') setMemoryVal(0);
                      else if (key === 'MR') setSciExpr((p) => `${p}${memoryVal}`);
                      else if (key === 'M+') {
                        if (sciResult.valid) setMemoryVal((m) => Number((m + sciResult.value).toPrecision(10)));
                      } else setSciExpr((p) => `${p}${key}`);
                    }}
                    className={`min-h-[44px] text-xs sm:text-sm font-mono font-bold transition-all ${
                      key === '='
                        ? 'fk-btn-primary'
                        : 'glass-pill fk-text-primary'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSciExpr('')}
                  className="glass-pill px-4 py-2 text-xs font-semibold fk-text-primary"
                >
                  Clear Expression
                </button>
                <button
                  type="button"
                  onClick={() => setSciExpr((p) => p.slice(0, -1))}
                  className="glass-pill px-4 py-2 text-xs font-semibold fk-text-secondary"
                >
                  Backspace
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 glass p-4 space-y-3 min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                Calculation Tape
              </div>
              {history.length === 0 ? (
                <p className="text-xs fk-text-secondary">
                  Press Enter or = to log calculations to tape. Supports keyboard input and functions
                  like sin(), cos(), tan(), log(), ln(), sqrt(), abs(), fact(), and ^.
                </p>
              ) : (
                <div className="space-y-2">
                  {history.map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSciExpr(h.expr)}
                      className="glass-interactive w-full p-3 text-left font-mono text-xs flex justify-between gap-2"
                    >
                      <span className="truncate fk-text-secondary">{h.expr}</span>
                      <span className="font-bold fk-text-accent shrink-0">= {h.ans}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Anna University CGPA & 4.0 GPA Calculators */}
        {(mode === 'anna-cgpa' || mode === 'gpa-4-calc') && (() => {
          const isAnna = mode === 'anna-cgpa';
          const courses = isAnna ? annaCourses : usCourses;
          const setCourses = isAnna ? setAnnaCourses : setUsCourses;
          const gradeList = Object.keys(isAnna ? ANNA_GRADE_POINTS : US_GPA_POINTS);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="glass fk-active-surface p-4">
                  <div className="text-xs fk-text-muted">Semester GPA / SGPA</div>
                  <div className="font-display text-3xl font-bold fk-text-accent">
                    {gpaResult.sgpa.toFixed(2)}
                  </div>
                </div>
                <div className="glass p-4">
                  <div className="text-xs fk-text-muted">Cumulative CGPA</div>
                  <div className="font-display text-3xl font-bold fk-text-primary">
                    {gpaResult.cgpa.toFixed(2)}
                  </div>
                </div>
                <div className="glass p-4">
                  <div className="text-xs fk-text-muted">
                    {isAnna ? 'Approx. Percentage' : 'Total Credits'}
                  </div>
                  <div className="font-display text-3xl font-bold fk-text-primary">
                    {isAnna ? `${(gpaResult.cgpa * 10).toFixed(1)}%` : gpaResult.totalCredits}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {courses.map((course, idx) => (
                  <div
                    key={idx}
                    className="glass p-3 grid grid-cols-1 sm:grid-cols-[1fr_100px_120px_auto] gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={course.name}
                      onChange={(e) =>
                        setCourses((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c))
                        )
                      }
                      aria-label="Course name"
                      className="glass-input px-3 py-2 text-sm font-medium"
                    />
                    <input
                      type="number"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={course.credits}
                      onChange={(e) =>
                        setCourses((prev) =>
                          prev.map((c, i) =>
                            i === idx ? { ...c, credits: Number(e.target.value) || 0 } : c
                          )
                        )
                      }
                      aria-label="Credits"
                      className="glass-input px-3 py-2 text-sm font-bold"
                    />
                    <select
                      value={course.grade}
                      onChange={(e) =>
                        setCourses((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, grade: e.target.value } : c))
                        )
                      }
                      aria-label="Grade"
                      className="glass-input px-3 py-2 text-sm font-bold cursor-pointer"
                    >
                      {gradeList.map((g) => (
                        <option key={g} value={g} className="fk-select-option">
                          {g} ({(isAnna ? ANNA_GRADE_POINTS : US_GPA_POINTS)[g]})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={courses.length <= 1}
                      onClick={() => setCourses((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove course"
                      className="glass-pill p-2.5 text-rose-500 disabled:opacity-40 justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setCourses((prev) => [
                      ...prev,
                      {
                        name: `Subject ${prev.length + 1}`,
                        credits: 3,
                        grade: isAnna ? 'A+' : 'A'
                      }
                    ])
                  }
                  className="fk-btn-primary px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Subject</span>
                </button>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="fk-text-muted">Prev CGPA:</span>
                  <input
                    type="number"
                    min={0}
                    max={isAnna ? 10 : 4}
                    step={0.01}
                    value={prevGpa}
                    onChange={(e) => setPrevGpa(Number(e.target.value) || 0)}
                    className="glass-input w-20 px-2.5 py-1.5 font-bold"
                  />
                  <span className="fk-text-muted">Prev Credits:</span>
                  <input
                    type="number"
                    min={0}
                    max={250}
                    value={prevCredits}
                    onChange={(e) => setPrevCredits(Number(e.target.value) || 0)}
                    className="glass-input w-20 px-2.5 py-1.5 font-bold"
                  />
                </div>
              </div>
            </div>
          );
        })()}

        {/* Fraction Calculator */}
        {mode === 'fraction-calc' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <div className="glass p-3 flex flex-col items-center gap-1.5 w-28">
                <input
                  type="number"
                  value={n1}
                  onChange={(e) => setN1(Number(e.target.value))}
                  aria-label="First numerator"
                  className="glass-input w-full px-2 py-1.5 text-center font-bold"
                />
                <div className="w-full border-t fk-divider" />
                <input
                  type="number"
                  value={d1}
                  onChange={(e) => setD1(Number(e.target.value))}
                  aria-label="First denominator"
                  className="glass-input w-full px-2 py-1.5 text-center font-bold"
                />
              </div>

              <select
                value={fracOp}
                onChange={(e) => setFracOp(e.target.value as '+' | '-' | '*' | '/')}
                aria-label="Fraction operator"
                className="glass-input px-4 py-2.5 text-lg font-bold cursor-pointer"
              >
                <option value="+" className="fk-select-option">+</option>
                <option value="-" className="fk-select-option">−</option>
                <option value="*" className="fk-select-option">×</option>
                <option value="/" className="fk-select-option">÷</option>
              </select>

              <div className="glass p-3 flex flex-col items-center gap-1.5 w-28">
                <input
                  type="number"
                  value={n2}
                  onChange={(e) => setN2(Number(e.target.value))}
                  aria-label="Second numerator"
                  className="glass-input w-full px-2 py-1.5 text-center font-bold"
                />
                <div className="w-full border-t fk-divider" />
                <input
                  type="number"
                  value={d2}
                  onChange={(e) => setD2(Number(e.target.value))}
                  aria-label="Second denominator"
                  className="glass-input w-full px-2 py-1.5 text-center font-bold"
                />
              </div>
            </div>

            {!fracResult.valid ? (
              <div className="glass p-4 text-sm text-rose-500 text-center">{fracResult.error}</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="glass fk-active-surface p-4 text-center">
                  <div className="text-xs fk-text-muted">Simplified Fraction</div>
                  <div className="font-display text-2xl font-bold fk-text-accent">
                    {fracResult.den === 1 ? fracResult.num : `${fracResult.num}/${fracResult.den}`}
                  </div>
                </div>
                <div className="glass p-4 text-center">
                  <div className="text-xs fk-text-muted">Mixed Number</div>
                  <div className="font-display text-2xl font-bold fk-text-primary">
                    {fracResult.mixed}
                  </div>
                </div>
                <div className="glass p-4 text-center">
                  <div className="text-xs fk-text-muted">Decimal</div>
                  <div className="font-display text-2xl font-bold fk-text-primary">
                    {fracResult.decimal}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GCD / LCM */}
        {mode === 'gcd-lcm' && (
          <div className="space-y-4">
            <input
              type="text"
              value={gcdInput}
              onChange={(e) => setGcdInput(e.target.value)}
              placeholder="Enter integers separated by commas (e.g. 24, 36, 60)"
              className="glass-input w-full px-4 py-3 font-mono text-base font-bold"
            />
            {gcdResult.valid ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="glass fk-active-surface p-5">
                  <div className="text-xs fk-text-muted">GCD / HCF</div>
                  <div className="font-display text-3xl font-bold fk-text-accent">
                    {gcdResult.gcdValue.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="glass p-5">
                  <div className="text-xs fk-text-muted">LCM</div>
                  <div className="font-display text-3xl font-bold fk-text-primary">
                    {gcdResult.lcmValue.toLocaleString('en-US')}
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass p-4 text-sm text-rose-500">{gcdResult.error}</div>
            )}
          </div>
        )}

        {/* Prime Checker & Factorizer */}
        {mode === 'prime-factorizer' && (
          <div className="space-y-4">
            <input
              type="number"
              min={1}
              max={1000000000}
              value={primeInput}
              onChange={(e) => setPrimeInput(Number(e.target.value) || 1)}
              className="glass-input w-full sm:w-64 px-4 py-3 font-mono text-lg font-bold"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass fk-active-surface p-5">
                <div className="text-xs fk-text-muted">Primality Test</div>
                <div className="font-display text-2xl font-bold fk-text-accent">
                  {primeResult.isPrime ? `${primeResult.n} is PRIME` : `${primeResult.n} is Composite`}
                </div>
              </div>
              <div className="glass p-5">
                <div className="text-xs fk-text-muted">Prime Factorization</div>
                <div className="font-mono text-xl font-bold fk-text-primary">
                  {primeResult.expression}
                </div>
              </div>
            </div>
            <div className="glass p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                All Divisors ({primeResult.divisors.length})
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                {primeResult.divisors.map((d) => (
                  <span key={d} className="fk-badge-secondary px-2.5 py-1">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Matrix Calculator */}
        {mode === 'matrix-calc' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="glass-pill p-1 inline-flex gap-1">
                {([2, 3] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setMatSize(sz)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      matSize === sz ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {sz}×{sz}
                  </button>
                ))}
              </div>
              {(
                [
                  { id: 'add', label: 'A + B' },
                  { id: 'sub', label: 'A − B' },
                  { id: 'mul', label: 'A × B' },
                  { id: 'det', label: 'det(A)' },
                  { id: 'transpose', label: 'Aᵀ' },
                  { id: 'inv', label: 'A⁻¹' }
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setMatOp(op.id)}
                  className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                    matOp === op.id ? 'fk-active-surface' : 'fk-text-secondary'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass p-4 space-y-2">
                <div className="text-xs font-semibold uppercase fk-text-muted">Matrix A</div>
                <div className={`grid gap-2 ${matSize === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {Array.from({ length: matSize }).map((_, r) =>
                    Array.from({ length: matSize }).map((__, c) => (
                      <input
                        key={`a-${r}-${c}`}
                        type="number"
                        value={matA[r][c]}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setMatA((prev) =>
                            prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? val : v)) : row))
                          );
                        }}
                        className="glass-input px-2 py-2 text-center font-mono text-sm font-bold"
                      />
                    ))
                  )}
                </div>
              </div>

              {(matOp === 'add' || matOp === 'sub' || matOp === 'mul') && (
                <div className="glass p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase fk-text-muted">Matrix B</div>
                  <div className={`grid gap-2 ${matSize === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                    {Array.from({ length: matSize }).map((_, r) =>
                      Array.from({ length: matSize }).map((__, c) => (
                        <input
                          key={`b-${r}-${c}`}
                          type="number"
                          value={matB[r][c]}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setMatB((prev) =>
                              prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? val : v)) : row))
                            );
                          }}
                          className="glass-input px-2 py-2 text-center font-mono text-sm font-bold"
                        />
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="glass fk-active-surface p-5">
              <div className="text-xs font-semibold uppercase fk-text-muted mb-2">Result</div>
              {!matrixResult.valid ? (
                <p className="text-sm text-rose-500">{matrixResult.error}</p>
              ) : matrixResult.scalar !== undefined ? (
                <div className="font-mono text-3xl font-bold fk-text-accent">
                  det(A) = {matrixResult.scalar}
                </div>
              ) : (
                <div className={`grid gap-2 max-w-xs ${matSize === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {matrixResult.resultMatrix?.flatMap((row, r) =>
                    row.map((val, c) => (
                      <div key={`res-${r}-${c}`} className="glass px-3 py-2 text-center font-mono text-sm font-bold fk-text-primary">
                        {val}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Truth Table Generator */}
        {mode === 'truth-table' && (
          <div className="space-y-4">
            <input
              type="text"
              value={boolExpr}
              onChange={(e) => setBoolExpr(e.target.value)}
              placeholder="(A AND B) OR (NOT C)"
              className="glass-input w-full px-4 py-3 font-mono text-sm font-bold"
            />
            {!truthResult.valid ? (
              <div className="glass p-4 text-sm text-rose-500">{truthResult.error}</div>
            ) : (
              <>
                <div className="text-xs fk-text-secondary">
                  Minterms (Σm): <span className="font-mono font-bold fk-text-accent">({truthResult.minterms.join(', ') || 'None'})</span>
                </div>
                <div className="overflow-x-auto rounded-2xl border fk-divider">
                  <table className="w-full text-sm font-mono text-center border-collapse">
                    <thead className="border-b fk-divider bg-black/5 dark:bg-white/5">
                      <tr>
                        {truthResult.variables.map((v) => (
                          <th key={v} className="px-3 py-2.5 font-bold fk-text-primary">{v}</th>
                        ))}
                        <th className="px-3 py-2.5 font-bold fk-text-accent">OUT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y fk-divider">
                      {truthResult.rows.map((row, idx) => (
                        <tr key={idx}>
                          {row.inputs.map((b, bi) => (
                            <td key={bi} className="px-3 py-2 fk-text-secondary">{b}</td>
                          ))}
                          <td className={`px-3 py-2 font-bold ${row.output ? 'fk-text-accent' : 'fk-text-muted'}`}>
                            {row.output}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* K-Map Solver */}
        {mode === 'kmap-solver' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="glass-pill p-1 inline-flex gap-1">
                {([2, 3, 4] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setKmapVars(v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                      kmapVars === v ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {v}-Var
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setKmapCells(Array<KMapCell>(16).fill(0))}
                className="glass-pill px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Cells</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <div className="inline-block space-y-2">
                <div className="text-xs font-mono fk-text-muted">
                  Rows: {kmapVars === 4 ? 'AB' : 'A'} \ Cols: {kmapVars === 2 ? 'B' : kmapVars === 3 ? 'BC' : 'CD'} (click cells to cycle 0 → 1 → X)
                </div>
                <div className="grid gap-2" style={{ gridTemplateColumns: `auto repeat(${kmapColGray.length}, 56px)` }}>
                  <div />
                  {kmapColGray.map((c) => (
                    <div key={c} className="text-center font-mono text-xs fk-text-muted">
                      {c.toString(2).padStart(kmapVars === 2 ? 1 : 2, '0')}
                    </div>
                  ))}
                  {kmapRowGray.slice(0, kmapRowCount).map((r) => (
                    <div key={`row-${r}`} className="contents">
                      <div className="flex items-center justify-end pr-2 font-mono text-xs fk-text-muted">
                        {r.toString(2).padStart(kmapVars === 4 ? 2 : 1, '0')}
                      </div>
                      {kmapColGray.map((c) => {
                        const idx = kmapVars === 2 ? (r << 1) | c : (r << 2) | c;
                        const val = kmapCells[idx] ?? 0;
                        return (
                          <button
                            key={`cell-${idx}`}
                            type="button"
                            onClick={() =>
                              setKmapCells((prev) =>
                                prev.map((v, i) => (i === idx ? (v === 0 ? 1 : v === 1 ? 'X' : 0) : v))
                              )
                            }
                            className={`h-12 rounded-xl font-mono text-base font-bold border transition-all ${
                              val === 1
                                ? 'fk-active-surface'
                                : val === 'X'
                                  ? 'glass border-dashed fk-text-accent'
                                  : 'glass fk-text-secondary'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="glass fk-active-surface p-5">
              <div className="text-xs uppercase font-semibold fk-text-muted">Minimized SOP Expression</div>
              <div className="font-mono text-2xl font-bold fk-text-accent mt-1">
                F = {kmapResult.sop}
              </div>
            </div>
          </div>
        )}

        {/* Logic Gate Simulator */}
        {mode === 'logic-gate-sim' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {(['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGateName(g)}
                  className={`glass-pill px-4 py-1.5 font-mono text-xs font-bold ${
                    gateName === g ? 'fk-active-surface' : 'fk-text-secondary'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="glass p-6 flex flex-wrap items-center justify-around gap-6">
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setGateA((v) => (v === 1 ? 0 : 1))}
                  className={`glass-pill px-5 py-2.5 font-mono text-sm font-bold ${
                    gateA === 1 ? 'fk-active-surface' : 'fk-text-secondary'
                  }`}
                >
                  Input A = {gateA}
                </button>
                {gateName !== 'NOT' && (
                  <button
                    type="button"
                    onClick={() => setGateB((v) => (v === 1 ? 0 : 1))}
                    className={`glass-pill px-5 py-2.5 font-mono text-sm font-bold ${
                      gateB === 1 ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    Input B = {gateB}
                  </button>
                )}
              </div>

              <div className="glass px-6 py-4 font-display text-2xl font-bold fk-text-primary">
                {gateName}
              </div>

              <div className="glass fk-active-surface px-6 py-4 font-mono text-2xl font-bold fk-text-accent">
                OUT = {evaluateLogicGate(gateName, gateA, gateB)}
              </div>
            </div>
          </div>
        )}

        {/* Two's Complement */}
        {mode === 'twos-complement' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                value={twosInput}
                onChange={(e) => setTwosInput(Number(e.target.value) || 0)}
                className="glass-input w-44 px-4 py-2.5 font-mono text-base font-bold"
              />
              <div className="glass-pill p-1 inline-flex gap-1">
                {([8, 16, 32] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setTwosBits(b)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      twosBits === b ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {b}-bit
                  </button>
                ))}
              </div>
              <span className="text-xs fk-text-muted">Range: {twosResult.rangeLabel}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
              <div className="glass fk-active-surface p-4">
                <div className="text-xs font-sans fk-text-muted">Two&apos;s Complement Binary</div>
                <div className="text-sm sm:text-base font-bold fk-text-accent break-all mt-1">{twosResult.twosBinary}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">One&apos;s Complement Binary</div>
                <div className="text-sm sm:text-base font-bold fk-text-primary break-all mt-1">{twosResult.onesBinary}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Hexadecimal</div>
                <div className="text-lg font-bold fk-text-primary mt-1">{twosResult.hex}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Unsigned Interpretation</div>
                <div className="text-lg font-bold fk-text-primary mt-1">{twosResult.unsigned}</div>
              </div>
            </div>
          </div>
        )}

        {/* IEEE 754 Float Converter */}
        {mode === 'ieee-754' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={ieeeVal}
                onChange={(e) => setIeeeVal(e.target.value)}
                className="glass-input w-48 px-4 py-2.5 font-mono text-base font-bold"
              />
              <div className="glass-pill p-1 inline-flex gap-1">
                {([32, 64] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setIeeeBits(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      ieeeBits === p ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {p}-bit ({p === 32 ? 'float' : 'double'})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono">
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Sign Bit (1 bit)</div>
                <div className="text-xl font-bold fk-text-accent mt-1">{ieeeResult.signBit}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Exponent (Bias {ieeeResult.bias})</div>
                <div className="text-sm font-bold fk-text-primary break-all mt-1">
                  {ieeeResult.exponentBits} ({ieeeResult.exponentDecimal})
                </div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Hex Representation</div>
                <div className="text-sm font-bold fk-text-primary mt-1">{ieeeResult.hex}</div>
              </div>
              <div className="md:col-span-3 glass fk-active-surface p-4">
                <div className="text-xs font-sans fk-text-muted">Mantissa / Fraction Bits</div>
                <div className="text-xs sm:text-sm font-bold fk-text-primary break-all mt-1">{ieeeResult.mantissaBits}</div>
              </div>
            </div>
          </div>
        )}

        {/* Bitwise Calculator */}
        {mode === 'bitwise-calc' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                value={bitA}
                onChange={(e) => setBitA(Number(e.target.value) || 0)}
                className="glass-input w-32 px-3 py-2 font-mono font-bold"
              />
              <div className="glass-pill p-1 inline-flex flex-wrap gap-1">
                {(['AND', 'OR', 'XOR', 'LSHIFT', 'RSHIFT'] as const).map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setBitOp(op)}
                    className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                      bitOp === op ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {op === 'LSHIFT' ? '<<' : op === 'RSHIFT' ? '>>' : op}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={bitB}
                onChange={(e) => setBitB(Number(e.target.value) || 0)}
                className="glass-input w-32 px-3 py-2 font-mono font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="glass fk-active-surface p-4">
                <div className="text-xs font-sans fk-text-muted">Decimal</div>
                <div className="text-2xl font-bold fk-text-accent">{bitwiseOutput.dec}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Hexadecimal</div>
                <div className="text-xl font-bold fk-text-primary">{bitwiseOutput.hex}</div>
              </div>
              <div className="glass p-4">
                <div className="text-xs font-sans fk-text-muted">Binary</div>
                <div className="text-xs sm:text-sm font-bold fk-text-primary break-all">{bitwiseOutput.bin}</div>
              </div>
            </div>
          </div>
        )}

        {/* Gray Code & Hamming Code */}
        {mode === 'gray-hamming' && (
          <div className="space-y-4">
            <div className="glass-pill p-1 inline-flex gap-1">
              {(['gray', 'hamming'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setGrayTab(t)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
                    grayTab === t ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {t === 'gray' ? 'Binary ↔ Gray Code' : 'Hamming(7,4) Error Code'}
                </button>
              ))}
            </div>

            {grayTab === 'gray' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  <input
                    type="text"
                    value={grayInput}
                    onChange={(e) => setGrayInput(e.target.value)}
                    placeholder="e.g. 1011"
                    className="glass-input px-4 py-2.5 font-mono font-bold"
                  />
                  <div className="glass-pill p-1 inline-flex gap-1">
                    {(['bin2gray', 'gray2bin'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setGrayDir(dir)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          grayDir === dir ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                        }`}
                      >
                        {dir === 'bin2gray' ? 'Binary → Gray' : 'Gray → Binary'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="glass fk-active-surface p-4 font-mono text-2xl font-bold fk-text-accent">
                  {grayDir === 'bin2gray' ? binaryToGray(grayInput) : grayToBinary(grayInput)}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="glass p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase fk-text-muted">Encode 4-Bit Data</div>
                  <input
                    type="text"
                    maxLength={4}
                    value={hammingData4}
                    onChange={(e) => setHammingData4(e.target.value)}
                    className="glass-input w-full px-3 py-2 font-mono font-bold"
                  />
                  <div className="font-mono text-lg font-bold fk-text-accent">
                    7-bit Code: {hammingEnc.code7}
                  </div>
                  <div className="text-xs font-mono fk-text-muted">{hammingEnc.parityBits}</div>
                </div>

                <div className="glass p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase fk-text-muted">Decode &amp; Correct 7-Bit</div>
                  <input
                    type="text"
                    maxLength={7}
                    value={hammingRx7}
                    onChange={(e) => setHammingRx7(e.target.value)}
                    className="glass-input w-full px-3 py-2 font-mono font-bold"
                  />
                  <div className="font-mono text-sm font-bold fk-text-primary">
                    {hammingDec.errorPosition === 0
                      ? 'No Error Detected'
                      : `Single-bit error fixed at bit #${hammingDec.errorPosition}`}
                  </div>
                  <div className="text-xs font-mono fk-text-accent">
                    Corrected: {hammingDec.corrected7} → Data: {hammingDec.data4}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Big-O Cheat Sheet */}
        {mode === 'big-o-cheatsheet' && (
          <div className="space-y-4">
            <input
              type="text"
              value={bigOQuery}
              onChange={(e) => setBigOQuery(e.target.value)}
              placeholder="Filter algorithm or data structure..."
              className="glass-input w-full sm:w-72 px-3.5 py-2 text-sm"
            />
            <div className="overflow-x-auto rounded-2xl border fk-divider">
              <table className="w-full text-xs sm:text-sm text-left border-collapse">
                <thead className="border-b fk-divider bg-black/5 dark:bg-white/5">
                  <tr>
                    <th className="px-4 py-3 font-semibold fk-text-primary">Algorithm / DS</th>
                    <th className="px-4 py-3 font-semibold fk-text-muted">Best</th>
                    <th className="px-4 py-3 font-semibold fk-text-accent">Average</th>
                    <th className="px-4 py-3 font-semibold fk-text-secondary">Worst</th>
                    <th className="px-4 py-3 font-semibold fk-text-muted">Space</th>
                  </tr>
                </thead>
                <tbody className="divide-y fk-divider font-mono">
                  {BIG_O_CHEATSHEET.filter(
                    (e) => !bigOQuery || e.name.toLowerCase().includes(bigOQuery.toLowerCase())
                  ).map((row) => (
                    <tr key={row.name}>
                      <td className="px-4 py-2.5 font-sans font-semibold fk-text-primary">{row.name}</td>
                      <td className="px-4 py-2.5 fk-text-secondary">{row.best}</td>
                      <td className="px-4 py-2.5 font-bold fk-text-accent">{row.avg}</td>
                      <td className="px-4 py-2.5 fk-text-secondary">{row.worst}</td>
                      <td className="px-4 py-2.5 fk-text-muted">{row.space}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Resistor Colour Code Calculator */}
        {mode === 'resistor-color-code' && (
          <div className="space-y-5">
            <div className="glass-pill p-1 inline-flex gap-1">
              {[false, true].map((five) => (
                <button
                  key={String(five)}
                  type="button"
                  onClick={() => setIsFiveBand(five)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
                    isFiveBand === five ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {five ? '5-Band Precision' : '4-Band Standard'}
                </button>
              ))}
            </div>

            <div className="glass p-6 flex flex-col items-center gap-4">
              {/* Visual Resistor Graphic */}
              <div className="flex items-center w-full max-w-sm">
                <div className="h-1.5 flex-1 bg-zinc-400 dark:bg-zinc-500 rounded-l" />
                <div className="h-14 w-56 rounded-2xl bg-[#d6c29f] dark:bg-[#a8926d] border fk-divider flex items-center justify-evenly px-4">
                  {[band1, band2, ...(isFiveBand ? [band3, band4, band5] : [band3, band4])].map(
                    (bId, idx) => {
                      const c = RESISTOR_COLORS.find((x) => x.id === bId);
                      return (
                        <div
                          key={idx}
                          className="w-3.5 h-full border-x border-black/15"
                          style={{ backgroundColor: c?.hex ?? '#000' }}
                        />
                      );
                    }
                  )}
                </div>
                <div className="h-1.5 flex-1 bg-zinc-400 dark:bg-zinc-500 rounded-r" />
              </div>

              <div className="font-display text-3xl font-bold fk-text-accent">
                {resistorResult.formatted}
              </div>
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-2 ${isFiveBand ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-3`}>
              {[
                { label: '1st Digit', val: band1, set: setBand1, items: RESISTOR_COLORS.filter((c) => c.digit !== undefined) },
                { label: '2nd Digit', val: band2, set: setBand2, items: RESISTOR_COLORS.filter((c) => c.digit !== undefined) },
                ...(isFiveBand
                  ? [{ label: '3rd Digit', val: band3, set: setBand3, items: RESISTOR_COLORS.filter((c) => c.digit !== undefined) }]
                  : []),
                { label: 'Multiplier', val: isFiveBand ? band4 : band3, set: isFiveBand ? setBand4 : setBand3, items: RESISTOR_COLORS.filter((c) => c.multiplier !== undefined) },
                { label: 'Tolerance', val: isFiveBand ? band5 : band4, set: isFiveBand ? setBand5 : setBand4, items: RESISTOR_COLORS.filter((c) => c.tolerance !== undefined) }
              ].map((sel) => (
                <div key={sel.label} className="glass p-3 space-y-1">
                  <div className="text-xs font-semibold uppercase fk-text-muted">{sel.label}</div>
                  <select
                    value={sel.val}
                    onChange={(e) => sel.set(e.target.value)}
                    className="glass-input w-full px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {sel.items.map((item) => (
                      <option key={item.id} value={item.id} className="fk-select-option">
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default SciCsEngine;
