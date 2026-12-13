import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Palette,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  XCircle
} from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
import {
  calculateAspectRatioInfo,
  generateBorderRadiusCss,
  generateBoxShadowCss,
  generateBoxShadowValue,
  generateClampCss,
  generateCssFilterCss,
  generateCssFilterValue,
  generateGlassmorphismCss,
  generateGradientCss,
  generateGradientValue,
  generateTextShadowCss,
  generateTextShadowValue,
  getContrastRatio,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
  type GradientStop
} from './logic/visual';

export type VisualToolMode =
  | 'color-converter'
  | 'wcag-contrast'
  | 'gradient-generator'
  | 'glassmorphism-generator'
  | 'box-shadow-generator'
  | 'border-radius-generator'
  | 'clamp-generator'
  | 'text-shadow-generator'
  | 'css-filter-generator'
  | 'aspect-ratio-calculator';

interface VisualEngineConfig {
  mode: VisualToolMode;
  defaultHex?: string;
  defaultFg?: string;
  defaultBg?: string;
  defaultGradType?: 'linear' | 'radial' | 'conic';
}

interface VisualEngineProps {
  tool: ToolDefinition;
}

export function VisualEngine({ tool }: VisualEngineProps) {
  const config = tool.config as unknown as VisualEngineConfig;
  const mode = config.mode ?? 'color-converter';
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [hexInput, setHexInput] = useState<string>(
    () => searchParams.get('hex') ?? config.defaultHex ?? '#38bdf8'
  );
  const [fgHex, setFgHex] = useState<string>(
    () => searchParams.get('fg') ?? config.defaultFg ?? '#f8fafc'
  );
  const [bgHex, setBgHex] = useState<string>(
    () => searchParams.get('bg') ?? config.defaultBg ?? '#0f172a'
  );

  const [gradType, setGradType] = useState<'linear' | 'radial' | 'conic'>(
    config.defaultGradType ?? 'linear'
  );
  const [gradAngle, setGradAngle] = useState<number>(135);
  const [gradStops, setGradStops] = useState<GradientStop[]>([
    { color: '#38bdf8', position: 0 },
    { color: '#a855f7', position: 50 },
    { color: '#f472b6', position: 100 }
  ]);

  const [glassBlur, setGlassBlur] = useState<number>(22);
  const [glassOpacity, setGlassOpacity] = useState<number>(0.12);
  const [glassSaturation, setGlassSaturation] = useState<number>(180);
  const [glassBorderOpacity, setGlassBorderOpacity] = useState<number>(0.24);
  const [glassRadius, setGlassRadius] = useState<number>(24);
  const [glassTint, setGlassTint] = useState<string>('#ffffff');

  const [shadowX, setShadowX] = useState<number>(0);
  const [shadowY, setShadowY] = useState<number>(16);
  const [shadowBlur, setShadowBlur] = useState<number>(40);
  const [shadowSpread, setShadowSpread] = useState<number>(-4);
  const [shadowColor, setShadowColor] = useState<string>('#38bdf8');
  const [shadowOpacity, setShadowOpacity] = useState<number>(0.35);
  const [shadowInset, setShadowInset] = useState<boolean>(false);

  // Border-radius state
  const [brTopLeft, setBrTopLeft] = useState<number>(24);
  const [brTopRight, setBrTopRight] = useState<number>(24);
  const [brBottomRight, setBrBottomRight] = useState<number>(24);
  const [brBottomLeft, setBrBottomLeft] = useState<number>(24);

  // Clamp state
  const [clampMinFont, setClampMinFont] = useState<number>(18);
  const [clampMaxFont, setClampMaxFont] = useState<number>(48);
  const [clampMinVw, setClampMinVw] = useState<number>(360);
  const [clampMaxVw, setClampMaxVw] = useState<number>(1280);

  // Text-shadow state
  const [tsX, setTsX] = useState<number>(0);
  const [tsY, setTsY] = useState<number>(4);
  const [tsBlur, setTsBlur] = useState<number>(16);
  const [tsColor, setTsColor] = useState<string>('#38bdf8');
  const [tsOpacity, setTsOpacity] = useState<number>(0.55);

  // CSS Filter state
  const [fBlur, setFBlur] = useState<number>(0);
  const [fBrightness, setFBrightness] = useState<number>(110);
  const [fContrast, setFContrast] = useState<number>(110);
  const [fSaturate, setFSaturate] = useState<number>(130);
  const [fGrayscale, setFGrayscale] = useState<number>(0);
  const [fHue, setFHue] = useState<number>(0);

  // Aspect Ratio state
  const [arWidth, setArWidth] = useState<number>(1920);
  const [arHeight, setArHeight] = useState<number>(1080);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(searchParams.get('hex') ?? config.defaultHex ?? '#38bdf8');
    setFgHex(searchParams.get('fg') ?? config.defaultFg ?? '#f8fafc');
    setBgHex(searchParams.get('bg') ?? config.defaultBg ?? '#0f172a');
    setGradType(config.defaultGradType ?? 'linear');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  const parsedColor = useMemo(() => {
    const norm = normalizeHex(hexInput) ?? '#38bdf8';
    const rgb = hexToRgb(norm)!;
    const hsl = rgbToHsl(rgb);
    const oklch = rgbToOklch(rgb);
    return {
      hex: norm,
      rgb,
      hsl,
      oklch,
      cssRgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      cssHsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      cssOklch: `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`
    };
  }, [hexInput]);

  const contrastResult = useMemo(() => getContrastRatio(fgHex, bgHex), [fgHex, bgHex]);

  const aspectInfo = useMemo(
    () => calculateAspectRatioInfo(arWidth, arHeight),
    [arWidth, arHeight]
  );

  const cssOutput = useMemo(() => {
    switch (mode) {
      case 'color-converter':
        return [
          `/* Color Formats */`,
          `--color-hex: ${parsedColor.hex};`,
          `--color-rgb: ${parsedColor.cssRgb};`,
          `--color-hsl: ${parsedColor.cssHsl};`,
          `--color-oklch: ${parsedColor.cssOklch};`
        ].join('\n');
      case 'wcag-contrast':
        return `color: ${normalizeHex(fgHex) ?? fgHex};\nbackground-color: ${normalizeHex(bgHex) ?? bgHex}; /* Contrast ${contrastResult?.formatted ?? ''} */`;
      case 'gradient-generator':
        return generateGradientCss({
          type: gradType,
          angle: gradAngle,
          stops: gradStops
        });
      case 'glassmorphism-generator':
        return generateGlassmorphismCss({
          blur: glassBlur,
          opacity: glassOpacity,
          saturation: glassSaturation,
          borderOpacity: glassBorderOpacity,
          borderRadius: glassRadius,
          tintHex: glassTint
        });
      case 'box-shadow-generator':
        return generateBoxShadowCss({
          x: shadowX,
          y: shadowY,
          blur: shadowBlur,
          spread: shadowSpread,
          color: shadowColor,
          opacity: shadowOpacity,
          inset: shadowInset
        });
      case 'border-radius-generator':
        return generateBorderRadiusCss({
          topLeft: brTopLeft,
          topRight: brTopRight,
          bottomRight: brBottomRight,
          bottomLeft: brBottomLeft
        });
      case 'clamp-generator':
        return generateClampCss({
          minFontPx: clampMinFont,
          maxFontPx: clampMaxFont,
          minViewportPx: clampMinVw,
          maxViewportPx: clampMaxVw
        });
      case 'text-shadow-generator':
        return generateTextShadowCss({
          x: tsX,
          y: tsY,
          blur: tsBlur,
          color: tsColor,
          opacity: tsOpacity
        });
      case 'css-filter-generator':
        return generateCssFilterCss({
          blur: fBlur,
          brightness: fBrightness,
          contrast: fContrast,
          saturate: fSaturate,
          grayscale: fGrayscale,
          hueRotate: fHue
        });
      case 'aspect-ratio-calculator':
        return `${aspectInfo.css} /* ${aspectInfo.ratioText} (${aspectInfo.decimal}) */`;
    }
  }, [
    mode,
    parsedColor,
    fgHex,
    bgHex,
    contrastResult,
    gradType,
    gradAngle,
    gradStops,
    glassBlur,
    glassOpacity,
    glassSaturation,
    glassBorderOpacity,
    glassRadius,
    glassTint,
    shadowX,
    shadowY,
    shadowBlur,
    shadowSpread,
    shadowColor,
    shadowOpacity,
    shadowInset,
    brTopLeft,
    brTopRight,
    brBottomRight,
    brBottomLeft,
    clampMinFont,
    clampMaxFont,
    clampMinVw,
    clampMaxVw,
    tsX,
    tsY,
    tsBlur,
    tsColor,
    tsOpacity,
    fBlur,
    fBrightness,
    fContrast,
    fSaturate,
    fGrayscale,
    fHue,
    aspectInfo
  ]);

  const copyText = async (text: string, id = 'css', label = 'CSS') => {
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
    setHexInput(config.defaultHex ?? '#38bdf8');
    setFgHex(config.defaultFg ?? '#f8fafc');
    setBgHex(config.defaultBg ?? '#0f172a');
    setGradType(config.defaultGradType ?? 'linear');
    setGradAngle(135);
    setBrTopLeft(24);
    setBrTopRight(24);
    setBrBottomRight(24);
    setBrBottomLeft(24);
    setSearchParams({}, { replace: true });
    showToast('Reset visual controls', 'info');
  };

  const handleShareUrl = async () => {
    const params = new URLSearchParams();
    if (mode === 'color-converter') params.set('hex', parsedColor.hex);
    if (mode === 'wcag-contrast') {
      params.set('fg', normalizeHex(fgHex) ?? fgHex);
      params.set('bg', normalizeHex(bgHex) ?? bgHex);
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

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="glass-pill px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 inline-flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" />
            <span>VISUAL ENGINE · {mode.toUpperCase()}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(cssOutput, 'css', 'CSS')}
              className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              {copiedId === 'css' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              )}
              <span>{copiedId === 'css' ? 'Copied' : 'Copy CSS'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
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

        {/* Color Converter */}
        {mode === 'color-converter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={parsedColor.hex}
                  onChange={(e) => setHexInput(e.target.value)}
                  aria-label="Pick color"
                  className="w-14 h-12 rounded-xl cursor-pointer bg-transparent border-0"
                />
                <div className="flex-1 space-y-1">
                  <label
                    htmlFor="fk-hex-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                  >
                    HEX Color
                  </label>
                  <input
                    id="fk-hex-input"
                    type="text"
                    value={hexInput}
                    onChange={(e) => setHexInput(e.target.value)}
                    className="glass-input w-full px-3.5 py-2 font-mono text-sm font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                {(['r', 'g', 'b'] as const).map((channel) => (
                  <div key={channel} className="flex items-center gap-3">
                    <span className="w-6 font-mono text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                      {channel}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={255}
                      value={parsedColor.rgb[channel]}
                      onChange={(e) =>
                        setHexInput(
                          rgbToHex({
                            ...parsedColor.rgb,
                            [channel]: Number(e.target.value)
                          })
                        )
                      }
                      className="flex-1 accent-cyan-400 cursor-pointer"
                    />
                    <span className="w-9 text-right font-mono text-xs font-semibold">
                      {parsedColor.rgb[channel]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="w-6 font-mono text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  L
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={parsedColor.hsl.l}
                  onChange={(e) =>
                    setHexInput(
                      rgbToHex(
                        hslToRgb({
                          ...parsedColor.hsl,
                          l: Number(e.target.value)
                        })
                      )
                    )
                  }
                  className="flex-1 accent-purple-400 cursor-pointer"
                />
                <span className="w-9 text-right font-mono text-xs font-semibold">
                  {parsedColor.hsl.l}%
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div
                className="glass h-32 rounded-3xl flex items-end p-4"
                style={{ backgroundColor: parsedColor.hex }}
              >
                <span className="glass-pill px-3 py-1 font-mono text-xs font-bold text-slate-900 bg-white/75">
                  {parsedColor.hex}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'hex', label: 'HEX', value: parsedColor.hex },
                  { id: 'rgb', label: 'RGB', value: parsedColor.cssRgb },
                  { id: 'hsl', label: 'HSL', value: parsedColor.cssHsl },
                  { id: 'oklch', label: 'OKLCH', value: parsedColor.cssOklch }
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => copyText(fmt.value, fmt.id, fmt.label)}
                    className="glass-interactive p-4 text-left flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        {fmt.label}
                      </div>
                      <div className="font-mono text-sm font-bold text-slate-900 dark:text-white truncate">
                        {fmt.value}
                      </div>
                    </div>
                    {copiedId === fmt.id ? (
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* WCAG Contrast Checker */}
        {mode === 'wcag-contrast' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="fk-fg-hex"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Foreground Text Color
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={normalizeHex(fgHex) ?? '#f8fafc'}
                    onChange={(e) => setFgHex(e.target.value)}
                    className="w-11 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <input
                    id="fk-fg-hex"
                    type="text"
                    value={fgHex}
                    onChange={(e) => setFgHex(e.target.value)}
                    className="glass-input flex-1 px-3 py-2 font-mono text-sm font-bold"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFgHex(bgHex);
                  setBgHex(fgHex);
                }}
                className="glass-pill w-full py-2 inline-flex items-center justify-center gap-2 text-xs font-semibold"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
                <span>Swap Foreground &amp; Background</span>
              </button>

              <div className="space-y-2">
                <label
                  htmlFor="fk-bg-hex"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Background Color
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={normalizeHex(bgHex) ?? '#0f172a'}
                    onChange={(e) => setBgHex(e.target.value)}
                    className="w-11 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <input
                    id="fk-bg-hex"
                    type="text"
                    value={bgHex}
                    onChange={(e) => setBgHex(e.target.value)}
                    className="glass-input flex-1 px-3 py-2 font-mono text-sm font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div
                className="glass p-6 sm:p-8 space-y-2"
                style={{
                  backgroundColor: normalizeHex(bgHex) ?? '#0f172a',
                  color: normalizeHex(fgHex) ?? '#f8fafc'
                }}
              >
                <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                  Live Readability Preview
                </div>
                <div className="font-display text-2xl font-bold">
                  Large Bold Heading (24px+)
                </div>
                <p className="text-sm leading-relaxed">
                  Normal body copy tested against WCAG 2.1 AA (4.5:1) and AAA (7.0:1) contrast
                  thresholds directly in your browser.
                </p>
              </div>

              {contrastResult && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="glass fk-gradient-border-active p-4 col-span-2 sm:col-span-1">
                    <div className="text-xs text-slate-600 dark:text-slate-300">Ratio</div>
                    <div className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {contrastResult.formatted}
                    </div>
                  </div>
                  {[
                    { label: 'AA Normal', pass: contrastResult.aaNormal },
                    { label: 'AAA Normal', pass: contrastResult.aaaNormal },
                    { label: 'AA Large', pass: contrastResult.aaLarge },
                    { label: 'AAA Large', pass: contrastResult.aaaLarge }
                  ].map((item) => (
                    <div key={item.label} className="glass p-3.5 space-y-1">
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {item.label}
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          item.pass
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {item.pass ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{item.pass ? 'PASS' : 'FAIL'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Gradient Generator */}
        {mode === 'gradient-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="glass-pill p-1 grid grid-cols-3 gap-1">
                {(['linear', 'radial', 'conic'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setGradType(t)}
                    className={`py-1.5 rounded-full text-xs font-semibold capitalize ${
                      gradType === t
                        ? 'fk-gradient-border-active border text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {gradType !== 'radial' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Angle</span>
                    <span>{gradAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={gradAngle}
                    onChange={(e) => setGradAngle(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Color Stops
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGradStops((prev) => [
                        ...prev,
                        { color: '#22d3ee', position: 100 }
                      ])
                    }
                    className="glass-pill px-2.5 py-1 inline-flex items-center gap-1 text-xs font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Stop</span>
                  </button>
                </div>

                {gradStops.map((stop, idx) => (
                  <div key={idx} className="glass p-2.5 flex items-center gap-2.5">
                    <input
                      type="color"
                      value={normalizeHex(stop.color) ?? '#38bdf8'}
                      onChange={(e) =>
                        setGradStops((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, color: e.target.value } : s
                          )
                        )
                      }
                      className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) =>
                        setGradStops((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, position: Number(e.target.value) } : s
                          )
                        )
                      }
                      className="flex-1 accent-purple-400 cursor-pointer"
                    />
                    <span className="w-10 text-right font-mono text-xs">{stop.position}%</span>
                    {gradStops.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setGradStops((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove stop"
                        className="glass-pill p-1 text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div
                className="glass h-64 rounded-3xl"
                style={{
                  background: generateGradientValue({
                    type: gradType,
                    angle: gradAngle,
                    stops: gradStops
                  })
                }}
              />
            </div>
          </div>
        )}

        {/* Glassmorphism */}
        {mode === 'glassmorphism-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-3.5">
              {[
                {
                  label: `Blur (${glassBlur}px)`,
                  min: 0,
                  max: 48,
                  step: 1,
                  value: glassBlur,
                  onChange: setGlassBlur
                },
                {
                  label: `Fill Opacity (${glassOpacity.toFixed(2)})`,
                  min: 0.02,
                  max: 0.65,
                  step: 0.01,
                  value: glassOpacity,
                  onChange: setGlassOpacity
                },
                {
                  label: `Saturation (${glassSaturation}%)`,
                  min: 100,
                  max: 240,
                  step: 5,
                  value: glassSaturation,
                  onChange: setGlassSaturation
                },
                {
                  label: `Border Opacity (${glassBorderOpacity.toFixed(2)})`,
                  min: 0,
                  max: 0.8,
                  step: 0.02,
                  value: glassBorderOpacity,
                  onChange: setGlassBorderOpacity
                },
                {
                  label: `Border Radius (${glassRadius}px)`,
                  min: 0,
                  max: 48,
                  step: 1,
                  value: glassRadius,
                  onChange: setGlassRadius
                }
              ].map((ctrl) => (
                <div key={ctrl.label} className="space-y-1">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {ctrl.label}
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={ctrl.value}
                    onChange={(e) => ctrl.onChange(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tint Color
                </span>
                <input
                  type="color"
                  value={glassTint}
                  onChange={(e) => setGlassTint(e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <div
                className="relative h-64 rounded-3xl overflow-hidden flex items-center justify-center p-6 border border-white/20"
                style={{
                  background:
                    'linear-gradient(135deg, #0b1020 0%, #38bdf8 35%, #a855f7 68%, #f472b6 100%)'
                }}
              >
                <div
                  className="w-full max-w-sm p-6 text-white"
                  style={{
                    backgroundColor: (() => {
                      const rgb = hexToRgb(glassTint) ?? { r: 255, g: 255, b: 255 };
                      return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${glassOpacity})`;
                    })(),
                    backdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                    WebkitBackdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                    border: `1px solid rgba(255, 255, 255, ${glassBorderOpacity})`,
                    borderRadius: `${glassRadius}px`,
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 40px rgba(0,0,0,0.25)'
                  }}
                >
                  <div className="font-display font-bold text-lg">Liquid Glass Preview</div>
                  <p className="text-xs text-white/85 mt-1">
                    Live backdrop-filter blur, specular border, and translucent tint.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Box-Shadow */}
        {mode === 'box-shadow-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-3.5">
              {[
                { label: `Offset X (${shadowX}px)`, min: -60, max: 60, value: shadowX, set: setShadowX },
                { label: `Offset Y (${shadowY}px)`, min: -60, max: 60, value: shadowY, set: setShadowY },
                { label: `Blur (${shadowBlur}px)`, min: 0, max: 100, value: shadowBlur, set: setShadowBlur },
                { label: `Spread (${shadowSpread}px)`, min: -40, max: 40, value: shadowSpread, set: setShadowSpread }
              ].map((ctrl) => (
                <div key={ctrl.label} className="space-y-1">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {ctrl.label}
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={ctrl.value}
                    onChange={(e) => ctrl.set(Number(e.target.value))}
                    className="w-full accent-purple-400 cursor-pointer"
                  />
                </div>
              ))}

              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Opacity ({shadowOpacity.toFixed(2)})
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={shadowOpacity}
                  onChange={(e) => setShadowOpacity(Number(e.target.value))}
                  className="w-full accent-purple-400 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <input
                  type="color"
                  value={shadowColor}
                  onChange={(e) => setShadowColor(e.target.value)}
                  aria-label="Shadow color"
                  className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
                />
                <button
                  type="button"
                  onClick={() => setShadowInset((p) => !p)}
                  className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                    shadowInset ? 'fk-gradient-border-active' : ''
                  }`}
                >
                  Inset: {shadowInset ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="glass h-64 flex items-center justify-center p-6">
                <div
                  className="glass w-48 h-32 flex items-center justify-center font-display font-bold text-sm"
                  style={{
                    boxShadow: generateBoxShadowValue({
                      x: shadowX,
                      y: shadowY,
                      blur: shadowBlur,
                      spread: shadowSpread,
                      color: shadowColor,
                      opacity: shadowOpacity,
                      inset: shadowInset
                    })
                  }}
                >
                  Shadow Preview
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Border Radius Generator */}
        {mode === 'border-radius-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-3.5">
              {[
                { label: `Top Left (${brTopLeft}px)`, val: brTopLeft, set: setBrTopLeft },
                { label: `Top Right (${brTopRight}px)`, val: brTopRight, set: setBrTopRight },
                { label: `Bottom Right (${brBottomRight}px)`, val: brBottomRight, set: setBrBottomRight },
                { label: `Bottom Left (${brBottomLeft}px)`, val: brBottomLeft, set: setBrBottomLeft }
              ].map((c) => (
                <div key={c.label} className="space-y-1">
                  <div className="text-xs font-semibold">{c.label}</div>
                  <input
                    type="range"
                    min={0}
                    max={96}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              ))}
            </div>
            <div className="lg:col-span-7 glass h-60 flex items-center justify-center p-6">
              <div
                className="w-48 h-40 border border-white/40 bg-gradient-to-br from-cyan-400/50 via-purple-500/40 to-pink-400/50"
                style={{
                  borderRadius: `${brTopLeft}px ${brTopRight}px ${brBottomRight}px ${brBottomLeft}px`
                }}
              />
            </div>
          </div>
        )}

        {/* Fluid Typography Clamp */}
        {mode === 'clamp-generator' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Min Font (px)', val: clampMinFont, set: setClampMinFont },
              { label: 'Max Font (px)', val: clampMaxFont, set: setClampMaxFont },
              { label: 'Min Viewport (px)', val: clampMinVw, set: setClampMinVw },
              { label: 'Max Viewport (px)', val: clampMaxVw, set: setClampMaxVw }
            ].map((f) => (
              <div key={f.label} className="glass p-4 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  {f.label}
                </span>
                <input
                  type="number"
                  value={f.val}
                  onChange={(e) => f.set(Number(e.target.value) || 1)}
                  className="glass-input w-full px-3 py-2 text-sm font-bold"
                />
              </div>
            ))}
          </div>
        )}

        {/* Text-Shadow Generator */}
        {mode === 'text-shadow-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-3">
              {[
                { label: `Offset X (${tsX}px)`, min: -30, max: 30, val: tsX, set: setTsX },
                { label: `Offset Y (${tsY}px)`, min: -30, max: 30, val: tsY, set: setTsY },
                { label: `Blur (${tsBlur}px)`, min: 0, max: 40, val: tsBlur, set: setTsBlur }
              ].map((c) => (
                <div key={c.label} className="space-y-1">
                  <div className="text-xs font-semibold">{c.label}</div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              ))}
              <div className="flex items-center justify-between">
                <input
                  type="color"
                  value={tsColor}
                  onChange={(e) => setTsColor(e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={tsOpacity}
                  onChange={(e) => setTsOpacity(Number(e.target.value))}
                  className="w-40 accent-purple-400 cursor-pointer"
                />
              </div>
            </div>
            <div className="lg:col-span-7 glass h-48 flex items-center justify-center p-6">
              <div
                className="font-display text-3xl sm:text-4xl font-bold"
                style={{
                  textShadow: generateTextShadowValue({
                    x: tsX,
                    y: tsY,
                    blur: tsBlur,
                    color: tsColor,
                    opacity: tsOpacity
                  })
                }}
              >
                ForgeKit Typography
              </div>
            </div>
          </div>
        )}

        {/* CSS Filter Preview */}
        {mode === 'css-filter-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-3">
              {[
                { label: `Blur (${fBlur}px)`, min: 0, max: 20, val: fBlur, set: setFBlur },
                { label: `Brightness (${fBrightness}%)`, min: 0, max: 200, val: fBrightness, set: setFBrightness },
                { label: `Contrast (${fContrast}%)`, min: 0, max: 200, val: fContrast, set: setFContrast },
                { label: `Saturate (${fSaturate}%)`, min: 0, max: 250, val: fSaturate, set: setFSaturate },
                { label: `Grayscale (${fGrayscale}%)`, min: 0, max: 100, val: fGrayscale, set: setFGrayscale },
                { label: `Hue Rotate (${fHue}deg)`, min: 0, max: 360, val: fHue, set: setFHue }
              ].map((c) => (
                <div key={c.label} className="space-y-1">
                  <div className="text-xs font-semibold">{c.label}</div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full accent-pink-400 cursor-pointer"
                  />
                </div>
              ))}
            </div>
            <div className="lg:col-span-7 glass h-60 flex items-center justify-center p-6">
              <div
                className="w-full h-full rounded-2xl flex items-center justify-center font-display text-xl font-bold text-white"
                style={{
                  background: 'linear-gradient(135deg, #38bdf8, #a855f7, #f472b6)',
                  filter: generateCssFilterValue({
                    blur: fBlur,
                    brightness: fBrightness,
                    contrast: fContrast,
                    saturate: fSaturate,
                    grayscale: fGrayscale,
                    hueRotate: fHue
                  })
                }}
              >
                Live CSS Filter Preview
              </div>
            </div>
          </div>
        )}

        {/* Aspect Ratio Calculator */}
        {mode === 'aspect-ratio-calculator' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="glass p-4 space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Width (px)
              </span>
              <input
                type="number"
                min={1}
                value={arWidth}
                onChange={(e) => setArWidth(Number(e.target.value) || 1)}
                className="glass-input w-full px-3 py-2 text-base font-bold"
              />
            </div>
            <div className="glass p-4 space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Height (px)
              </span>
              <input
                type="number"
                min={1}
                value={arHeight}
                onChange={(e) => setArHeight(Number(e.target.value) || 1)}
                className="glass-input w-full px-3 py-2 text-base font-bold"
              />
            </div>
            <div className="glass fk-gradient-border-active p-4 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider">Simplified Ratio</span>
              <div className="font-display text-2xl font-bold text-cyan-700 dark:text-cyan-300">
                {aspectInfo.ratioText} ({aspectInfo.decimal})
              </div>
            </div>
          </div>
        )}

        {/* Copyable CSS Output Block */}
        <pre className="glass-input p-4 font-mono text-xs sm:text-sm overflow-x-auto">
          {cssOutput}
        </pre>
      </section>
    </div>
  );
}

export default VisualEngine;
