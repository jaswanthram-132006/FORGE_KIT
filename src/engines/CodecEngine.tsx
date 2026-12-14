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
import {
  aesGcmDecrypt,
  aesGcmEncrypt,
  ASCII_TABLE,
  calculateIpCidr,
  computeHmacHex,
  convertCurlToCode,
  evaluateJsonPath,
  formatOrMinifyWebCode,
  formatSql,
  generateFakeDataset,
  jsonToTypeScript,
  jsonToXml,
  jsonToYaml,
  md5Hex,
  parseUserAgent,
  xmlToJson,
  yamlToJson
} from './logic/cryptoAndFormats';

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
  defaultLang?: 'html' | 'css' | 'js';
  defaultFormatAction?: 'beautify' | 'minify';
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

  // Hash / Async Crypto & YAML state
  const [hashAlgo, setHashAlgo] = useState<'SHA-256' | 'SHA-512' | 'SHA-1'>(
    config.defaultAlgo ?? 'SHA-256'
  );
  const [hashOutput, setHashOutput] = useState<string>('');
  const [asyncOutput, setAsyncOutput] = useState<string>('');
  const [asyncError, setAsyncError] = useState<string>('');

  // Formatter / Generator state
  const [codeLang, setCodeLang] = useState<'html' | 'css' | 'js'>(config.defaultLang ?? 'html');
  const [codeAction, setCodeAction] = useState<'beautify' | 'minify'>(
    config.defaultFormatAction ?? 'beautify'
  );
  const [sqlMinify, setSqlMinify] = useState<boolean>(false);
  const [fakeCount, setFakeCount] = useState<number>(config.defaultCount ?? 5);
  const [fakeFormat, setFakeFormat] = useState<'json' | 'csv'>('json');
  const [fakeSeed, setFakeSeed] = useState<number>(0);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const initialInput =
      searchParams.get('in') ??
      (mode === 'user-agent-parser' && !defaultInput && typeof navigator !== 'undefined'
        ? navigator.userAgent
        : defaultInput);
    setInput(initialInput);
    setSecondaryInput(
      config.defaultSecondaryInput ??
        (mode === 'json-to-ts'
          ? 'RootObject'
          : mode === 'jsonpath-tester'
          ? '$.items[*].name'
          : mode === 'hmac-generator' || mode === 'aes-encrypt-decrypt'
          ? 'my-secret-key'
          : '1.3.0')
    );
    setJsonAction(config.defaultAction ?? 'pretty');
    setDirection(config.defaultDirection ?? 'encode');
    setHashAlgo(config.defaultAlgo ?? 'SHA-256');
    setCodeLang(config.defaultLang ?? 'html');
    setCodeAction(config.defaultFormatAction ?? 'beautify');
    setSqlMinify(false);
    setFakeCount(config.defaultCount ?? 5);
    setAsyncError('');
    setAsyncOutput('');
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
    if (mode === 'hash-generator') {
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
    }

    if (mode === 'hmac-generator') {
      let cancelled = false;
      computeHmacHex(input, secondaryInput, hashAlgo)
        .then((res) => {
          if (!cancelled) {
            setAsyncOutput(res);
            setAsyncError('');
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setAsyncOutput('');
            setAsyncError(err instanceof Error ? err.message : 'HMAC error');
          }
        });
      return () => {
        cancelled = true;
      };
    }

    if (mode === 'aes-encrypt-decrypt') {
      let cancelled = false;
      if (!input.trim()) {
        setAsyncOutput('');
        setAsyncError('');
        return;
      }
      const fn = direction === 'encode' ? aesGcmEncrypt : aesGcmDecrypt;
      fn(input, secondaryInput)
        .then((res) => {
          if (!cancelled) {
            setAsyncOutput(res);
            setAsyncError('');
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setAsyncOutput('');
            setAsyncError(err instanceof Error ? err.message : 'AES operation failed');
          }
        });
      return () => {
        cancelled = true;
      };
    }

    if (mode === 'json-yaml') {
      let cancelled = false;
      const fn = direction === 'encode' ? jsonToYaml : yamlToJson;
      fn(input)
        .then((res) => {
          if (!cancelled) {
            if (res.valid) {
              setAsyncOutput(res.output);
              setAsyncError('');
            } else {
              setAsyncOutput('');
              setAsyncError(res.error ?? 'YAML conversion failed');
            }
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setAsyncOutput('');
            setAsyncError(err instanceof Error ? err.message : 'YAML conversion failed');
          }
        });
      return () => {
        cancelled = true;
      };
    }
  }, [mode, input, secondaryInput, hashAlgo, direction]);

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

  const xmlJsonResult = useMemo(() => {
    if (mode !== 'xml-json') return null;
    return direction === 'encode' ? xmlToJson(input) : jsonToXml(input);
  }, [mode, input, direction]);

  const jsonToTsResult = useMemo(() => {
    if (mode !== 'json-to-ts') return null;
    return jsonToTypeScript(input, secondaryInput || 'RootObject');
  }, [mode, input, secondaryInput]);

  const jsonPathResult = useMemo(() => {
    if (mode !== 'jsonpath-tester') return null;
    return evaluateJsonPath(input, secondaryInput || '$');
  }, [mode, input, secondaryInput]);

  const curlResult = useMemo(() => {
    if (mode !== 'curl-to-code') return null;
    return convertCurlToCode(input);
  }, [mode, input]);

  const uaResult = useMemo(() => {
    if (mode !== 'user-agent-parser') return null;
    return parseUserAgent(input);
  }, [mode, input]);

  const fakeDataOutput = useMemo(() => {
    if (mode !== 'fake-data-generator') return '';
    void fakeSeed;
    return generateFakeDataset(fakeCount, fakeFormat);
  }, [mode, fakeCount, fakeFormat, fakeSeed]);

  const cidrResult = useMemo(() => {
    if (mode !== 'ip-cidr-calculator') return null;
    return calculateIpCidr(input);
  }, [mode, input]);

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
      case 'md5-hash':
        return md5Hex(input);
      case 'hmac-generator':
      case 'aes-encrypt-decrypt':
      case 'json-yaml':
        return asyncError ? `Error: ${asyncError}` : asyncOutput;
      case 'xml-json':
        return xmlJsonResult?.error ? `Error: ${xmlJsonResult.error}` : xmlJsonResult?.output ?? '';
      case 'json-to-ts':
        return jsonToTsResult?.error ? `Error: ${jsonToTsResult.error}` : jsonToTsResult?.output ?? '';
      case 'jsonpath-tester':
        return jsonPathResult?.valid
          ? jsonPathResult.output
          : jsonPathResult?.error ?? '';
      case 'code-formatter-minifier':
        return formatOrMinifyWebCode(input, codeLang, codeAction);
      case 'sql-formatter':
        return formatSql(input, sqlMinify);
      case 'curl-to-code':
        return curlResult ? `// Fetch\n${curlResult.fetchCode}\n\n// Axios\n${curlResult.axiosCode}` : '';
      case 'user-agent-parser':
        return uaResult ? JSON.stringify(uaResult, null, 2) : '';
      case 'fake-data-generator':
        return fakeDataOutput;
      case 'ip-cidr-calculator':
        return cidrResult?.valid ? JSON.stringify(cidrResult, null, 2) : cidrResult?.error ?? '';
      case 'ascii-unicode-table':
        return ASCII_TABLE.map((r) => `${r.dec}\t${r.hex}\t${r.char}\t${r.description}`).join('\n');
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
    asyncOutput,
    asyncError,
    timestampResult,
    input,
    secondaryInput,
    csvResult,
    direction,
    xmlJsonResult,
    jsonToTsResult,
    jsonPathResult,
    codeLang,
    codeAction,
    sqlMinify,
    curlResult,
    uaResult,
    fakeDataOutput,
    cidrResult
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
          <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 fk-icon-accent" />
            <span>CODEC ENGINE · {mode.toUpperCase()}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(currentOutputText)}
              disabled={!currentOutputText}
              className="fk-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-40"
            >
              {copiedId === 'main' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'main' ? 'Copied' : 'Copy Output'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium fk-text-primary"
            >
              <RotateCcw className="w-3.5 h-3.5 fk-text-muted" />
              <span>Clear / Reset</span>
            </button>

            <button
              type="button"
              onClick={handleShareUrl}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-primary"
            >
              <Share2 className="w-3.5 h-3.5 fk-icon-accent" />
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
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    jsonAction === act.id
                      ? 'fk-active-surface'
                      : 'border-transparent fk-text-secondary'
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
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      jsonIndent === spaces
                        ? 'fk-active-surface'
                        : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {spaces} spaces
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {(mode === 'base64' ||
          mode === 'url-codec' ||
          mode === 'html-escape' ||
          mode === 'csv-json' ||
          mode === 'json-yaml' ||
          mode === 'xml-json' ||
          mode === 'aes-encrypt-decrypt') && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(['encode', 'decode'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                    direction === dir
                      ? 'fk-active-surface'
                      : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {mode === 'csv-json'
                    ? dir === 'encode'
                      ? 'CSV → JSON'
                      : 'JSON → CSV'
                    : mode === 'json-yaml'
                    ? dir === 'encode'
                      ? 'JSON → YAML'
                      : 'YAML → JSON'
                    : mode === 'xml-json'
                    ? dir === 'encode'
                      ? 'XML → JSON'
                      : 'JSON → XML'
                    : mode === 'aes-encrypt-decrypt'
                    ? dir === 'encode'
                      ? 'AES Encrypt'
                      : 'AES Decrypt'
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
              className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-primary"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Use Output as Input</span>
            </button>
          </div>
        )}

        {(mode === 'hmac-generator' ||
          mode === 'aes-encrypt-decrypt' ||
          mode === 'json-to-ts' ||
          mode === 'jsonpath-tester') && (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-center">
            <label className="glass-input px-3.5 py-2.5 flex items-center gap-2 text-xs sm:text-sm">
              <span className="font-semibold fk-text-muted shrink-0">
                {mode === 'json-to-ts'
                  ? 'Root Interface'
                  : mode === 'jsonpath-tester'
                  ? 'JSONPath'
                  : mode === 'hmac-generator'
                  ? 'HMAC Secret'
                  : 'Passphrase'}
              </span>
              <input
                type={mode === 'aes-encrypt-decrypt' ? 'password' : 'text'}
                value={secondaryInput}
                onChange={(e) => setSecondaryInput(e.target.value)}
                placeholder={
                  mode === 'jsonpath-tester'
                    ? '$.items[*].name'
                    : mode === 'json-to-ts'
                    ? 'RootObject'
                    : 'Enter secret...'
                }
                className="w-full bg-transparent font-mono fk-text-primary focus:outline-none"
              />
            </label>

            {mode === 'hmac-generator' && (
              <div className="glass-pill p-1 inline-flex items-center gap-1">
                {(['SHA-256', 'SHA-512', 'SHA-1'] as const).map((alg) => (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => setHashAlgo(alg)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      hashAlgo === alg ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'code-formatter-minifier' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {([
                { id: 'html', label: 'HTML' },
                { id: 'css', label: 'CSS' },
                { id: 'js', label: 'JS' }
              ] as const).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setCodeLang(l.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    codeLang === l.id ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(['beautify', 'minify'] as const).map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setCodeAction(act)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                    codeAction === act ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'sql-formatter' && (
          <div className="glass-pill p-1 inline-flex items-center gap-1 w-fit">
            {[
              { minify: false, label: 'Format SQL' },
              { minify: true, label: 'Minify SQL' }
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSqlMinify(opt.minify)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  sqlMinify === opt.minify ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* JSON Status Banner */}
        {mode === 'json-format' && jsonResult && (
          <div
            className={`glass px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${
              jsonResult.valid
                ? 'border-emerald-500/40 dark:border-[#39FF14]/40 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500/40 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="inline-flex items-center gap-2 font-medium">
              {jsonResult.valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#39FF14] shrink-0" />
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
              <span className="glass-pill px-2.5 py-0.5 text-xs font-mono fk-text-primary">
                {jsonResult.stats.lines} lines · {jsonResult.stats.bytes} B
              </span>
            )}
          </div>
        )}

        {/* Base64 / URL Error Banner */}
        {((mode === 'base64' && base64Result && !base64Result.valid) ||
          (mode === 'url-codec' && urlCodecResult && !urlCodecResult.valid)) && (
          <div className="glass px-4 py-3 border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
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
                className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
              <div className="glass px-4 py-3 border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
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
                        ? 'text-rose-700 dark:text-rose-300 border-rose-500/40'
                        : jwtResult.expiryStatus === 'valid'
                          ? 'text-emerald-700 dark:text-[#39FF14] border-emerald-500/40 dark:border-[#39FF14]/40'
                          : 'fk-text-secondary'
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
                    <span className="glass-pill px-3 py-1 text-xs font-mono fk-text-secondary">
                      exp: {jwtResult.expiresAtIso}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="glass p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider fk-text-accent">
                        Header (Algorithm &amp; Type)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(JSON.stringify(jwtResult.header, null, 2), 'jwt-hdr', 'Header')
                        }
                        className="glass-pill px-2.5 py-1 text-xs font-medium fk-text-primary"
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
                      <span className="text-xs font-semibold uppercase tracking-wider fk-text-accent">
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
                        className="glass-pill px-2.5 py-1 text-xs font-medium fk-text-primary"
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
                <span className="fk-text-muted select-none">/</span>
                <input
                  type="text"
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  placeholder="Enter regex pattern..."
                  aria-label="Regular expression pattern"
                  className="w-full bg-transparent focus:outline-none fk-text-primary"
                />
                <span className="fk-text-muted select-none">/{regexFlags}</span>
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
                      className={`px-3 py-1 rounded-full font-mono text-xs font-bold border transition-colors ${
                        active
                          ? 'fk-active-surface'
                          : 'border-transparent fk-text-secondary'
                      }`}
                    >
                      {flag}
                    </button>
                  );
                })}
              </div>
            </div>

            {!regexResult.valid && (
              <div className="glass px-4 py-3 border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{regexResult.error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="fk-regex-text"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
                  <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                    Highlighted Matches
                  </span>
                  <span className="fk-badge-secondary px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    {regexResult.matches.length} matches
                  </span>
                </div>
                <div className="glass-input p-4 font-mono text-xs sm:text-sm min-h-[208px] max-h-72 overflow-y-auto whitespace-pre-wrap break-words">
                  {regexResult.segments.map((seg, i) =>
                    seg.isMatch ? (
                      <mark
                        key={i}
                        className="rounded px-1 py-0.5 bg-[#B89B72]/30 dark:bg-[#39FF14]/25 fk-text-primary border border-[#B89B72] dark:border-[#39FF14]"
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
                <div className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Match Details &amp; Capture Groups
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                  {regexResult.matches.slice(0, 30).map((m, idx) => (
                    <div key={idx} className="glass px-3 py-2 text-xs font-mono space-y-1">
                      <div className="flex justify-between fk-text-muted">
                        <span>Match #{idx + 1}</span>
                        <span>
                          [{m.index}..{m.end}]
                        </span>
                      </div>
                      <div className="font-bold fk-text-primary truncate">
                        {m.match || '(empty match)'}
                      </div>
                      {m.groups.length > 0 && (
                        <div className="text-[11px] fk-text-accent truncate">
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
              <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold fk-text-primary">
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
                  uuidUpper ? 'fk-active-surface' : 'fk-text-secondary'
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
                  uuidHyphens ? 'fk-active-surface' : 'fk-text-secondary'
                }`}
              >
                Hyphens: {uuidHyphens ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => regenerateUuids(uuidCount, uuidUpper, uuidHyphens)}
                className="fk-btn-primary px-4 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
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
                  className="glass-interactive px-4 py-3 rounded-2xl flex items-center justify-between gap-3 font-mono text-xs sm:text-sm fk-text-primary"
                >
                  <span className="truncate">{id}</span>
                  {copiedId === `uuid-${idx}` ? (
                    <Check className="w-4 h-4 fk-icon-accent shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 fk-icon-accent shrink-0" />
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
            <div className="glass p-5 font-mono text-lg font-bold fk-text-accent">
              {currentOutputText}
            </div>
          </div>
        ) : mode === 'ip-cidr-calculator' && cidrResult ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. 192.168.1.42/24"
                aria-label="IPv4 CIDR block"
                className="glass-input flex-1 min-w-[220px] px-4 py-3 font-mono text-base font-bold"
              />
              {(['192.168.1.1/24', '10.0.0.0/8', '172.16.0.0/16', '192.168.10.5/28'] as const).map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setInput(preset)}
                    className={`glass-pill px-3 py-1.5 text-xs font-mono font-semibold ${
                      input.trim() === preset ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {preset}
                  </button>
                )
              )}
            </div>

            {!cidrResult.valid ? (
              <div className="glass px-4 py-3 border-rose-500/40 text-rose-700 dark:text-rose-200 text-sm">
                {cidrResult.error}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { label: 'CIDR Notation', value: `${cidrResult.networkAddress ?? ''}/${cidrResult.prefix ?? 24}` },
                  { label: 'Network Address', value: cidrResult.networkAddress ?? '' },
                  { label: 'Broadcast Address', value: cidrResult.broadcastAddress ?? '' },
                  { label: 'First Usable Host', value: cidrResult.firstHost ?? '' },
                  { label: 'Last Usable Host', value: cidrResult.lastHost ?? '' },
                  { label: 'Subnet Mask', value: cidrResult.subnetMask ?? '' },
                  { label: 'Wildcard Mask', value: cidrResult.wildcardMask ?? '' },
                  {
                    label: 'Usable / Total Hosts',
                    value: `${(cidrResult.usableHosts ?? 0).toLocaleString()} / ${(cidrResult.totalAddresses ?? 0).toLocaleString()}`
                  },
                  { label: 'IP Class & Scope', value: `${cidrResult.ipClass ?? ''} (${cidrResult.scope ?? ''})` }
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => copyText(item.value, item.label, item.label)}
                    className="glass-interactive p-3.5 rounded-2xl text-left flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                        {item.label}
                      </div>
                      <div className="font-mono font-bold text-sm fk-text-primary truncate">
                        {item.value}
                      </div>
                    </div>
                    <Copy className="w-3.5 h-3.5 fk-icon-accent shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : mode === 'user-agent-parser' && uaResult ? (
          <div className="space-y-4">
            <textarea
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste User-Agent string..."
              className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Browser', value: uaResult.browser },
                { label: 'Operating System', value: uaResult.os },
                { label: 'Rendering Engine', value: uaResult.engine },
                { label: 'Device Type', value: uaResult.device }
              ].map((stat) => (
                <div key={stat.label} className="glass p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                    {stat.label}
                  </div>
                  <div className="font-display font-bold text-base fk-text-primary truncate">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : mode === 'fake-data-generator' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold fk-text-primary">
                <span>Rows</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={fakeCount}
                  onChange={(e) =>
                    setFakeCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                  }
                  className="w-12 bg-transparent font-bold text-center focus:outline-none"
                />
              </label>
              <div className="glass-pill p-1 inline-flex items-center gap-1">
                {(['json', 'csv'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFakeFormat(fmt)}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold uppercase border transition-colors ${
                      fakeFormat === fmt ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFakeSeed((s) => s + 1)}
                className="fk-btn-primary px-4 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            </div>
            <textarea
              rows={11}
              readOnly
              value={fakeDataOutput}
              className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
            />
          </div>
        ) : mode === 'ascii-unicode-table' ? (
          <div className="space-y-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Filter ASCII (e.g. LF, 65, @) or paste any Unicode/emoji to inspect..."
              className="glass-input w-full px-4 py-3 text-sm font-mono"
            />
            {input && Array.from(input).length <= 8 && (
              <div className="flex flex-wrap gap-2">
                {Array.from(input).map((ch, idx) => {
                  const cp = ch.codePointAt(0) ?? 0;
                  const hex = `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
                  return (
                    <button
                      key={`${ch}-${idx}`}
                      type="button"
                      onClick={() => copyText(hex, 'Unicode point', `cp-${idx}`)}
                      className="glass-pill px-3 py-1.5 text-xs font-mono fk-text-primary inline-flex items-center gap-2"
                    >
                      <span className="font-bold text-base">{ch}</span>
                      <span className="fk-text-accent">{hex}</span>
                      <span className="fk-text-muted">dec {cp}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="glass overflow-x-auto max-h-96 overflow-y-auto rounded-2xl">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead className="sticky top-0 fk-active-surface">
                  <tr>
                    <th className="px-3 py-2.5">Dec</th>
                    <th className="px-3 py-2.5">Hex</th>
                    <th className="px-3 py-2.5">Oct</th>
                    <th className="px-3 py-2.5">Char</th>
                    <th className="px-3 py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {ASCII_TABLE.filter((row) => {
                    const q = input.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(row.dec).includes(q) ||
                      row.hex.toLowerCase().includes(q) ||
                      row.char.toLowerCase().includes(q) ||
                      row.description.toLowerCase().includes(q)
                    );
                  }).map((row) => (
                    <tr
                      key={row.dec}
                      onClick={() => copyText(row.char, row.description, `ascii-${row.dec}`)}
                      className="border-t border-white/10 hover:bg-white/5 cursor-pointer"
                    >
                      <td className="px-3 py-2">{row.dec}</td>
                      <td className="px-3 py-2 fk-text-accent">0x{row.hex}</td>
                      <td className="px-3 py-2 fk-text-muted">{row.oct}</td>
                      <td className="px-3 py-2 font-bold">{row.char}</td>
                      <td className="px-3 py-2 fk-text-secondary">{row.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : mode === 'curl-to-code' && curlResult ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="fk-curl-input"
                className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
              >
                cURL Command
              </label>
              <textarea
                id="fk-curl-input"
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -d '{...}'"
                className="glass-input w-full p-4 font-mono text-xs sm:text-sm resize-y"
              />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {([
                { id: 'fetch', label: 'JavaScript Fetch', code: curlResult.fetchCode },
                { id: 'axios', label: 'Axios Snippet', code: curlResult.axiosCode }
              ]).map((card) => (
                <div key={card.id} className="glass p-4 space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                      {card.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(card.code, card.label, card.id)}
                      className="fk-btn-primary px-3 py-1 text-xs inline-flex items-center gap-1"
                    >
                      {copiedId === card.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <pre className="glass-input p-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap break-words">
                    {card.code}
                  </pre>
                </div>
              ))}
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
                      hashAlgo === alg ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>
            )}

            {mode === 'chmod-calculator' && (
              <div className="lg:col-span-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted mr-1">
                  Presets:
                </span>
                {[
                  { code: '755', label: '755 (Executable)' },
                  { code: '644', label: '644 (Standard File)' },
                  { code: '600', label: '600 (Private Key)' },
                  { code: '777', label: '777 (Full Access)' }
                ].map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => setInput(preset.code)}
                    className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                      input.trim() === preset.code ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            {mode === 'cron-explainer' && (
              <div className="lg:col-span-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted mr-1">
                  Presets:
                </span>
                {[
                  { expr: '*/5 * * * *', label: 'Every 5 min (*/5 * * * *)' },
                  { expr: '0 0 * * *', label: 'Midnight Daily (0 0 * * *)' },
                  { expr: '0 * * * *', label: 'Hourly (0 * * * *)' },
                  { expr: '0 9 * * 1', label: 'Mon 9 AM (0 9 * * 1)' }
                ].map((preset) => (
                  <button
                    key={preset.expr}
                    type="button"
                    onClick={() => setInput(preset.expr)}
                    className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                      input.trim() === preset.expr ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="fk-codec-input"
                className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
                className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
