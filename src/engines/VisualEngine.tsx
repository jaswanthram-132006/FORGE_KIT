import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Palette,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  Upload,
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
import {
  extractDominantColorsFromRgba,
  generateColorPalette,
  generateSvgBlobPath,
  generateSvgWavePath,
  generateTailwindScale,
  simulateColorBlindnessHex,
  type ColorBlindType,
  type PaletteScheme
} from './logic/extras';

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
  | 'aspect-ratio-calculator'
  | 'palette-generator'
  | 'image-palette'
  | 'grid-flex-generator'
  | 'clip-animation-generator'
  | 'svg-blob-wave'
  | 'tailwind-shades'
  | 'color-blindness-sim';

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

  // Palette & Image Palette state
  const [paletteScheme, setPaletteScheme] = useState<PaletteScheme>('analogous');
  const [imagePaletteColors, setImagePaletteColors] = useState<string[]>([
    '#38bdf8',
    '#818cf8',
    '#c084fc',
    '#f472b6',
    '#0f172a'
  ]);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // CSS Grid / Flexbox state
  const [layoutKind, setLayoutKind] = useState<'grid' | 'flex'>('grid');
  const [layoutCols, setLayoutCols] = useState<number>(3);
  const [layoutGap, setLayoutGap] = useState<number>(16);
  const [layoutJustify, setLayoutJustify] = useState<'flex-start' | 'center' | 'space-between' | 'space-evenly'>('space-between');
  const [layoutAlign, setLayoutAlign] = useState<'stretch' | 'center' | 'flex-start'>('center');

  // Clip-path & Keyframes state
  const [clipPreset, setClipPreset] = useState<string>('polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)');
  const [animPreset, setAnimPreset] = useState<'pulse' | 'float' | 'spin' | 'bounce'>('float');
  const [animDuration, setAnimDuration] = useState<number>(2.4);

  // SVG Blob / Wave state
  const [svgKind, setSvgKind] = useState<'blob' | 'wave'>('blob');
  const [blobPoints, setBlobPoints] = useState<number>(8);
  const [blobVariance, setBlobVariance] = useState<number>(0.25);
  const [blobSeed, setBlobSeed] = useState<number>(42);
  const [waveAmplitude, setWaveAmplitude] = useState<number>(48);
  const [waveFreq, setWaveFreq] = useState<number>(2);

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

  const paletteSwatches = useMemo(() => {
    if (mode !== 'palette-generator') return [];
    return generateColorPalette(parsedColor.hex, paletteScheme);
  }, [mode, parsedColor.hex, paletteScheme]);

  const tailwindShades = useMemo(() => {
    if (mode !== 'tailwind-shades') return [];
    return generateTailwindScale(parsedColor.hex);
  }, [mode, parsedColor.hex]);

  const svgMarkup = useMemo(() => {
    if (mode !== 'svg-blob-wave') return '';
    if (svgKind === 'blob') {
      const d = generateSvgBlobPath(blobPoints, blobVariance, blobSeed);
      return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <path fill="${parsedColor.hex}" d="${d}" />\n</svg>`;
    }
    const d = generateSvgWavePath(waveAmplitude, waveFreq, blobSeed * 0.4);
    return `<svg viewBox="0 0 1200 220" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">\n  <path fill="${parsedColor.hex}" d="${d}" />\n</svg>`;
  }, [mode, svgKind, blobPoints, blobVariance, blobSeed, waveAmplitude, waveFreq, parsedColor.hex]);

  const handleImagePaletteUpload = (file: File | undefined) => {
    if (!file || typeof window === 'undefined') return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      setImagePreviewUrl(url);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 96 / Math.max(img.width, img.height, 1));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const colors = extractDominantColorsFromRgba(data, 6);
        if (colors.length > 0) setImagePaletteColors(colors);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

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
      case 'palette-generator':
        return paletteSwatches.map((hex, i) => `--palette-${i + 1}: ${hex};`).join('\n');
      case 'image-palette':
        return imagePaletteColors.map((c, idx) => `--img-color-${idx + 1}: ${c};`).join('\n');
      case 'grid-flex-generator':
        return layoutKind === 'grid'
          ? `display: grid;\ngrid-template-columns: repeat(${layoutCols}, minmax(0, 1fr));\ngap: ${layoutGap}px;\nalign-items: ${layoutAlign};`
          : `display: flex;\nflex-wrap: wrap;\ngap: ${layoutGap}px;\njustify-content: ${layoutJustify};\nalign-items: ${layoutAlign};`;
      case 'clip-animation-generator':
        return `clip-path: ${clipPreset};\nanimation: fk-${animPreset} ${animDuration}s ease-in-out infinite;\n\n@keyframes fk-${animPreset} {\n  0%, 100% { transform: ${animPreset === 'spin' ? 'rotate(0deg)' : 'translateY(0) scale(1)'}; }\n  50% { transform: ${
          animPreset === 'spin'
            ? 'rotate(180deg)'
            : animPreset === 'pulse'
            ? 'scale(1.06)'
            : animPreset === 'bounce'
            ? 'translateY(-14px)'
            : 'translateY(-8px)'
        }; }\n}`;
      case 'svg-blob-wave':
        return svgMarkup;
      case 'tailwind-shades':
        return `// Tailwind v3/v4 color scale for ${parsedColor.hex}\n{\n${tailwindShades
          .map((s) => `  ${s.stop}: '${s.hex}'`)
          .join(',\n')}\n}`;
      case 'color-blindness-sim':
        return (['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as ColorBlindType[])
          .map((t) => `${t}: ${simulateColorBlindnessHex(parsedColor.hex, t)}`)
          .join('\n');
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
    aspectInfo,
    paletteSwatches,
    imagePaletteColors,
    layoutKind,
    layoutCols,
    layoutGap,
    layoutJustify,
    layoutAlign,
    clipPreset,
    animPreset,
    animDuration,
    svgMarkup,
    tailwindShades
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
          <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 fk-icon-accent" />
            <span>VISUAL ENGINE · {mode.toUpperCase()}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(cssOutput, 'css', 'CSS')}
              className="fk-btn-primary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              {copiedId === 'css' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'css' ? 'Copied' : 'Copy CSS'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium fk-text-primary"
            >
              <RotateCcw className="w-3.5 h-3.5 fk-text-muted" />
              <span>Reset</span>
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
                    className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
                    <span className="w-6 font-mono text-xs font-bold uppercase fk-text-muted">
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
                      className="flex-1 cursor-pointer"
                    />
                    <span className="w-9 text-right font-mono text-xs font-semibold fk-text-primary">
                      {parsedColor.rgb[channel]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="w-6 font-mono text-xs font-bold uppercase fk-text-muted">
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
                  className="flex-1 cursor-pointer"
                />
                <span className="w-9 text-right font-mono text-xs font-semibold fk-text-primary">
                  {parsedColor.hsl.l}%
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div
                className="glass h-32 rounded-3xl flex items-end p-4"
                style={{ backgroundColor: parsedColor.hex }}
              >
                <span className="px-3 py-1 rounded-full font-mono text-xs font-bold text-[#202321] bg-white/85">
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
                      <div className="text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                        {fmt.label}
                      </div>
                      <div className="font-mono text-sm font-bold fk-text-primary truncate">
                        {fmt.value}
                      </div>
                    </div>
                    {copiedId === fmt.id ? (
                      <Check className="w-4 h-4 fk-icon-accent shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 fk-icon-accent shrink-0" />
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
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
                className="glass-pill w-full py-2 inline-flex items-center justify-center gap-2 text-xs font-semibold fk-text-primary"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 fk-icon-accent" />
                <span>Swap Foreground &amp; Background</span>
              </button>

              <div className="space-y-2">
                <label
                  htmlFor="fk-bg-hex"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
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
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <div className="glass fk-active-surface p-4 col-span-2 sm:col-span-3 lg:col-span-1">
                    <div className="text-xs fk-text-muted">Ratio</div>
                    <div className="font-display text-xl font-bold fk-text-primary">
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
                      <div className="text-[11px] fk-text-muted">
                        {item.label}
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          item.pass
                            ? 'text-emerald-700 dark:text-[#39FF14]'
                            : 'text-rose-600 dark:text-rose-400'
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
                    className={`py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                      gradType === t
                        ? 'fk-active-surface'
                        : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {gradType !== 'radial' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold fk-text-primary">
                    <span className="fk-text-muted uppercase tracking-wider">Angle</span>
                    <span>{gradAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={gradAngle}
                    onChange={(e) => setGradAngle(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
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
                    className="glass-pill px-2.5 py-1 inline-flex items-center gap-1 text-xs font-semibold fk-text-primary"
                  >
                    <Plus className="w-3 h-3 fk-icon-accent" />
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
                      className="flex-1 cursor-pointer"
                    />
                    <span className="w-10 text-right font-mono text-xs fk-text-primary">{stop.position}%</span>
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
                  <div className="text-xs font-semibold fk-text-secondary">
                    {ctrl.label}
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={ctrl.value}
                    onChange={(e) => ctrl.onChange(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold fk-text-secondary">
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
                className="relative h-64 rounded-3xl overflow-hidden flex items-center justify-center p-6 border fk-divider"
                style={{
                  background:
                    'linear-gradient(135deg, #202321 0%, #B89B72 52%, #718078 100%)'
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
                  <div className="font-display font-bold text-lg">Glassmorphism Preview</div>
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
                  <div className="text-xs font-semibold fk-text-secondary">
                    {ctrl.label}
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={ctrl.value}
                    onChange={(e) => ctrl.set(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              ))}

              <div className="space-y-1">
                <div className="text-xs font-semibold fk-text-secondary">
                  Opacity ({shadowOpacity.toFixed(2)})
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={shadowOpacity}
                  onChange={(e) => setShadowOpacity(Number(e.target.value))}
                  className="w-full cursor-pointer"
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
                    shadowInset ? 'fk-active-surface' : 'fk-text-secondary'
                  }`}
                >
                  Inset: {shadowInset ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="glass h-64 flex items-center justify-center p-6">
                <div
                  className="glass w-48 max-w-full h-32 flex items-center justify-center font-display font-bold text-sm fk-text-primary"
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
                  <div className="text-xs font-semibold fk-text-secondary">{c.label}</div>
                  <input
                    type="range"
                    min={0}
                    max={96}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              ))}
            </div>
            <div className="lg:col-span-7 glass h-60 flex items-center justify-center p-6">
              <div
                className="w-48 max-w-full h-40 border border-[#B89B72] dark:border-[#39FF14]/60 bg-[#B89B72]/35 dark:bg-[#39FF14]/20"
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
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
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
                  <div className="text-xs font-semibold fk-text-secondary">{c.label}</div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="color"
                  value={tsColor}
                  onChange={(e) => setTsColor(e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer bg-transparent border-0 shrink-0"
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={tsOpacity}
                  onChange={(e) => setTsOpacity(Number(e.target.value))}
                  className="flex-1 min-w-[120px] max-w-44 cursor-pointer"
                />
              </div>
            </div>
            <div className="lg:col-span-7 glass h-48 flex items-center justify-center p-6">
              <div
                className="font-display text-3xl sm:text-4xl font-bold fk-text-primary"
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
                  <div className="text-xs font-semibold fk-text-secondary">{c.label}</div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    value={c.val}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full cursor-pointer"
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
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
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
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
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
            <div className="glass fk-active-surface p-4 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">Simplified Ratio</span>
              <div className="font-display text-2xl font-bold fk-text-accent">
                {aspectInfo.ratioText} ({aspectInfo.decimal})
              </div>
            </div>
          </div>
        )}

        {/* Palette Generator */}
        {mode === 'palette-generator' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold">
                <span>Base Color</span>
                <input
                  type="color"
                  value={parsedColor.hex}
                  onChange={(e) => setHexInput(e.target.value)}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
                <span className="font-mono">{parsedColor.hex}</span>
              </label>
              <div className="glass-pill p-1 flex flex-wrap gap-1">
                {(['complementary', 'analogous', 'triadic', 'tetradic', 'monochromatic'] as PaletteScheme[]).map(
                  (scheme) => (
                    <button
                      key={scheme}
                      type="button"
                      onClick={() => setPaletteScheme(scheme)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize border transition-colors ${
                        paletteScheme === scheme ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                      }`}
                    >
                      {scheme}
                    </button>
                  )
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {paletteSwatches.map((hex, idx) => (
                <button
                  key={`${hex}-${idx}`}
                  type="button"
                  onClick={() => copyText(hex, `pal-${idx}`, `Swatch ${idx + 1}`)}
                  className="glass-interactive rounded-2xl overflow-hidden text-left"
                >
                  <div className="h-24 w-full" style={{ backgroundColor: hex }} />
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                      Swatch {idx + 1}
                    </div>
                    <div className="font-mono font-bold text-sm fk-text-primary">{hex}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Palette from Image */}
        {mode === 'image-palette' && (
          <div className="space-y-5">
            <div className="glass p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-display font-bold text-base fk-text-primary">
                  Extract Colors Locally from Image
                </div>
                <p className="text-xs fk-text-muted">
                  Analyzes pixels on an HTML5 Canvas — your photo never leaves the browser.
                </p>
              </div>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImagePaletteUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="fk-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <Upload className="w-4 h-4" />
                <span>Choose Image</span>
              </button>
            </div>
            {imagePreviewUrl && (
              <img
                src={imagePreviewUrl}
                alt="Uploaded sample"
                className="max-h-52 rounded-2xl object-contain mx-auto border fk-divider"
              />
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {imagePaletteColors.map((c, idx) => (
                <button
                  key={`${c}-${idx}`}
                  type="button"
                  onClick={() => copyText(c, `img-${idx}`, 'Color')}
                  className="glass-interactive rounded-2xl overflow-hidden text-left"
                >
                  <div className="h-20 w-full" style={{ backgroundColor: c }} />
                  <div className="p-2.5 font-mono text-xs font-bold fk-text-primary flex items-center justify-between">
                    <span>{c}</span>
                    <Copy className="w-3.5 h-3.5 fk-icon-accent" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CSS Grid / Flexbox Generator */}
        {mode === 'grid-flex-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="glass-pill p-1 inline-flex gap-1">
                {(['grid', 'flex'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setLayoutKind(kind)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase border ${
                      layoutKind === kind ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {kind === 'grid' ? 'CSS Grid' : 'Flexbox'}
                  </button>
                ))}
              </div>
              {layoutKind === 'grid' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold fk-text-secondary">
                    Columns ({layoutCols})
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    value={layoutCols}
                    onChange={(e) => setLayoutCols(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-semibold fk-text-secondary">Gap ({layoutGap}px)</span>
                <input
                  type="range"
                  min={4}
                  max={40}
                  value={layoutGap}
                  onChange={(e) => setLayoutGap(Number(e.target.value))}
                  className="w-full"
                />
              </label>
              {layoutKind === 'flex' && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold fk-text-secondary">Justify Content</span>
                  <select
                    value={layoutJustify}
                    onChange={(e) =>
                      setLayoutJustify(e.target.value as 'flex-start' | 'center' | 'space-between' | 'space-evenly')
                    }
                    className="glass-input w-full px-3 py-2 text-xs font-semibold"
                  >
                    {['flex-start', 'center', 'space-between', 'space-evenly'].map((j) => (
                      <option key={j} value={j} className="fk-select-option">
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <span className="text-xs font-semibold fk-text-secondary">Align Items</span>
                <select
                  value={layoutAlign}
                  onChange={(e) => setLayoutAlign(e.target.value as 'stretch' | 'center' | 'flex-start')}
                  className="glass-input w-full px-3 py-2 text-xs font-semibold"
                >
                  {['stretch', 'center', 'flex-start'].map((a) => (
                    <option key={a} value={a} className="fk-select-option">
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 glass p-5 min-h-[240px]">
              <div
                style={
                  layoutKind === 'grid'
                    ? {
                        display: 'grid',
                        gridTemplateColumns: `repeat(${layoutCols}, minmax(0, 1fr))`,
                        gap: `${layoutGap}px`,
                        alignItems: layoutAlign
                      }
                    : {
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: `${layoutGap}px`,
                        justifyContent: layoutJustify,
                        alignItems: layoutAlign
                      }
                }
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="glass fk-active-surface px-5 py-4 rounded-2xl text-center font-display font-bold text-sm"
                  >
                    Item {n}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Clip-Path & Keyframe Animation Generator */}
        {mode === 'clip-animation-generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Polygon / Shape Presets
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Triangle', val: 'polygon(50% 0%, 0% 100%, 100% 100%)' },
                    { label: 'Pentagon', val: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)' },
                    { label: 'Hexagon', val: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)' },
                    { label: 'Star', val: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' },
                    { label: 'Diamond', val: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }
                  ].map((sh) => (
                    <button
                      key={sh.label}
                      type="button"
                      onClick={() => setClipPreset(sh.val)}
                      className={`glass-pill px-3 py-1.5 text-xs font-semibold ${
                        clipPreset === sh.val ? 'fk-active-surface' : 'fk-text-secondary'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                  Keyframe Animation
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['float', 'pulse', 'bounce', 'spin'] as const).map((anim) => (
                    <button
                      key={anim}
                      type="button"
                      onClick={() => setAnimPreset(anim)}
                      className={`glass-pill px-3 py-1.5 text-xs font-semibold capitalize ${
                        animPreset === anim ? 'fk-active-surface' : 'fk-text-secondary'
                      }`}
                    >
                      {anim}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold fk-text-secondary">
                  Duration ({animDuration}s)
                </span>
                <input
                  type="range"
                  min={0.6}
                  max={6}
                  step={0.2}
                  value={animDuration}
                  onChange={(e) => setAnimDuration(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
            <div className="lg:col-span-7 glass h-64 flex items-center justify-center p-6">
              <div
                className="w-36 h-36 shadow-xl transition-transform"
                style={{
                  background: 'linear-gradient(135deg, #38bdf8, #a855f7, #f472b6)',
                  clipPath: clipPreset
                }}
              />
            </div>
          </div>
        )}

        {/* SVG Blob / Wave Generator */}
        {mode === 'svg-blob-wave' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 glass p-5 space-y-4">
              <div className="glass-pill p-1 inline-flex gap-1">
                {(['blob', 'wave'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setSvgKind(kind)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase border ${
                      svgKind === kind ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                    }`}
                  >
                    {kind}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-3 text-xs font-semibold">
                <span>Fill Color</span>
                <input
                  type="color"
                  value={parsedColor.hex}
                  onChange={(e) => setHexInput(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              {svgKind === 'blob' ? (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold fk-text-secondary">Points ({blobPoints})</span>
                    <input
                      type="range"
                      min={4}
                      max={14}
                      value={blobPoints}
                      onChange={(e) => setBlobPoints(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold fk-text-secondary">
                      Organic Variance ({blobVariance})
                    </span>
                    <input
                      type="range"
                      min={0.05}
                      max={0.45}
                      step={0.05}
                      value={blobVariance}
                      onChange={(e) => setBlobVariance(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold fk-text-secondary">
                      Amplitude ({waveAmplitude}px)
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={85}
                      value={waveAmplitude}
                      onChange={(e) => setWaveAmplitude(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold fk-text-secondary">
                      Frequency ({waveFreq})
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={waveFreq}
                      onChange={(e) => setWaveFreq(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                </>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setBlobSeed((s) => s + 1)}
                  className="glass-pill px-3.5 py-2 text-xs font-semibold fk-text-primary"
                >
                  Randomize Shape
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `forgekit-${svgKind}.svg`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="fk-btn-primary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SVG</span>
                </button>
              </div>
            </div>
            <div className="lg:col-span-7 glass p-5 h-64 flex items-center justify-center">
              {svgKind === 'blob' ? (
                <svg viewBox="0 0 200 200" className="w-52 h-52">
                  <path fill={parsedColor.hex} d={generateSvgBlobPath(blobPoints, blobVariance, blobSeed)} />
                </svg>
              ) : (
                <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="w-full h-44 rounded-xl">
                  <path
                    fill={parsedColor.hex}
                    d={generateSvgWavePath(waveAmplitude, waveFreq, blobSeed * 0.4)}
                  />
                </svg>
              )}
            </div>
          </div>
        )}

        {/* Tailwind Shade Scale */}
        {mode === 'tailwind-shades' && (
          <div className="space-y-4">
            <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold w-fit">
              <span>Base Color (500)</span>
              <input
                type="color"
                value={parsedColor.hex}
                onChange={(e) => setHexInput(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
              <span className="font-mono">{parsedColor.hex}</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {tailwindShades.map((sh) => (
                <button
                  key={sh.stop}
                  type="button"
                  onClick={() => copyText(sh.hex, `tw-${sh.stop}`, `Shade ${sh.stop}`)}
                  className="glass-interactive rounded-2xl overflow-hidden text-left"
                >
                  <div className="h-16 w-full" style={{ backgroundColor: sh.hex }} />
                  <div className="p-2.5">
                    <div className="text-xs font-bold fk-text-primary">{sh.stop}</div>
                    <div className="font-mono text-[11px] fk-text-muted">{sh.hex}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Color-Blindness Simulator */}
        {mode === 'color-blindness-sim' && (
          <div className="space-y-4">
            <label className="glass-pill px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-semibold w-fit">
              <span>Test Primary Color</span>
              <input
                type="color"
                value={parsedColor.hex}
                onChange={(e) => setHexInput(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
              <span className="font-mono">{parsedColor.hex}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {([
                { type: 'normal', label: 'Normal Vision' },
                { type: 'protanopia', label: 'Protanopia (No Red)' },
                { type: 'deuteranopia', label: 'Deuteranopia (No Green)' },
                { type: 'tritanopia', label: 'Tritanopia (No Blue)' },
                { type: 'achromatopsia', label: 'Achromatopsia (Mono)' }
              ] as Array<{ type: ColorBlindType; label: string }>).map((item) => {
                const simHex = simulateColorBlindnessHex(parsedColor.hex, item.type);
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => copyText(simHex, `cb-${item.type}`, item.label)}
                    className="glass-interactive rounded-2xl overflow-hidden text-left"
                  >
                    <div className="h-24 w-full" style={{ backgroundColor: simHex }} />
                    <div className="p-3 space-y-0.5">
                      <div className="text-xs font-bold fk-text-primary">{item.label}</div>
                      <div className="font-mono text-xs fk-text-muted">{simHex}</div>
                    </div>
                  </button>
                );
              })}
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
