import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Cake,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck
} from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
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
  tickPomodoroState,
  type DateUtilityMode,
  type PomodoroPhase
} from './logic/dateUtility';
import { calculateWeekAndDayInfo, checkLeapYearInfo } from './logic/extras';

interface DateUtilityConfig {
  mode: DateUtilityMode;
  defaultBirthDate?: string;
  defaultStartDate?: string;
  defaultEndDate?: string;
  defaultLength?: number;
  defaultFilter?: string;
  defaultWorkMinutes?: number;
  defaultBreakMinutes?: number;
  defaultMinutes?: number;
  defaultPreset?: 'strong' | 'pin' | 'memorable';
  defaultOperation?: 'add' | 'subtract';
  defaultAmount?: number;
  defaultUnit?: 'days' | 'weeks' | 'months' | 'years';
  defaultRandomMode?: 'number' | 'dice' | 'coin' | 'yesno' | 'picker' | 'teams';
}

interface DateUtilityEngineProps {
  tool: ToolDefinition;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DateUtilityEngine({ tool }: DateUtilityEngineProps) {
  const config = tool.config as unknown as DateUtilityConfig;
  const mode = config.mode ?? 'password-generator';

  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  // Password generator state
  const [pwPreset, setPwPreset] = useState<'strong' | 'pin' | 'memorable'>(
    config.defaultPreset ?? 'strong'
  );
  const [pwLength, setPwLength] = useState<number>(config.defaultLength ?? 16);
  const [pwUpper, setPwUpper] = useState(config.defaultPreset !== 'pin');
  const [pwLower, setPwLower] = useState(config.defaultPreset !== 'pin');
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(config.defaultPreset !== 'pin');
  const [pwNoAmbiguous, setPwNoAmbiguous] = useState(false);
  const [pwWordCount, setPwWordCount] = useState<number>(4);
  const [passphrase, setPassphrase] = useState<string>(() => generateMemorablePassphrase(4));
  const [pwResult, setPwResult] = useState(() =>
    generatePassword({
      length: config.defaultLength ?? 16,
      uppercase: config.defaultPreset !== 'pin',
      lowercase: config.defaultPreset !== 'pin',
      numbers: true,
      symbols: config.defaultPreset !== 'pin',
      excludeAmbiguous: false
    })
  );

  // Age calculator state
  const [birthDate, setBirthDate] = useState<string>(
    () => searchParams.get('dob') ?? config.defaultBirthDate ?? '1998-05-15'
  );
  const [targetDate, setTargetDate] = useState<string>(
    () => searchParams.get('ref') ?? getTodayIso()
  );

  // Date diff state
  const [startDate, setStartDate] = useState<string>(
    () => searchParams.get('start') ?? config.defaultStartDate ?? getTodayIso()
  );
  const [endDate, setEndDate] = useState<string>(
    () => searchParams.get('end') ?? config.defaultEndDate ?? '2027-01-01'
  );
  const [includeEndDate, setIncludeEndDate] = useState<boolean>(false);

  // Date math (add/subtract)
  const [baseDate, setBaseDate] = useState<string>(getTodayIso);
  const [dateOp, setDateOp] = useState<'add' | 'subtract'>(
    config.defaultOperation ?? 'add'
  );
  const [dateAmount, setDateAmount] = useState<number>(config.defaultAmount ?? 30);
  const [dateUnit, setDateUnit] = useState<'days' | 'weeks' | 'months' | 'years'>(
    config.defaultUnit ?? 'days'
  );

  // World clock state
  const [now, setNow] = useState<Date>(() => new Date());
  const [cityFilter, setCityFilter] = useState<string>(config.defaultFilter ?? '');

  // Pomodoro state
  const [pomoDurations, setPomoDurations] = useState<Record<PomodoroPhase, number>>(() => ({
    work: (config.defaultWorkMinutes ?? 25) * 60,
    'short-break': (config.defaultBreakMinutes ?? 5) * 60,
    'long-break': Math.max(10, (config.defaultBreakMinutes ?? 5) * 3) * 60
  }));
  const [pomo, setPomo] = useState(() => createPomodoroState('work', pomoDurations));

  // Countdown state
  const [countdownMins, setCountdownMins] = useState<number>(config.defaultMinutes ?? 5);
  const [countdownSec, setCountdownSec] = useState<number>((config.defaultMinutes ?? 5) * 60);
  const [countdownRunning, setCountdownRunning] = useState<boolean>(false);

  // Stopwatch state
  const [swElapsedMs, setSwElapsedMs] = useState<number>(0);
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [swLaps, setSwLaps] = useState<string[]>([]);

  // Randomizer state
  const [randomMode, setRandomMode] = useState<
    'number' | 'dice' | 'coin' | 'yesno' | 'picker' | 'teams'
  >((config.defaultRandomMode as 'number' | 'dice' | 'coin' | 'yesno' | 'picker' | 'teams') ?? 'number');
  const [randMin, setRandMin] = useState(1);
  const [randMax, setRandMax] = useState(100);
  const [randVal, setRandVal] = useState<string>(() => String(randomIntInclusive(1, 100)));
  const [namesInput, setNamesInput] = useState<string>(
    'Aarav\nDiya\nKabir\nMeera\nRohan\nSara'
  );
  const [teamCount, setTeamCount] = useState<number>(2);
  const [teamsResult, setTeamsResult] = useState<string[][]>([]);

  // Timezone Meeting Planner state
  const [plannerHourUtc, setPlannerHourUtc] = useState<number>(14);
  const [plannerDate, setPlannerDate] = useState<string>(getTodayIso);

  // Typing Speed Test state
  const TYPING_PROMPTS = [
    'The quick brown fox jumps over the lazy dog while developers ship clean software straight from the browser.',
    'Client side utilities run fast and privately without uploading personal documents or secrets across remote servers.',
    'Practice builds speed and accuracy because steady rhythm beats rushed typing errors every single time.'
  ];
  const [typingPromptIdx, setTypingPromptIdx] = useState<number>(0);
  const [typingInput, setTypingInput] = useState<string>('');
  const [typingStartMs, setTypingStartMs] = useState<number | null>(null);
  const [typingEndMs, setTypingEndMs] = useState<number | null>(null);

  // Week & Day / Leap Year state
  const [finderDate, setFinderDate] = useState<string>(getTodayIso);
  const [leapYearInput, setLeapYearInput] = useState<number>(() => new Date().getFullYear());

  // Spin the Wheel state
  const [wheelEntriesRaw, setWheelEntriesRaw] = useState<string>(
    'Pizza\nTacos\nSushi\nPasta\nBurger\nSalad'
  );
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [wheelWinner, setWheelWinner] = useState<string>('');

  // Local Notes / To-Do state
  const [localNotes, setLocalNotes] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem('forgekit_local_notes') ?? '';
    } catch {
      return '';
    }
  });
  const [todoDraft, setTodoDraft] = useState<string>('');
  const [todos, setTodos] = useState<Array<{ id: string; text: string; done: boolean }>>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('forgekit_local_todos');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setCityFilter(config.defaultFilter ?? '');
    setDateOp(config.defaultOperation ?? 'add');
    setDateAmount(config.defaultAmount ?? 30);
    setDateUnit(config.defaultUnit ?? 'days');
    setRandomMode(config.defaultRandomMode ?? 'number');
    const initialDurations: Record<PomodoroPhase, number> = {
      work: (config.defaultWorkMinutes ?? 25) * 60,
      'short-break': (config.defaultBreakMinutes ?? 5) * 60,
      'long-break': Math.max(10, (config.defaultBreakMinutes ?? 5) * 3) * 60
    };
    setPomoDurations(initialDurations);
    setPomo(createPomodoroState('work', initialDurations));
    const mins = config.defaultMinutes ?? 5;
    setCountdownMins(mins);
    setCountdownSec(mins * 60);
    setCountdownRunning(false);
    setSwRunning(false);
    setSwElapsedMs(0);
    setSwLaps([]);

    const preset = config.defaultPreset ?? 'strong';
    setPwPreset(preset);
    if (preset === 'pin') {
      const len = config.defaultLength ?? 6;
      setPwLength(len);
      setPwUpper(false);
      setPwLower(false);
      setPwNumbers(true);
      setPwSymbols(false);
      setPwResult(
        generatePassword({
          length: len,
          uppercase: false,
          lowercase: false,
          numbers: true,
          symbols: false
        })
      );
    } else if (preset === 'memorable') {
      setPassphrase(generateMemorablePassphrase(4));
    } else {
      const len = config.defaultLength ?? 16;
      setPwLength(len);
      setPwUpper(true);
      setPwLower(true);
      setPwNumbers(true);
      setPwSymbols(true);
      setPwResult(
        generatePassword({
          length: len,
          uppercase: true,
          lowercase: true,
          numbers: true,
          symbols: true
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  useEffect(() => {
    if (mode !== 'world-clock') return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'pomodoro-timer' || !pomo.running) return;
    const id = window.setInterval(() => {
      setPomo((prev) => tickPomodoroState(prev, pomoDurations));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, pomo.running, pomoDurations]);

  useEffect(() => {
    if (mode !== 'countdown' || !countdownRunning) return;
    const id = window.setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          setCountdownRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, countdownRunning]);

  useEffect(() => {
    if (mode !== 'stopwatch' || !swRunning) return;
    const start = Date.now() - swElapsedMs;
    const id = window.setInterval(() => {
      setSwElapsedMs(Date.now() - start);
    }, 50);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, swRunning]);

  const regeneratePassword = (
    overrides?: Partial<{
      length: number;
      uppercase: boolean;
      lowercase: boolean;
      numbers: boolean;
      symbols: boolean;
      excludeAmbiguous: boolean;
    }>
  ) => {
    if (pwPreset === 'memorable') {
      setPassphrase(generateMemorablePassphrase(pwWordCount));
      return;
    }
    setPwResult(
      generatePassword({
        length: overrides?.length ?? pwLength,
        uppercase: overrides?.uppercase ?? pwUpper,
        lowercase: overrides?.lowercase ?? pwLower,
        numbers: overrides?.numbers ?? pwNumbers,
        symbols: overrides?.symbols ?? pwSymbols,
        excludeAmbiguous: overrides?.excludeAmbiguous ?? pwNoAmbiguous
      })
    );
  };

  const ageResult = useMemo(() => {
    if (mode !== 'age-calculator') return null;
    return calculateAge(birthDate, targetDate);
  }, [mode, birthDate, targetDate]);

    const diffResult = useMemo(() => {
    if (mode !== 'date-diff') return null;
    return calculateDateDiff(startDate, endDate, includeEndDate);
  }, [mode, startDate, endDate, includeEndDate]);

  const weekInfo = useMemo(() => {
    if (mode !== 'week-day-finder') return null;
    return calculateWeekAndDayInfo(finderDate);
  }, [mode, finderDate]);

  const leapInfo = useMemo(() => {
    if (mode !== 'leap-year-checker') return null;
    return checkLeapYearInfo(leapYearInput);
  }, [mode, leapYearInput]);

  useEffect(() => {
    if (mode !== 'local-notes-todo' || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('forgekit_local_notes', localNotes);
    } catch {
      // ignore storage quota errors
    }
  }, [mode, localNotes]);

  useEffect(() => {
    if (mode !== 'local-notes-todo' || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('forgekit_local_todos', JSON.stringify(todos));
    } catch {
      // ignore storage quota errors
    }
  }, [mode, todos]);

  const dateMathResult = useMemo(() => {
    if (mode !== 'date-math') return null;
    return addSubtractDate(baseDate, dateAmount, dateUnit, dateOp);
  }, [mode, baseDate, dateAmount, dateUnit, dateOp]);

  const filteredCities = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    if (!q) return DEFAULT_WORLD_CLOCK_CITIES;
    return DEFAULT_WORLD_CLOCK_CITIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.timeZone.toLowerCase().includes(q)
    );
  }, [cityFilter]);

  const copyValue = async (text: string, id = 'main', label = 'Value') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1400);
      showToast(`${label} copied to clipboard`, 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const handleShareUrl = async () => {
    const params = new URLSearchParams();
    if (mode === 'age-calculator') {
      params.set('dob', birthDate);
      params.set('ref', targetDate);
    } else if (mode === 'date-diff') {
      params.set('start', startDate);
      params.set('end', endDate);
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

  const pomoTotal = pomoDurations[pomo.phase];
  const pomoProgress = ((pomoTotal - pomo.secondsLeft) / pomoTotal) * 100;

  const formatStopwatch = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  };

  const runRandomAction = () => {
    if (randomMode === 'dice') {
      const d1 = randomIntInclusive(1, 6);
      const d2 = randomIntInclusive(1, 6);
      setRandVal(`${d1} & ${d2} (Total: ${d1 + d2})`);
    } else if (randomMode === 'coin') {
      setRandVal(randomIntInclusive(0, 1) === 0 ? 'Heads' : 'Tails');
    } else if (randomMode === 'yesno') {
      setRandVal(randomIntInclusive(0, 1) === 0 ? 'Yes' : 'No');
    } else if (randomMode === 'picker') {
      const names = namesInput
        .split(/\r?\n|,/)
        .map((n) => n.trim())
        .filter(Boolean);
      const chosen = names.length > 0 ? pickRandomItems(names, 1)[0] : 'Add names first';
      setRandVal(chosen);
    } else if (randomMode === 'teams') {
      const names = namesInput
        .split(/\r?\n|,/)
        .map((n) => n.trim())
        .filter(Boolean);
      const split = names.length > 0 ? splitIntoTeams(names, teamCount) : [];
      setTeamsResult(split);
      setRandVal(`${split.length} teams generated`);
    } else {
      setRandVal(String(randomIntInclusive(randMin, randMax)));
    }
  };

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 fk-icon-accent" />
            <span>UTILITY ENGINE · {mode.toUpperCase()}</span>
          </span>

          {(mode === 'age-calculator' || mode === 'date-diff') && (
            <button
              type="button"
              onClick={handleShareUrl}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-primary"
            >
              <Share2 className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Share URL</span>
            </button>
          )}
        </div>

        {/* Password Generator */}
        {mode === 'password-generator' && (
          <div className="space-y-5">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(
                [
                  { id: 'strong', label: 'Strong Password' },
                  { id: 'pin', label: 'Numeric PIN' },
                  { id: 'memorable', label: 'Memorable Passphrase' }
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPwPreset(p.id);
                    if (p.id === 'pin') {
                      setPwUpper(false);
                      setPwLower(false);
                      setPwNumbers(true);
                      setPwSymbols(false);
                      setPwResult(
                        generatePassword({
                          length: Math.min(12, pwLength),
                          uppercase: false,
                          lowercase: false,
                          numbers: true,
                          symbols: false
                        })
                      );
                    } else if (p.id === 'memorable') {
                      setPassphrase(generateMemorablePassphrase(pwWordCount));
                    } else {
                      setPwUpper(true);
                      setPwLower(true);
                      setPwNumbers(true);
                      setPwSymbols(true);
                      setPwResult(
                        generatePassword({
                          length: Math.max(12, pwLength),
                          uppercase: true,
                          lowercase: true,
                          numbers: true,
                          symbols: true
                        })
                      );
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    pwPreset === p.id ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="glass p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="glass-pill fk-active-surface px-3 py-0.5 text-xs font-semibold inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 fk-icon-accent" />
                    <span>
                      {pwPreset === 'memorable'
                        ? 'Memorable Passphrase'
                        : `Strength: ${pwResult.strength}`}
                    </span>
                  </span>
                  {pwPreset !== 'memorable' && (
                    <span className="fk-badge-secondary px-3 py-0.5 rounded-full text-xs font-medium">
                      {pwResult.entropyBits} bits entropy
                    </span>
                  )}
                </div>
                <div className="font-mono text-lg sm:text-2xl font-bold fk-text-primary break-all select-all">
                  {pwPreset === 'memorable' ? passphrase : pwResult.password}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => regeneratePassword()}
                  className="glass-pill px-4 py-2.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-primary"
                >
                  <RefreshCw className="w-4 h-4 fk-icon-accent" />
                  <span>Regenerate</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyValue(
                      pwPreset === 'memorable' ? passphrase : pwResult.password,
                      'pw',
                      'Password'
                    )
                  }
                  className="fk-btn-primary px-4 py-2.5 inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  {copiedId === 'pw' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedId === 'pw' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {pwPreset === 'memorable' ? (
              <div className="glass p-4 flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Words: <span className="fk-text-primary">{pwWordCount}</span>
                </span>
                <input
                  type="range"
                  min={3}
                  max={8}
                  value={pwWordCount}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setPwWordCount(next);
                    setPassphrase(generateMemorablePassphrase(next));
                  }}
                  className="flex-1 max-w-md cursor-pointer"
                />
              </div>
            ) : (
              <div className="glass p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="fk-pw-len"
                    className="text-xs font-semibold uppercase tracking-wider fk-text-muted"
                  >
                    Length: <span className="fk-text-primary">{pwLength}</span>
                  </label>
                  <input
                    id="fk-pw-len"
                    type="range"
                    min={4}
                    max={64}
                    value={pwLength}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setPwLength(next);
                      regeneratePassword({ length: next });
                    }}
                    className="flex-1 max-w-md cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: 'Uppercase (A-Z)',
                      active: pwUpper,
                      toggle: () => {
                        const next = !pwUpper;
                        setPwUpper(next);
                        regeneratePassword({ uppercase: next });
                      }
                    },
                    {
                      label: 'Lowercase (a-z)',
                      active: pwLower,
                      toggle: () => {
                        const next = !pwLower;
                        setPwLower(next);
                        regeneratePassword({ lowercase: next });
                      }
                    },
                    {
                      label: 'Numbers (0-9)',
                      active: pwNumbers,
                      toggle: () => {
                        const next = !pwNumbers;
                        setPwNumbers(next);
                        regeneratePassword({ numbers: next });
                      }
                    },
                    {
                      label: 'Symbols (!@#$)',
                      active: pwSymbols,
                      toggle: () => {
                        const next = !pwSymbols;
                        setPwSymbols(next);
                        regeneratePassword({ symbols: next });
                      }
                    },
                    {
                      label: 'Exclude Ambiguous',
                      active: pwNoAmbiguous,
                      toggle: () => {
                        const next = !pwNoAmbiguous;
                        setPwNoAmbiguous(next);
                        regeneratePassword({ excludeAmbiguous: next });
                      }
                    }
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      aria-pressed={item.active}
                      className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                        item.active
                          ? 'fk-active-surface'
                          : 'fk-text-secondary'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Age Calculator */}
        {mode === 'age-calculator' && ageResult && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass p-4 space-y-2">
                <label
                  htmlFor="fk-dob"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                >
                  Date of Birth
                </label>
                <input
                  id="fk-dob"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="glass-input w-full px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              <div className="glass p-4 space-y-2">
                <label
                  htmlFor="fk-age-ref"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                >
                  Age at Date
                </label>
                <input
                  id="fk-age-ref"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="glass-input w-full px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
            </div>

            {!ageResult.valid ? (
              <div className="glass p-4 text-sm text-rose-600 dark:text-rose-400">
                {ageResult.error}
              </div>
            ) : (
              <>
                <div className="glass fk-active-surface p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                      Exact Age
                    </div>
                    <div className="font-display text-2xl sm:text-4xl font-bold fk-text-primary">
                      {ageResult.years} years, {ageResult.months} months, {ageResult.days} days
                    </div>
                  </div>
                  <div className="fk-badge-secondary px-4 py-2 rounded-full inline-flex items-center gap-2 text-xs font-semibold">
                    <Cake className="w-4 h-4 fk-icon-accent" />
                    <span>
                      {ageResult.isBirthdayToday
                        ? 'Happy Birthday Today!'
                        : `${ageResult.nextBirthdayDays} days until next birthday`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="glass p-4">
                    <div className="text-xs fk-text-muted">Total Days</div>
                    <div className="font-display text-xl font-bold fk-text-accent">
                      {ageResult.totalDays.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="glass p-4">
                    <div className="text-xs fk-text-muted">Total Weeks</div>
                    <div className="font-display text-xl font-bold fk-text-primary">
                      {ageResult.totalWeeks.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="glass p-4">
                    <div className="text-xs fk-text-muted">Total Hours</div>
                    <div className="font-display text-xl font-bold fk-text-primary">
                      {ageResult.totalHours.toLocaleString('en-US')}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Date Difference Calculator */}
        {mode === 'date-diff' && diffResult && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center">
              <div className="glass p-4 space-y-2">
                <label
                  htmlFor="fk-diff-start"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                >
                  Start Date
                </label>
                <input
                  id="fk-diff-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="glass-input w-full px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setStartDate(endDate);
                  setEndDate(startDate);
                }}
                aria-label="Swap dates"
                className="glass-pill w-11 h-11 mx-auto flex items-center justify-center"
              >
                <ArrowLeftRight className="w-4 h-4 fk-icon-accent" />
              </button>

              <div className="glass p-4 space-y-2">
                <label
                  htmlFor="fk-diff-end"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                >
                  End Date
                </label>
                <input
                  id="fk-diff-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="glass-input w-full px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIncludeEndDate((p) => !p)}
                aria-pressed={includeEndDate}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                  includeEndDate ? 'fk-active-surface' : 'fk-text-secondary'
                }`}
              >
                Include End Date (+1 day): {includeEndDate ? 'On' : 'Off'}
              </button>
            </div>

            {diffResult.valid && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="glass fk-active-surface p-4">
                  <div className="text-xs fk-text-muted">Total Days</div>
                  <div className="font-display text-2xl font-bold fk-text-accent">
                    {diffResult.totalDays.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="glass p-4">
                  <div className="text-xs fk-text-muted">Weeks + Days</div>
                  <div className="font-display text-2xl font-bold fk-text-primary">
                    {diffResult.weeks}w {diffResult.remainingDays}d
                  </div>
                </div>
                <div className="glass p-4">
                  <div className="text-xs fk-text-muted">Business Days</div>
                  <div className="font-display text-2xl font-bold fk-text-primary">
                    {diffResult.businessDays.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="glass p-4">
                  <div className="text-xs fk-text-muted">Weekend Days</div>
                  <div className="font-display text-2xl font-bold fk-text-primary">
                    {diffResult.weekendDays.toLocaleString('en-US')}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Date Math (Add / Subtract Days, Weeks, Months, Years) */}
        {mode === 'date-math' && dateMathResult && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="glass p-3.5 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Start Date
                </span>
                <input
                  type="date"
                  value={baseDate}
                  onChange={(e) => setBaseDate(e.target.value)}
                  className="glass-input w-full px-3 py-2 text-sm font-semibold"
                />
              </div>

              <div className="glass p-3.5 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Operation
                </span>
                <div className="glass-pill p-1 grid grid-cols-2 gap-1">
                  {(['add', 'subtract'] as const).map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setDateOp(op)}
                      className={`py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                        dateOp === op ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass p-3.5 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Amount
                </span>
                <input
                  type="number"
                  min={0}
                  value={dateAmount}
                  onChange={(e) => setDateAmount(Number(e.target.value) || 0)}
                  className="glass-input w-full px-3 py-2 text-sm font-bold"
                />
              </div>

              <div className="glass p-3.5 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Unit
                </span>
                <select
                  value={dateUnit}
                  onChange={(e) =>
                    setDateUnit(e.target.value as 'days' | 'weeks' | 'months' | 'years')
                  }
                  className="glass-input w-full px-3 py-2 text-sm font-semibold cursor-pointer"
                >
                  <option value="days" className="fk-select-option">
                    Days
                  </option>
                  <option value="weeks" className="fk-select-option">
                    Weeks
                  </option>
                  <option value="months" className="fk-select-option">
                    Months
                  </option>
                  <option value="years" className="fk-select-option">
                    Years
                  </option>
                </select>
              </div>
            </div>

            {dateMathResult.valid && (
              <div className="glass fk-active-surface p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                    Resulting Date
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold fk-text-primary">
                    {dateMathResult.weekday}, {dateMathResult.formatted}
                  </div>
                </div>
                <span className="glass-pill px-3.5 py-1.5 font-mono text-sm font-bold fk-text-primary">
                  {dateMathResult.isoDate}
                </span>
              </div>
            )}
          </div>
        )}

        {/* World Clock */}
        {mode === 'world-clock' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-medium fk-text-primary">
                <CalendarDays className="w-4 h-4 fk-icon-accent" />
                <span>Local: {now.toLocaleTimeString()}</span>
              </div>
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="Filter city or timezone..."
                className="glass-input px-3.5 py-2 text-sm w-full sm:w-64"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredCities.map((city) => {
                const formatted = formatWorldClock(now, city.timeZone);
                return (
                  <button
                    key={city.timeZone}
                    type="button"
                    onClick={() =>
                      copyValue(
                        `${city.label}: ${formatted.time} (${formatted.date}, ${formatted.tzName})`,
                        city.timeZone,
                        city.label
                      )
                    }
                    className="glass-interactive p-4 text-left space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-base fk-text-primary">
                        {city.label}
                      </span>
                      <span className="fk-badge-secondary px-2 py-0.5 rounded-full text-[11px] font-semibold">
                        {formatted.tzName}
                      </span>
                    </div>
                    <div className="font-mono text-2xl font-bold fk-text-primary">
                      {formatted.time}
                    </div>
                    <div className="text-xs fk-text-muted">
                      {formatted.weekday}, {formatted.date}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pomodoro & Countdown Focus Timer */}
        {mode === 'pomodoro-timer' && (
          <div className="flex flex-col items-center text-center space-y-5 py-2">
            {/* Timer Duration Presets */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { label: 'Classic 25/5', work: 25, brk: 5 },
                { label: 'Deep Work 50/10', work: 50, brk: 10 },
                { label: '15m Standup', work: 15, brk: 5 },
                { label: '5m Quick Break', work: 5, brk: 1 }
              ].map((preset) => {
                const isSelected = Math.round(pomoDurations.work / 60) === preset.work;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const nextDurations: Record<PomodoroPhase, number> = {
                        work: preset.work * 60,
                        'short-break': preset.brk * 60,
                        'long-break': Math.max(10, preset.brk * 3) * 60
                      };
                      setPomoDurations(nextDurations);
                      setPomo((prev) => ({
                        ...createPomodoroState('work', nextDurations),
                        completedSessions: prev.completedSessions
                      }));
                    }}
                    className={`glass-pill px-3 py-1.5 text-xs font-semibold ${
                      isSelected ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="glass-pill p-1 inline-flex flex-wrap justify-center items-center gap-1">
              {(
                [
                  { id: 'work', label: `Focus (${Math.round(pomoDurations.work / 60)}m)` },
                  {
                    id: 'short-break',
                    label: `Short Break (${Math.round(pomoDurations['short-break'] / 60)}m)`
                  },
                  {
                    id: 'long-break',
                    label: `Long Break (${Math.round(pomoDurations['long-break'] / 60)}m)`
                  }
                ] as Array<{ id: PomodoroPhase; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setPomo((prev) => ({
                      ...createPomodoroState(item.id, pomoDurations),
                      completedSessions: prev.completedSessions
                    }))
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    pomo.phase === item.id
                      ? 'fk-active-surface'
                      : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-52 h-52 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="var(--fk-divider)"
                  strokeWidth="8"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="var(--fk-accent)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={
                    2 * Math.PI * 52 * (1 - Math.max(0, Math.min(100, pomoProgress)) / 100)
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold fk-text-primary">
                  {formatTimerSeconds(pomo.secondsLeft)}
                </span>
                <span className="text-xs font-medium fk-text-muted mt-1">
                  {pomo.completedSessions} sessions done
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPomo((prev) => ({ ...prev, running: !prev.running }))}
                className="fk-btn-primary px-6 py-2.5 inline-flex items-center gap-2 text-sm font-semibold"
              >
                {pomo.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{pomo.running ? 'Pause' : 'Start'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setPomo((prev) => ({
                    ...createPomodoroState(prev.phase, pomoDurations),
                    completedSessions: prev.completedSessions
                  }))
                }
                className="glass-pill px-5 py-2.5 inline-flex items-center gap-2 text-sm font-medium fk-text-primary"
              >
                <RotateCcw className="w-4 h-4 fk-text-muted" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* Countdown Timer */}
        {mode === 'countdown' && (
          <div className="flex flex-col items-center space-y-5 py-2">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold uppercase tracking-wider fk-text-muted">Minutes</label>
              <input
                type="number"
                min={1}
                max={240}
                value={countdownMins}
                onChange={(e) => {
                  const m = Math.max(1, Math.min(240, Number(e.target.value) || 1));
                  setCountdownMins(m);
                  setCountdownRunning(false);
                  setCountdownSec(m * 60);
                }}
                className="glass-input w-24 px-3 py-2 text-sm font-bold"
              />
            </div>

            <div className="glass fk-active-surface px-5 sm:px-10 py-6 sm:py-8 max-w-full text-center font-mono text-4xl sm:text-5xl font-bold fk-text-primary">
              {formatTimerSeconds(countdownSec)}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCountdownRunning((r) => !r)}
                className="fk-btn-primary px-6 py-2.5 inline-flex items-center gap-2 text-sm font-semibold"
              >
                {countdownRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{countdownRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCountdownRunning(false);
                  setCountdownSec(countdownMins * 60);
                }}
                className="glass-pill px-5 py-2.5 inline-flex items-center gap-2 text-sm font-medium fk-text-primary"
              >
                <RotateCcw className="w-4 h-4 fk-text-muted" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* Stopwatch */}
        {mode === 'stopwatch' && (
          <div className="flex flex-col items-center space-y-5 py-2">
            <div className="glass fk-active-surface px-5 sm:px-10 py-6 sm:py-8 max-w-full text-center font-mono text-3xl sm:text-5xl font-bold fk-text-primary">
              {formatStopwatch(swElapsedMs)}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="fk-btn-primary px-6 py-2.5 inline-flex items-center gap-2 text-sm font-semibold"
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{swRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={swElapsedMs === 0}
                onClick={() => setSwLaps((prev) => [formatStopwatch(swElapsedMs), ...prev])}
                className="glass-pill px-5 py-2.5 text-sm font-semibold fk-text-primary disabled:opacity-40"
              >
                Lap
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwElapsedMs(0);
                  setSwLaps([]);
                }}
                className="glass-pill px-5 py-2.5 inline-flex items-center gap-2 text-sm font-medium fk-text-primary"
              >
                <RotateCcw className="w-4 h-4 fk-text-muted" />
                <span>Reset</span>
              </button>
            </div>
            {swLaps.length > 0 && (
              <div className="w-full max-w-sm glass p-4 space-y-1.5">
                {swLaps.map((lap, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between font-mono text-xs sm:text-sm fk-text-primary"
                  >
                    <span className="fk-text-muted">Lap #{swLaps.length - idx}</span>
                    <span className="font-bold">{lap}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Randomizer (Number, Dice, Coin, Yes/No, Name Picker, Team Splitter) */}
        {mode === 'randomizer' && (
          <div className="space-y-4">
            <div className="glass-pill p-1 inline-flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'number', label: 'Random Number' },
                  { id: 'dice', label: 'Dice Roller (2d6)' },
                  { id: 'coin', label: 'Coin Flip' },
                  { id: 'yesno', label: 'Yes / No' },
                  { id: 'picker', label: 'Name Picker' },
                  { id: 'teams', label: 'Team Splitter' }
                ] as const
              ).map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => setRandomMode(rm.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    randomMode === rm.id ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {rm.label}
                </button>
              ))}
            </div>

            {randomMode === 'number' && (
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  value={randMin}
                  onChange={(e) => setRandMin(Number(e.target.value))}
                  className="glass-input w-28 px-3 py-2 text-sm font-bold"
                />
                <span className="text-sm font-semibold fk-text-secondary">to</span>
                <input
                  type="number"
                  value={randMax}
                  onChange={(e) => setRandMax(Number(e.target.value))}
                  className="glass-input w-28 px-3 py-2 text-sm font-bold"
                />
              </div>
            )}

            {(randomMode === 'picker' || randomMode === 'teams') && (
              <div className="space-y-3">
                <textarea
                  rows={4}
                  value={namesInput}
                  onChange={(e) => setNamesInput(e.target.value)}
                  placeholder="Enter names (one per line or comma-separated)..."
                  className="glass-input w-full p-3.5 text-sm"
                />
                {randomMode === 'teams' && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">Teams</span>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={teamCount}
                      onChange={(e) => setTeamCount(Number(e.target.value) || 2)}
                      className="glass-input w-20 px-3 py-1.5 text-sm font-bold"
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={runRandomAction}
              className="fk-btn-primary px-6 py-2.5 text-sm font-semibold"
            >
              {randomMode === 'dice'
                ? 'Roll Dice'
                : randomMode === 'coin'
                  ? 'Flip Coin'
                  : randomMode === 'yesno'
                    ? 'Decide Yes / No'
                    : randomMode === 'picker'
                      ? 'Pick Random Name'
                      : randomMode === 'teams'
                        ? 'Split Teams'
                        : 'Generate Number'}
            </button>

            <div className="glass p-6 font-display text-3xl font-bold fk-text-accent">
              {randVal}
            </div>

            {randomMode === 'teams' && teamsResult.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {teamsResult.map((team, idx) => (
                  <div key={idx} className="glass p-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider fk-text-accent">
                      Team {idx + 1}
                    </div>
                    <div className="text-sm font-medium fk-text-primary">{team.join(', ')}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timezone Meeting Planner */}
        {mode === 'timezone-planner' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="glass p-4 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Reference Date
                </span>
                <input
                  type="date"
                  value={plannerDate}
                  onChange={(e) => setPlannerDate(e.target.value)}
                  className="glass-input w-full px-3 py-2 text-sm font-semibold"
                />
              </label>
              <label className="glass p-4 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  UTC Hour ({String(Math.floor(plannerHourUtc)).padStart(2, '0')}:
                  {plannerHourUtc % 1 === 0.5 ? '30' : '00'} UTC)
                </span>
                <input
                  type="range"
                  min={0}
                  max={23.5}
                  step={0.5}
                  value={plannerHourUtc}
                  onChange={(e) => setPlannerHourUtc(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DEFAULT_WORLD_CLOCK_CITIES.map((city) => {
                const wholeH = Math.floor(plannerHourUtc);
                const mins = plannerHourUtc % 1 === 0.5 ? 30 : 0;
                const ref = new Date(
                  `${plannerDate || getTodayIso()}T${String(wholeH).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00Z`
                );
                const formatted = Number.isNaN(ref.getTime())
                  ? { time: '—', date: '—', weekday: '', tzName: '' }
                  : formatWorldClock(ref, city.timeZone);
                const localHourStr = new Intl.DateTimeFormat('en-US', {
                  timeZone: city.timeZone,
                  hour: 'numeric',
                  hour12: false
                }).format(Number.isNaN(ref.getTime()) ? new Date() : ref);
                const hr = Number(localHourStr);
                const inWorkHours = hr >= 9 && hr < 18;
                return (
                  <div
                    key={city.timeZone}
                    className={`glass p-4 space-y-1 ${inWorkHours ? 'fk-active-surface' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm fk-text-primary">
                        {city.label}
                      </span>
                      <span className="fk-badge-secondary px-2 py-0.5 text-[10px] font-semibold">
                        {inWorkHours ? 'Work Hours' : 'Off Hours'}
                      </span>
                    </div>
                    <div className="font-mono text-xl font-bold fk-text-accent">
                      {formatted.time}
                    </div>
                    <div className="text-xs fk-text-muted">
                      {formatted.weekday}, {formatted.date} · {city.region}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Typing Speed Test */}
        {mode === 'typing-speed-test' && (
          <div className="space-y-4">
            {(() => {
              const target = TYPING_PROMPTS[typingPromptIdx % TYPING_PROMPTS.length];
              const elapsedSec =
                typingStartMs !== null
                  ? Math.max(0.5, ((typingEndMs ?? Date.now()) - typingStartMs) / 1000)
                  : 0;
              let correctChars = 0;
              for (let i = 0; i < typingInput.length; i += 1) {
                if (typingInput[i] === target[i]) correctChars += 1;
              }
              const accuracy =
                typingInput.length > 0
                  ? Math.round((correctChars / typingInput.length) * 100)
                  : 100;
              const wpm =
                elapsedSec > 0 ? Math.round(correctChars / 5 / (elapsedSec / 60)) : 0;

              return (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="glass p-4">
                      <div className="text-xs font-semibold fk-text-muted">WPM</div>
                      <div className="font-display text-2xl font-bold fk-text-accent">{wpm}</div>
                    </div>
                    <div className="glass p-4">
                      <div className="text-xs font-semibold fk-text-muted">Accuracy</div>
                      <div className="font-display text-2xl font-bold fk-text-primary">
                        {accuracy}%
                      </div>
                    </div>
                    <div className="glass p-4">
                      <div className="text-xs font-semibold fk-text-muted">Progress</div>
                      <div className="font-display text-2xl font-bold fk-text-primary">
                        {Math.min(100, Math.round((typingInput.length / target.length) * 100))}%
                      </div>
                    </div>
                  </div>

                  <div className="glass p-5 font-mono text-sm sm:text-base leading-relaxed select-none">
                    {Array.from(target).map((ch, idx) => {
                      const typed = typingInput[idx];
                      const cls =
                        typed === undefined
                          ? 'fk-text-muted'
                          : typed === ch
                          ? 'text-emerald-600 dark:text-[#39FF14] font-semibold'
                          : 'text-rose-500 underline';
                      return (
                        <span key={idx} className={cls}>
                          {ch}
                        </span>
                      );
                    })}
                  </div>

                  <textarea
                    rows={3}
                    value={typingInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (typingStartMs === null && val.length > 0) {
                        setTypingStartMs(Date.now());
                      }
                      if (val.length >= target.length && typingEndMs === null) {
                        setTypingEndMs(Date.now());
                      }
                      setTypingInput(val);
                    }}
                    placeholder="Start typing the prompt above..."
                    className="glass-input w-full p-4 font-mono text-sm resize-y"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTypingInput('');
                        setTypingStartMs(null);
                        setTypingEndMs(null);
                      }}
                      className="fk-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restart Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTypingPromptIdx((i) => i + 1);
                        setTypingInput('');
                        setTypingStartMs(null);
                        setTypingEndMs(null);
                      }}
                      className="glass-pill px-4 py-2 text-xs font-semibold fk-text-primary"
                    >
                      Next Paragraph
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Week Number & Day-of-Week Finder */}
        {mode === 'week-day-finder' && (
          <div className="space-y-5">
            <label className="glass p-4 block max-w-xs space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                Select Date
              </span>
              <input
                type="date"
                value={finderDate}
                onChange={(e) => setFinderDate(e.target.value)}
                className="glass-input w-full px-3.5 py-2.5 text-base font-bold"
              />
            </label>
            {weekInfo?.valid && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Day of Week', value: weekInfo.weekday },
                  { label: 'ISO Week Number', value: `Week ${weekInfo.isoWeek}` },
                  { label: 'Day of Year', value: `Day ${weekInfo.dayOfYear}` },
                  { label: 'Days Left in Year', value: weekInfo.daysLeftInYear },
                  { label: 'Quarter', value: `Q${weekInfo.quarter}` },
                  {
                    label: 'Day Type',
                    value:
                      weekInfo.weekday === 'Saturday' || weekInfo.weekday === 'Sunday'
                        ? 'Weekend'
                        : 'Weekday'
                  }
                ].map((stat) => (
                  <div key={stat.label} className="glass p-4 space-y-1">
                    <div className="text-xs font-semibold fk-text-muted">{stat.label}</div>
                    <div className="font-display text-xl font-bold fk-text-primary">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Leap Year Checker */}
        {mode === 'leap-year-checker' && leapInfo && (
          <div className="space-y-5">
            <label className="glass p-4 block max-w-xs space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                Enter Year
              </span>
              <input
                type="number"
                value={leapYearInput}
                onChange={(e) => setLeapYearInput(Number(e.target.value) || 2024)}
                className="glass-input w-full px-3.5 py-2.5 text-2xl font-display font-bold"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="glass fk-active-surface p-4 space-y-1">
                <div className="text-xs font-semibold fk-text-muted">Status</div>
                <div className="font-display text-2xl font-bold fk-text-accent">
                  {leapInfo.isLeap ? 'Leap Year' : 'Common Year'}
                </div>
              </div>
              <div className="glass p-4 space-y-1">
                <div className="text-xs font-semibold fk-text-muted">Days / Feb</div>
                <div className="font-display text-xl font-bold fk-text-primary">
                  {leapInfo.daysInYear} days ({leapInfo.isLeap ? 29 : 28} in Feb)
                </div>
              </div>
              <div className="glass p-4 space-y-1">
                <div className="text-xs font-semibold fk-text-muted">Next Leap Year</div>
                <div className="font-display text-xl font-bold fk-text-primary">
                  {leapInfo.nextLeapYear}
                </div>
              </div>
            </div>
            <div className="glass p-4 text-sm fk-text-secondary">{leapInfo.reason}</div>
          </div>
        )}

        {/* Spin the Wheel */}
        {mode === 'spin-wheel' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider fk-text-muted">
                Wheel Options (one per line)
              </label>
              <textarea
                rows={7}
                value={wheelEntriesRaw}
                onChange={(e) => setWheelEntriesRaw(e.target.value)}
                className="glass-input w-full p-3.5 text-sm resize-y"
              />
              <button
                type="button"
                onClick={() => {
                  const items = wheelEntriesRaw
                    .split(/\r?\n/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (items.length === 0) return;
                  const winIdx = randomIntInclusive(0, items.length - 1);
                  const sliceAngle = 360 / items.length;
                  const extraSpins = 360 * 4 + (360 - winIdx * sliceAngle - sliceAngle / 2);
                  setWheelRotation((prev) => prev + extraSpins);
                  setWheelWinner(items[winIdx]);
                }}
                className="fk-btn-primary w-full py-2.5 text-sm font-semibold"
              >
                Spin the Wheel
              </button>
            </div>
            <div className="lg:col-span-7 glass p-6 flex flex-col items-center justify-center gap-4">
              {(() => {
                const items = wheelEntriesRaw
                  .split(/\r?\n/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const safeItems = items.length > 0 ? items : ['Option 1', 'Option 2'];
                const palette = ['#38bdf8', '#a855f7', '#f472b6', '#34d399', '#fbbf24', '#f87171'];
                const stops = safeItems
                  .map((_, idx) => {
                    const a1 = (idx / safeItems.length) * 100;
                    const a2 = ((idx + 1) / safeItems.length) * 100;
                    return `${palette[idx % palette.length]} ${a1}% ${a2}%`;
                  })
                  .join(', ');
                return (
                  <>
                    <div className="relative flex flex-col items-center">
                      <div className="text-lg font-bold fk-text-accent mb-1">▼</div>
                      <div
                        className="w-56 h-56 sm:w-64 sm:h-64 rounded-full border-4 border-white/30 shadow-2xl transition-transform duration-1000 ease-out"
                        style={{
                          background: `conic-gradient(${stops})`,
                          transform: `rotate(${wheelRotation}deg)`
                        }}
                      />
                    </div>
                    <div className="glass fk-active-surface px-5 py-2.5 rounded-full font-display font-bold text-base fk-text-accent">
                      {wheelWinner ? `Winner: ${wheelWinner}` : `${safeItems.length} choices ready`}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Local Notes & To-Do List */}
        {mode === 'local-notes-todo' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Offline Scratchpad (Auto-saved in Browser)
                </span>
                <button
                  type="button"
                  onClick={() => copyValue(localNotes, 'notes', 'Notes')}
                  className="glass-pill px-3 py-1 text-xs font-semibold fk-text-primary inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
              <textarea
                rows={11}
                value={localNotes}
                onChange={(e) => setLocalNotes(e.target.value)}
                placeholder="Write quick notes, snippets, or meeting reminders..."
                className="glass-input w-full p-4 text-sm leading-relaxed resize-y"
              />
            </div>

            <div className="glass p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Local To-Do Checklist ({todos.filter((t) => !t.done).length} remaining)
                </span>
                {todos.some((t) => t.done) && (
                  <button
                    type="button"
                    onClick={() => setTodos((prev) => prev.filter((t) => !t.done))}
                    className="glass-pill px-3 py-1 text-xs font-semibold fk-text-secondary"
                  >
                    Clear Done
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const txt = todoDraft.trim();
                  if (!txt) return;
                  setTodos((prev) => [
                    { id: crypto.randomUUID(), text: txt, done: false },
                    ...prev
                  ]);
                  setTodoDraft('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={todoDraft}
                  onChange={(e) => setTodoDraft(e.target.value)}
                  placeholder="Add a task..."
                  className="glass-input flex-1 px-3.5 py-2 text-sm"
                />
                <button type="submit" className="fk-btn-primary px-4 py-2 text-xs font-semibold">
                  Add
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {todos.length === 0 ? (
                  <p className="text-xs fk-text-muted py-4 text-center">
                    No tasks yet. Saved automatically to localStorage.
                  </p>
                ) : (
                  todos.map((item) => (
                    <div
                      key={item.id}
                      className="glass px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <label className="flex items-center gap-2.5 flex-1 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            setTodos((prev) =>
                              prev.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t))
                            )
                          }
                          className="w-4 h-4 accent-current"
                        />
                        <span
                          className={`text-sm truncate ${
                            item.done ? 'line-through opacity-55' : 'fk-text-primary'
                          }`}
                        >
                          {item.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setTodos((prev) => prev.filter((t) => t.id !== item.id))}
                        className="text-xs fk-text-muted hover:text-rose-500 px-1.5"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default DateUtilityEngine;
