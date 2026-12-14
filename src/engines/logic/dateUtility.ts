export type DateUtilityMode =
  | 'world-clock'
  | 'age-calculator'
  | 'date-diff'
  | 'date-math'
  | 'pomodoro-timer'
  | 'countdown'
  | 'stopwatch'
  | 'password-generator'
  | 'randomizer'
  | 'timezone-planner'
  | 'typing-speed-test'
  | 'week-day-finder'
  | 'leap-year-checker'
  | 'spin-wheel'
  | 'local-notes-todo';

export interface WorldClockCity {
  label: string;
  timeZone: string;
  region: string;
}

export const DEFAULT_WORLD_CLOCK_CITIES: WorldClockCity[] = [
  { label: 'UTC', timeZone: 'UTC', region: 'Coordinated Universal' },
  { label: 'New York', timeZone: 'America/New_York', region: 'US Eastern' },
  { label: 'San Francisco', timeZone: 'America/Los_Angeles', region: 'US Pacific' },
  { label: 'London', timeZone: 'Europe/London', region: 'United Kingdom' },
  { label: 'Paris', timeZone: 'Europe/Paris', region: 'Central Europe' },
  { label: 'Bengaluru / Mumbai', timeZone: 'Asia/Kolkata', region: 'India (IST)' },
  { label: 'Singapore', timeZone: 'Asia/Singapore', region: 'Southeast Asia' },
  { label: 'Tokyo', timeZone: 'Asia/Tokyo', region: 'Japan' },
  { label: 'Sydney', timeZone: 'Australia/Sydney', region: 'Australia' }
];

export interface FormattedClock {
  timeZone: string;
  time: string;
  date: string;
  weekday: string;
  tzName: string;
}

export function formatWorldClock(date: Date, timeZone: string): FormattedClock {
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).format(date);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);

  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long'
  }).format(date);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset'
  }).formatToParts(date);
  const tzName = parts.find((p) => p.type === 'timeZoneName')?.value ?? timeZone;

  return { timeZone, time, date: formattedDate, weekday, tzName };
}

function parseIsoDateLocal(dateStr: string): Date | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

export interface AgeResult {
  valid: boolean;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  totalHours: number;
  nextBirthdayDays: number;
  isBirthdayToday: boolean;
  error?: string;
}

