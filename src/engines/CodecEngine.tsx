import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  RotateCcw,
  Share2,
  Terminal
} from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
import {
  chmodToSymbolic,
  COMMON_MIME_TYPES,
  compareSemver,
  computeHash,
  csvToJson,
  decodeBase64Utf8,
  decodeJwt,
  decodeUrlComponentSafe,
  encodeBase64Utf8,
  encodeUrlComponentSafe,
  envToJson,
  escapeHtmlEntities,
  explainCronExpression,
  formatJson,
  generateUuids,
  HTTP_STATUS_CODES,
  jsonToCsv,
  parseQueryStringToJson,
  parseUnixTimestamp,
  testRegex,
  unescapeHtmlEntities,
  type CodecToolMode
} from './logic/codec';

interface CodecEngineConfig {
  mode: CodecToolMode;
  defaultInput?: string;
  defaultSecondaryInput?: string;
  defaultAction?: 'pretty' | 'minify' | 'validate';
  defaultDirection?: 'encode' | 'decode';
  defaultAlgo?: 'SHA-256' | 'SHA-512' | 'SHA-1';
  defaultPattern?: string;
  defaultFlags?: string;
  defaultCount?: number;
}

interface CodecEngineProps {
  tool: ToolDefinition;
}

export function CodecEngine({ tool }: CodecEngineProps) {
  const config = tool.config as unknown as CodecEngineConfig;
  const mode = config.mode ?? 'json-format';
  const defaultInput = config.defaultInput ?? '';

  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [input, setInput] = useState<string>(() => searchParams.get('in') ?? defaultInput);
  const [secondaryInput, setSecondaryInput] = useState<string>(
    config.defaultSecondaryInput ?? '1.3.0'
  );
  const [jsonAction, setJsonAction] = useState<'pretty' | 'minify' | 'validate'>(
    config.defaultAction ?? 'pretty'
  );
  const [jsonIndent, setJsonIndent] = useState<number>(2);
  const [direction, setDirection] = useState<'encode' | 'decode'>(
    config.defaultDirection ?? 'encode'
  );

  // Regex state
  const [regexPattern, setRegexPattern] = useState<string>(
    () => searchParams.get('pat') ?? config.defaultPattern ?? ''
  );
  const [regexFlags, setRegexFlags] = useState<string>(
    () => searchParams.get('flags') ?? config.defaultFlags ?? 'g'
  );

  // UUID state
  const [uuidCount, setUuidCount] = useState<number>(config.defaultCount ?? 5);
  const [uuidUpper, setUuidUpper] = useState<boolean>(false);
  const [uuidHyphens, setUuidHyphens] = useState<boolean>(true);
  const [uuids, setUuids] = useState<string[]>(() =>
    generateUuids(config.defaultCount ?? 5)
  );

  // Hash state
  const [hashAlgo, setHashAlgo] = useState<'SHA-256' | 'SHA-512' | 'SHA-1'>(
    config.defaultAlgo ?? 'SHA-256'
  );
  const [hashOutput, setHashOutput] = useState<string>('');

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setInput(searchParams.get('in') ?? defaultInput);
    setSecondaryInput(config.defaultSecondaryInput ?? '1.3.0');
    setJsonAction(config.defaultAction ?? 'pretty');
    setDirection(config.defaultDirection ?? 'encode');
    setHashAlgo(config.defaultAlgo ?? 'SHA-256');
    setRegexPattern(searchParams.get('pat') ?? config.defaultPattern ?? '');
    setRegexFlags(searchParams.get('flags') ?? config.defaultFlags ?? 'g');
    if (mode === 'uuid-generator') {
      setUuidCount(config.defaultCount ?? 5);
      setUuids(
        generateUuids(config.defaultCount ?? 5, {
          uppercase: uuidUpper,
          hyphens: uuidHyphens
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  useEffect(() => {
    if (mode !== 'hash-generator') return;
    let cancelled = false;
    computeHash(input, hashAlgo)
      .then((digest) => {
        if (!cancelled) setHashOutput(digest);
      })
      .catch(() => {
        if (!cancelled) setHashOutput('Web Crypto API unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, [mode, input, hashAlgo]);

  const jsonResult = useMemo(() => {
    if (mode !== 'json-format') return null;
    return formatJson(input, { action: jsonAction, indent: jsonIndent });
  }, [mode, input, jsonAction, jsonIndent]);

  const base64Result = useMemo(() => {
    if (mode !== 'base64') return null;
    if (direction === 'encode') {
      return { valid: true, output: encodeBase64Utf8(input) };
    }
    return decodeBase64Utf8(input);
  }, [mode, input, direction]);

  const urlCodecResult = useMemo(() => {
    if (mode !== 'url-codec') return null;
    if (direction === 'encode') {
      return { valid: true, output: encodeUrlComponentSafe(input) };
    }
    return decodeUrlComponentSafe(input);
  }, [mode, input, direction]);

  const jwtResult = useMemo(() => {
    if (mode !== 'jwt-decode') return null;
    return decodeJwt(input);
  }, [mode, input]);

  const regexResult = useMemo(() => {
    if (mode !== 'regex-tester') return null;
    return testRegex(regexPattern, regexFlags, input);
  }, [mode, regexPattern, regexFlags, input]);

  const timestampResult = useMemo(() => {
    if (mode !== 'unix-timestamp') return null;
    return parseUnixTimestamp(input);
  }, [mode, input]);

  const csvResult = useMemo(() => {
    if (mode !== 'csv-json') return null;
    return direction === 'decode' ? jsonToCsv(input) : csvToJson(input);
  }, [mode, input, direction]);

  const currentOutputText = useMemo(() => {
    switch (mode) {
      case 'json-format':
        return jsonResult?.output ?? '';
      case 'base64':
        return base64Result?.output ?? '';
      case 'url-codec':
        return urlCodecResult?.output ?? '';
      case 'jwt-decode':
        return jwtResult?.valid
          ? JSON.stringify({ header: jwtResult.header, payload: jwtResult.payload }, null, 2)
          : '';
      case 'regex-tester':
        return regexResult?.matches.map((m) => m.match).join('\n') ?? '';
      case 'uuid-generator':
        return uuids.join('\n');
      case 'hash-generator':
        return hashOutput;
      case 'unix-timestamp':
        return timestampResult?.valid
          ? [
              `Seconds: ${timestampResult.seconds}`,
              `Milliseconds: ${timestampResult.milliseconds}`,
              `ISO 8601: ${timestampResult.iso}`,
              `UTC: ${timestampResult.utc}`
            ].join('\n')
          : timestampResult?.error ?? '';
      case 'chmod-calculator':
        return `Symbolic: ${chmodToSymbolic(input.trim())}\nCommand: chmod ${input.trim()} <file>`;
      case 'csv-json':
        return csvResult?.output ?? csvResult?.error ?? '';
      case 'query-string':
        return parseQueryStringToJson(input);
      case 'html-escape':
        return direction === 'decode'
          ? unescapeHtmlEntities(input)
          : escapeHtmlEntities(input);
      case 'env-to-json':
        return envToJson(input);
      case 'cron-explainer':
        return explainCronExpression(input);
      case 'http-status': {
        const q = input.trim().toLowerCase();
        return HTTP_STATUS_CODES.filter(
          (s) =>
            !q ||
            String(s.code).includes(q) ||
            s.title.toLowerCase().includes(q) ||
            s.detail.toLowerCase().includes(q)
        )
          .map((s) => `${s.code} ${s.title} — ${s.detail}`)
          .join('\n');
      }
      case 'mime-types': {
        const q = input.trim().toLowerCase();
        return COMMON_MIME_TYPES.filter(
          (m) => !q || m.ext.toLowerCase().includes(q) || m.mime.toLowerCase().includes(q)
        )
          .map((m) => `${m.ext} → ${m.mime}`)
          .join('\n');
      }
      case 'semver-compare':
        return compareSemver(input, secondaryInput);
    }
  }, [
    mode,
    jsonResult,
    base64Result,
    urlCodecResult,
    jwtResult,
    regexResult,
    uuids,
    hashOutput,
    timestampResult,
    input,
    secondaryInput,
    csvResult,
    direction
  ]);

  const copyText = async (text: string, id = 'main', label = 'Output') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1400);
      showToast(`${label} copied to clipboard`, 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const handleReset = () => {
    setInput(defaultInput);
    setSecondaryInput(config.defaultSecondaryInput ?? '1.3.0');
    setRegexPattern(config.defaultPattern ?? '');
    setRegexFlags(config.defaultFlags ?? 'g');
    setSearchParams({}, { replace: true });
    if (mode === 'uuid-generator') {
      setUuids(generateUuids(uuidCount, { uppercase: uuidUpper, hyphens: uuidHyphens }));
    }
    showToast('Reset developer workspace', 'info');
  };

  const handleShareUrl = async () => {
    const params = new URLSearchParams();
    if (input) params.set('in', input.slice(0, 1400));
    if (mode === 'regex-tester') {
      if (regexPattern) params.set('pat', regexPattern);
      if (regexFlags) params.set('flags', regexFlags);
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

  const toggleRegexFlag = (flag: string) => {
    setRegexFlags((prev) =>
      prev.includes(flag) ? prev.replace(flag, '') : `${prev}${flag}`
    );
  };

  const regenerateUuids = (
    count = uuidCount,
    upper = uuidUpper,
    hyphens = uuidHyphens
  ) => {
    setUuids(generateUuids(count, { uppercase: upper, hyphens }));
  };

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="glass-pill px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300 inline-flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5" />
            <span>CODEC ENGINE · {mode.toUpperCase()}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(currentOutputText)}
              disabled={!currentOutputText}
              className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
            >
              {copiedId === 'main' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              )}
              <span>{copiedId === 'main' ? 'Copied' : 'Copy Output'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear / Reset</span>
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

        {/* Mode-specific Controls */}
        {mode === 'json-format' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(
                [
                  { id: 'pretty', label: 'Format / Pretty' },
                  { id: 'minify', label: 'Minify' },
                  { id: 'validate', label: 'Validate' }
                ] as const
              ).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setJsonAction(act.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                    jsonAction === act.id
                      ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>

            {jsonAction !== 'minify' && (
              <div className="glass-pill p-1 inline-flex items-center gap-1">
                {[2, 4].map((spaces) => (
                  <button
                    key={spaces}
                    type="button"
                    onClick={() => setJsonIndent(spaces)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      jsonIndent === spaces
                        ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {spaces} spaces
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {(mode === 'base64' || mode === 'url-codec' || mode === 'html-escape' || mode === 'csv-json') && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(['encode', 'decode'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize ${
                    direction === dir
                      ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {mode === 'csv-json'
                    ? dir === 'encode'
                      ? 'CSV → JSON'
                      : 'JSON → CSV'
                    : dir}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (!currentOutputText) return;
                setInput(currentOutputText);
                setDirection((d) => (d === 'encode' ? 'decode' : 'encode'));
              }}
              className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              <span>Use Output as Input</span>
            </button>
          </div>
        )}

        {/* JSON Status Banner */}
        {mode === 'json-format' && jsonResult && (
          <div
            className={`glass px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${
              jsonResult.valid
                ? 'border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-400/50 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="inline-flex items-center gap-2 font-medium">
              {jsonResult.valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Valid JSON · {jsonResult.stats?.type}</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>
                    {jsonResult.error?.message}
                    {jsonResult.error?.line !== undefined &&
                      ` (Line ${jsonResult.error.line}, Col ${jsonResult.error.column})`}
                  </span>
                </>
              )}
            </div>
            {jsonResult.stats && (
              <span className="glass-pill px-2.5 py-0.5 text-xs font-mono">
                {jsonResult.stats.lines} lines · {jsonResult.stats.bytes} B
              </span>
            )}
          </div>
        )}

        {/* Base64 / URL Error Banner */}
        {((mode === 'base64' && base64Result && !base64Result.valid) ||
          (mode === 'url-codec' && urlCodecResult && !urlCodecResult.valid)) && (
          <div className="glass px-4 py-3 border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{base64Result?.error ?? urlCodecResult?.error}</span>
          </div>
        )}

        {/* Mode Views */}
        {mode === 'jwt-decode' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="fk-jwt-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                Encoded JWT Token
              </label>
              <textarea
                id="fk-jwt-input"
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste eyJhbGciOi..."
                className="glass-input w-full p-4 font-mono text-xs sm:text-sm break-all resize-y"
              />
            </div>

            {jwtResult && !jwtResult.valid && (
              <div className="glass px-4 py-3 border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{jwtResult.error}</span>
              </div>
            )}

            {jwtResult?.valid && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`glass-pill px-3 py-1 text-xs font-semibold ${
                      jwtResult.expiryStatus === 'expired'
                        ? 'text-rose-700 dark:text-rose-300 border-rose-400/50'
                        : jwtResult.expiryStatus === 'valid'
                          ? 'text-emerald-700 dark:text-emerald-300 border-emerald-400/50'
                          : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Token Status:{' '}
                    {jwtResult.expiryStatus === 'expired'
                      ? 'Expired'
                      : jwtResult.expiryStatus === 'valid'
                        ? 'Unexpired'
                        : jwtResult.expiryStatus === 'not-yet-valid'
                          ? 'Not Yet Valid'
                          : 'No Expiry Claim'}
                  </span>
                  {jwtResult.expiresAtIso && (
                    <span className="glass-pill px-3 py-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                      exp: {jwtResult.expiresAtIso}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="glass p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        Header (Algorithm &amp; Type)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(JSON.stringify(jwtResult.header, null, 2), 'jwt-hdr', 'Header')
                        }
                        className="glass-pill px-2.5 py-1 text-xs font-medium"
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="glass-input p-3.5 font-mono text-xs overflow-x-auto">
                      {JSON.stringify(jwtResult.header, null, 2)}
                    </pre>
                  </div>

                  <div className="glass p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                        Payload (Claims)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            JSON.stringify(jwtResult.payload, null, 2),
                            'jwt-pay',
                            'Payload'
                          )
                        }
                        className="glass-pill px-2.5 py-1 text-xs font-medium"
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="glass-input p-3.5 font-mono text-xs overflow-x-auto">
                      {JSON.stringify(jwtResult.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : mode === 'regex-tester' && regexResult ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3 items-center">
              <div className="glass-input flex items-center gap-2 px-3.5 py-2.5 font-mono text-sm">
                <span className="text-slate-500 select-none">/</span>
                <input
                  type="text"
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  placeholder="Enter regex pattern..."
                  aria-label="Regular expression pattern"
                  className="w-full bg-transparent focus:outline-none text-slate-900 dark:text-white"
                />
                <span className="text-slate-500 select-none">/{regexFlags}</span>
              </div>

              <div className="glass-pill p-1 inline-flex items-center gap-1">
                {(['g', 'i', 'm', 's'] as const).map((flag) => {
                  const active = regexFlags.includes(flag);
                  return (
                    <button
                      key={flag}
                      type="button"
                      onClick={() => toggleRegexFlag(flag)}
                      aria-pressed={active}
                      className={`px-3 py-1 rounded-full font-mono text-xs font-bold ${
                        active
                          ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {flag}
                    </button>
                  );
                })}
              </div>
            </div>

            {!regexResult.valid && (
              <div className="glass px-4 py-3 border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{regexResult.error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="fk-regex-text"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Test String
                </label>
                <textarea
                  id="fk-regex-text"
                  rows={8}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Paste text to test against pattern..."
                  className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Highlighted Matches
                  </span>
                  <span className="glass-pill px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                    {regexResult.matches.length} matches
                  </span>
                </div>
                <div className="glass-input p-4 font-mono text-xs sm:text-sm min-h-[208px] max-h-72 overflow-y-auto whitespace-pre-wrap break-words">
                  {regexResult.segments.map((seg, i) =>
                    seg.isMatch ? (
                      <mark
                        key={i}
                        className="rounded px-1 py-0.5 bg-cyan-400/35 dark:bg-cyan-400/30 text-slate-950 dark:text-white border border-cyan-400/60"
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </div>
              </div>
            </div>

            {regexResult.matches.length > 0 && (
              <div className="glass p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Match Details &amp; Capture Groups
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                  {regexResult.matches.slice(0, 30).map((m, idx) => (
                    <div key={idx} className="glass px-3 py-2 text-xs font-mono space-y-1">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Match #{idx + 1}</span>
                        <span>
                          [{m.index}..{m.end}]
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {m.match || '(empty match)'}
                      </div>
                      {m.groups.length > 0 && (
                        <div className="text-[11px] text-purple-700 dark:text-purple-300 truncate">
                          Groups: {m.groups.map((g, gi) => `$${gi + 1}=${g}`).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : mode === 'uuid-generator' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold">
                <span>Count</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={uuidCount}
                  onChange={(e) => {
                    const next = Math.max(1, Math.min(50, Number(e.target.value) || 1));
                    setUuidCount(next);
                    regenerateUuids(next, uuidUpper, uuidHyphens);
                  }}
                  className="w-12 bg-transparent font-bold text-center focus:outline-none"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  const next = !uuidUpper;
                  setUuidUpper(next);
                  regenerateUuids(uuidCount, next, uuidHyphens);
                }}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                  uuidUpper ? 'fk-gradient-border-active' : ''
                }`}
              >
                Uppercase: {uuidUpper ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !uuidHyphens;
                  setUuidHyphens(next);
                  regenerateUuids(uuidCount, uuidUpper, next);
                }}
                className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                  uuidHyphens ? 'fk-gradient-border-active' : ''
                }`}
              >
                Hyphens: {uuidHyphens ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => regenerateUuids(uuidCount, uuidUpper, uuidHyphens)}
                className="glass-pill fk-gradient-border-active px-4 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate Batch</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {uuids.map((id, idx) => (
                <button
                  key={`${id}-${idx}`}
                  type="button"
                  onClick={() => copyText(id, `uuid-${idx}`, 'UUID')}
                  className="glass-interactive px-4 py-3 rounded-2xl flex items-center justify-between gap-3 font-mono text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <span className="truncate">{id}</span>
                  {copiedId === `uuid-${idx}` ? (
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : mode === 'semver-compare' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Version A (e.g. 1.2.3)"
                className="glass-input px-4 py-3 font-mono text-base font-bold"
              />
              <input
                type="text"
                value={secondaryInput}
                onChange={(e) => setSecondaryInput(e.target.value)}
                placeholder="Version B (e.g. 1.3.0)"
                className="glass-input px-4 py-3 font-mono text-base font-bold"
              />
            </div>
            <div className="glass p-5 font-mono text-lg font-bold text-cyan-700 dark:text-cyan-300">
              {currentOutputText}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {mode === 'hash-generator' && (
              <div className="lg:col-span-2 flex gap-2">
                {(['SHA-256', 'SHA-512', 'SHA-1'] as const).map((alg) => (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => setHashAlgo(alg)}
                    className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                      hashAlgo === alg ? 'fk-gradient-border-active' : ''
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="fk-codec-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                {mode === 'http-status' || mode === 'mime-types' ? 'Filter Query' : 'Input'}
              </label>
              <textarea
                id="fk-codec-input"
                rows={10}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === 'http-status'
                    ? 'Filter status code or keyword (e.g. 404, timeout)...'
                    : mode === 'mime-types'
                      ? 'Filter extension or MIME type (e.g. json, svg)...'
                      : 'Paste source text or code...'
                }
                className="glass-input w-full p-4 font-mono text-xs sm:text-sm leading-relaxed resize-y"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="fk-codec-output"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                Output
              </label>
              <textarea
                id="fk-codec-output"
                rows={10}
                readOnly
                value={currentOutputText}
                placeholder="Result appears here..."
                className="glass-input w-full p-4 font-mono text-xs sm:text-sm leading-relaxed resize-y"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default CodecEngine;