export function calculateAge(
  birthDateStr: string,
  referenceDateStr?: string
): AgeResult {
  const birth = parseIsoDateLocal(birthDateStr);
  if (!birth) {
    return {
      valid: false,
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      totalWeeks: 0,
      totalHours: 0,
      nextBirthdayDays: 0,
      isBirthdayToday: false,
      error: 'Enter a valid birth date (YYYY-MM-DD).'
    };
  }

  let ref: Date;
  if (referenceDateStr) {
    const parsedRef = parseIsoDateLocal(referenceDateStr);
    if (!parsedRef) {
      return {
        valid: false,
        years: 0,
        months: 0,
        days: 0,
        totalDays: 0,
        totalWeeks: 0,
        totalHours: 0,
        nextBirthdayDays: 0,
        isBirthdayToday: false,
        error: 'Enter a valid target date (YYYY-MM-DD).'
      };
    }
    ref = parsedRef;
  } else {
    const now = new Date();
    ref = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }

  if (birth.getTime() > ref.getTime()) {
    return {
      valid: false,
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      totalWeeks: 0,
      totalHours: 0,
      nextBirthdayDays: 0,
      isBirthdayToday: false,
      error: 'Birth date cannot be in the future relative to target date.'
    };
  }

  const msPerDay = 86_400_000;
  let years = ref.getUTCFullYear() - birth.getUTCFullYear();
  let months = ref.getUTCMonth() - birth.getUTCMonth();

  if (ref.getUTCDate() < birth.getUTCDate()) {
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalMonthsFromBirth = years * 12 + months;
  const anchorMonthStart = new Date(
    Date.UTC(birth.getUTCFullYear(), birth.getUTCMonth() + totalMonthsFromBirth, 1)
  );
  const daysInAnchorMonth = new Date(
    Date.UTC(anchorMonthStart.getUTCFullYear(), anchorMonthStart.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const anchorDate = new Date(
    Date.UTC(
      anchorMonthStart.getUTCFullYear(),
      anchorMonthStart.getUTCMonth(),
      Math.min(birth.getUTCDate(), daysInAnchorMonth)
    )
  );
  const days = Math.max(0, Math.round((ref.getTime() - anchorDate.getTime()) / msPerDay));

  const totalDays = Math.round((ref.getTime() - birth.getTime()) / msPerDay);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalHours = totalDays * 24;

  const isBirthdayToday =
    birth.getUTCMonth() === ref.getUTCMonth() &&
    birth.getUTCDate() === ref.getUTCDate();

  let nextBday = new Date(
    Date.UTC(ref.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate())
  );
  if (nextBday.getTime() < ref.getTime()) {
    nextBday = new Date(
      Date.UTC(ref.getUTCFullYear() + 1, birth.getUTCMonth(), birth.getUTCDate())
    );
  }
  const nextBirthdayDays = isBirthdayToday
    ? 0
    : Math.round((nextBday.getTime() - ref.getTime()) / msPerDay);

  return {
    valid: true,
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    totalHours,
    nextBirthdayDays,
    isBirthdayToday
  };
}

export interface DateDiffResult {
  valid: boolean;
  totalDays: number;
  weeks: number;
  remainingDays: number;
  businessDays: number;
  weekendDays: number;
  hours: number;
  direction: 'forward' | 'backward' | 'same';
  error?: string;
}

export function calculateDateDiff(
  startDateStr: string,
  endDateStr: string,
  includeEndDate = false
): DateDiffResult {
  const start = parseIsoDateLocal(startDateStr);
  const end = parseIsoDateLocal(endDateStr);
  if (!start || !end) {
    return {
      valid: false,
      totalDays: 0,
      weeks: 0,
      remainingDays: 0,
      businessDays: 0,
      weekendDays: 0,
      hours: 0,
      direction: 'same',
      error: 'Enter valid start and end dates (YYYY-MM-DD).'
    };
  }

  const msPerDay = 86_400_000;
  const rawDiff = Math.round((end.getTime() - start.getTime()) / msPerDay);
  const direction: DateDiffResult['direction'] =
    rawDiff > 0 ? 'forward' : rawDiff < 0 ? 'backward' : 'same';

  const earlier = rawDiff >= 0 ? start : end;
  const later = rawDiff >= 0 ? end : start;
  const absDays = Math.abs(rawDiff) + (includeEndDate ? 1 : 0);

  let businessDays = 0;
  let weekendDays = 0;
  const loopLimit = includeEndDate ? absDays : absDays;
  for (let i = 0; i < loopLimit; i++) {
    const cur = new Date(earlier.getTime() + i * msPerDay);
    const dow = cur.getUTCDay();
    if (dow === 0 || dow === 6) {
      weekendDays++;
    } else {
      businessDays++;
    }
  }
  // Ensure unused variable doesn't trigger TS warning
  void later;

  return {
    valid: true,
    totalDays: absDays,
    weeks: Math.floor(absDays / 7),
    remainingDays: absDays % 7,
    businessDays,
    weekendDays,
    hours: absDays * 24,
    direction
  };
}

export type PomodoroPhase = 'work' | 'short-break' | 'long-break';

export interface PomodoroState {
  phase: PomodoroPhase;
  secondsLeft: number;
  running: boolean;
  completedSessions: number;
}

export const POMODORO_DURATIONS: Record<PomodoroPhase, number> = {
  work: 25 * 60,
  'short-break': 5 * 60,
  'long-break': 15 * 60
};

export function createPomodoroState(
  phase: PomodoroPhase = 'work',
  durations: Record<PomodoroPhase, number> = POMODORO_DURATIONS
): PomodoroState {
  return {
    phase,
    secondsLeft: durations[phase],
    running: false,
    completedSessions: 0
  };
}

export function tickPomodoroState(
  state: PomodoroState,
  durations: Record<PomodoroPhase, number> = POMODORO_DURATIONS
): PomodoroState {
  if (!state.running) return state;
  if (state.secondsLeft > 1) {
    return { ...state, secondsLeft: state.secondsLeft - 1 };
  }
  // Phase completed -> transition
  if (state.phase === 'work') {
    const nextCompleted = state.completedSessions + 1;
    const nextPhase: PomodoroPhase =
      nextCompleted % 4 === 0 ? 'long-break' : 'short-break';
    return {
      phase: nextPhase,
      secondsLeft: durations[nextPhase],
      running: false,
      completedSessions: nextCompleted
    };
  }
  return {
    phase: 'work',
    secondsLeft: durations.work,
    running: false,
    completedSessions: state.completedSessions
  };
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous?: boolean;
}

export interface PasswordResult {
  password: string;
  entropyBits: number;
  strength: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  poolSize: number;
}

const CHAR_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CHAR_LOWER = 'abcdefghijklmnopqrstuvwxyz';
const CHAR_NUM = '0123456789';
const CHAR_SYM = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = new Set(['0', 'O', 'o', '1', 'l', 'I']);

function secureRandomIndex(maxExclusive: number): number {
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    globalThis.crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return val % maxExclusive;
}

export function generatePassword(options: PasswordOptions): PasswordResult {
  const length = Math.max(4, Math.min(128, Math.round(options.length)));
  const filterAmbiguous = (chars: string) =>
    options.excludeAmbiguous
      ? Array.from(chars)
          .filter((c) => !AMBIGUOUS.has(c))
          .join('')
      : chars;

  const sets: string[] = [];
  if (options.uppercase) sets.push(filterAmbiguous(CHAR_UPPER));
  if (options.lowercase) sets.push(filterAmbiguous(CHAR_LOWER));
  if (options.numbers) sets.push(filterAmbiguous(CHAR_NUM));
  if (options.symbols) sets.push(filterAmbiguous(CHAR_SYM));

  if (sets.length === 0) {
    sets.push(filterAmbiguous(CHAR_LOWER));
  }

  const pool = sets.join('');
  const chars: string[] = [];

  // Guarantee at least one char from each selected set
  for (let i = 0; i < sets.length && chars.length < length; i++) {
    const s = sets[i];
    chars.push(s[secureRandomIndex(s.length)]);
  }

  while (chars.length < length) {
    chars.push(pool[secureRandomIndex(pool.length)]);
  }

  // Fisher-Yates shuffle using crypto RNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  const entropyBits = Math.round(length * Math.log2(pool.length));
  const strength: PasswordResult['strength'] =
    entropyBits < 40
      ? 'Weak'
      : entropyBits < 65
        ? 'Fair'
        : entropyBits < 90
          ? 'Strong'
          : 'Very Strong';

  return {
    password: chars.join(''),
    entropyBits,
    strength,
    poolSize: pool.length
  };
}

export function randomIntInclusive(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + secureRandomIndex(hi - lo + 1);
}

export function addSubtractDate(
  baseDateStr: string,
  amount: number,
  unit: 'days' | 'weeks' | 'months' | 'years',
  operation: 'add' | 'subtract'
): { valid: boolean; isoDate: string; formatted: string; weekday: string; error?: string } {
  const parsed = parseIsoDateLocal(baseDateStr);
  if (!parsed) {
    return {
      valid: false,
      isoDate: '',
      formatted: '',
      weekday: '',
      error: 'Enter a valid base date (YYYY-MM-DD).'
    };
  }
  const sign = operation === 'subtract' ? -1 : 1;
  const delta = sign * Math.round(amount);
  const next = new Date(parsed.getTime());

  if (unit === 'days') next.setUTCDate(next.getUTCDate() + delta);
  else if (unit === 'weeks') next.setUTCDate(next.getUTCDate() + delta * 7);
  else if (unit === 'months') next.setUTCMonth(next.getUTCMonth() + delta);
  else next.setUTCFullYear(next.getUTCFullYear() + delta);

  const isoDate = next.toISOString().slice(0, 10);
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long'
  }).format(next);
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(next);

  return { valid: true, isoDate, formatted, weekday };
}

const MEMORABLE_WORDS = [
  'amber', 'anvil', 'aurora', 'beacon', 'breeze', 'canyon', 'cipher', 'cobalt',
  'comet', 'coral', 'crystal', 'delta', 'ember', 'falcon', 'fjord', 'forge',
  'galaxy', 'glacier', 'harbor', 'horizon', 'indigo', 'jasper', 'kestrel', 'lagoon',
  'lantern', 'lunar', 'marble', 'meadow', 'nebula', 'nova', 'obsidian', 'orchid',
  'phoenix', 'prism', 'quartz', 'ripple', 'saffron', 'solstice', 'spark', 'summit',
  'thunder', 'timber', 'velvet', 'vertex', 'zenith'
];

export function generateMemorablePassphrase(wordCount = 4, separator = '-'): string {
  const count = Math.max(3, Math.min(10, Math.round(wordCount)));
  const words = Array.from(
    { length: count },
    () => MEMORABLE_WORDS[secureRandomIndex(MEMORABLE_WORDS.length)]
  );
  const suffixNum = secureRandomIndex(90) + 10;
  return `${words.join(separator)}${separator}${suffixNum}`;
}

export function pickRandomItems<T>(items: T[], count = 1): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.max(1, Math.min(copy.length, count)));
}

export function splitIntoTeams(names: string[], teamCount: number): string[][] {
  const shuffled = pickRandomItems(names, names.length);
  const safeTeams = Math.max(2, Math.min(12, Math.round(teamCount)));
  const teams: string[][] = Array.from({ length: safeTeams }, () => []);
  shuffled.forEach((name, idx) => {
    teams[idx % safeTeams].push(name);
  });
  return teams;
}
