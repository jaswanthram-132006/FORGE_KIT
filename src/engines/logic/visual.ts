export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface OklchColor {
  l: number; // 0..100 (%)
  c: number; // 0..0.4
  h: number; // 0..360 (deg)
}

export interface ContrastResult {
  ratio: number;
  formatted: string;
  aaNormal: boolean;
  aaaNormal: boolean;
  aaLarge: boolean;
  aaaLarge: boolean;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): RgbColor | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: clamp(Math.round((r1 + m) * 255), 0, 255),
    g: clamp(Math.round((g1 + m) * 255), 0, 255),
    b: clamp(Math.round((b1 + m) * 255), 0, 255)
  };
}

function srgbChannelToLinear(channel255: number): number {
  const c = clamp(channel255, 0, 255) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb(linear: number): number {
  const c = clamp(linear, 0, 1);
  const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(Math.round(srgb * 255), 0, 255);
}

export function rgbToOklch(rgb: RgbColor): OklchColor {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(a * a + bLab * bLab);
  let H = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Math.round(L * 1000) / 10,
    c: Math.round(C * 1000) / 1000,
    h: C < 0.0001 ? 0 : Math.round(H * 10) / 10
  };
}

export function oklchToRgb({ l, c, h }: OklchColor): RgbColor {
  const L = clamp(l, 0, 100) / 100;
  const C = Math.max(0, c);
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const bLab = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * bLab;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bLab;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bLab;

  const lCubed = l_ * l_ * l_;
  const mCubed = m_ * m_ * m_;
  const sCubed = s_ * s_ * s_;

  const rLin = +4.0767416621 * lCubed - 3.3077115913 * mCubed + 0.2309699292 * sCubed;
  const gLin = -1.2684380046 * lCubed + 2.6097574011 * mCubed - 0.3413193965 * sCubed;
  const bLin = -0.0041960863 * lCubed - 0.7034186147 * mCubed + 1.707614701 * sCubed;

  return {
    r: linearChannelToSrgb(rLin),
    g: linearChannelToSrgb(gLin),
    b: linearChannelToSrgb(bLin)
  };
}

export function getRelativeLuminance(rgb: RgbColor): number {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): ContrastResult | null {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return null;

  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);

  return {
    ratio,
    formatted: `${ratio.toFixed(2)}:1`,
    aaNormal: ratio >= 4.5,
    aaaNormal: ratio >= 7,
    aaLarge: ratio >= 3,
    aaaLarge: ratio >= 4.5
  };
}

export interface GlassmorphismOptions {
  blur: number;
  opacity: number; // 0..1
  saturation: number; // 100..220 (%)
  borderOpacity: number; // 0..1
  borderRadius: number; // px
  tintHex?: string;
}

export function generateGlassmorphismCss(opts: GlassmorphismOptions): string {
  const tint = hexToRgb(opts.tintHex ?? '#ffffff') ?? { r: 255, g: 255, b: 255 };
  const blur = clamp(Math.round(opts.blur), 0, 60);
  const opacity = clamp(opts.opacity, 0, 1).toFixed(2);
  const saturation = clamp(Math.round(opts.saturation), 100, 250);
  const borderOpacity = clamp(opts.borderOpacity, 0, 1).toFixed(2);
  const radius = clamp(Math.round(opts.borderRadius), 0, 64);

  return [
    `background: rgba(${tint.r}, ${tint.g}, ${tint.b}, ${opacity});`,
    `backdrop-filter: blur(${blur}px) saturate(${saturation}%);`,
    `-webkit-backdrop-filter: blur(${blur}px) saturate(${saturation}%);`,
    `border: 1px solid rgba(255, 255, 255, ${borderOpacity});`,
    `border-radius: ${radius}px;`,
    `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 12px 40px rgba(0, 0, 0, 0.25);`
  ].join('\n');
}

export interface GradientStop {
  color: string;
  position: number; // 0..100
}

export interface GradientOptions {
  type: 'linear' | 'radial' | 'conic';
  angle: number;
  stops: GradientStop[];
}

export function generateGradientValue(opts: GradientOptions): string {
  const stopsStr = opts.stops
    .map((s) => `${normalizeHex(s.color) ?? s.color} ${clamp(Math.round(s.position), 0, 100)}%`)
    .join(', ');
  const angle = Math.round(opts.angle);

  if (opts.type === 'radial') {
    return `radial-gradient(circle at center, ${stopsStr})`;
  }
  if (opts.type === 'conic') {
    return `conic-gradient(from ${angle}deg at 50% 50%, ${stopsStr})`;
  }
  return `linear-gradient(${angle}deg, ${stopsStr})`;
}

export function generateGradientCss(opts: GradientOptions): string {
  return `background: ${generateGradientValue(opts)};`;
}

export interface BoxShadowOptions {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number; // 0..1
  inset: boolean;
}

export function generateBoxShadowValue(opts: BoxShadowOptions): string {
  const rgb = hexToRgb(opts.color) ?? { r: 0, g: 0, b: 0 };
  const alpha = clamp(opts.opacity, 0, 1).toFixed(2);
  const prefix = opts.inset ? 'inset ' : '';
  return `${prefix}${Math.round(opts.x)}px ${Math.round(opts.y)}px ${Math.max(0, Math.round(opts.blur))}px ${Math.round(opts.spread)}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function generateBoxShadowCss(opts: BoxShadowOptions): string {
  return `box-shadow: ${generateBoxShadowValue(opts)};`;
}

export interface BorderRadiusOptions {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

export function generateBorderRadiusCss(opts: BorderRadiusOptions): string {
  const tl = Math.max(0, Math.round(opts.topLeft));
  const tr = Math.max(0, Math.round(opts.topRight));
  const br = Math.max(0, Math.round(opts.bottomRight));
  const bl = Math.max(0, Math.round(opts.bottomLeft));
  if (tl === tr && tr === br && br === bl) {
    return `border-radius: ${tl}px;`;
  }
  return `border-radius: ${tl}px ${tr}px ${br}px ${bl}px;`;
}

export interface ClampOptions {
  minFontPx: number;
  maxFontPx: number;
  minViewportPx: number;
  maxViewportPx: number;
}

export function generateClampCss(opts: ClampOptions): string {
  const minVw = Math.max(1, opts.minViewportPx);
  const maxVw = Math.max(minVw + 1, opts.maxViewportPx);
  const minRem = +(opts.minFontPx / 16).toFixed(4);
  const maxRem = +(opts.maxFontPx / 16).toFixed(4);
  const slope = (opts.maxFontPx - opts.minFontPx) / (maxVw - minVw);
  const yAxisIntersection = (-minVw * slope + opts.minFontPx) / 16;
  const preferred = `${yAxisIntersection.toFixed(4)}rem + ${(slope * 100).toFixed(4)}vw`;
  return `font-size: clamp(${minRem}rem, ${preferred}, ${maxRem}rem);`;
}

export interface TextShadowOptions {
  x: number;
  y: number;
  blur: number;
  color: string;
  opacity: number;
}

export function generateTextShadowValue(opts: TextShadowOptions): string {
  const rgb = hexToRgb(opts.color) ?? { r: 0, g: 0, b: 0 };
  const alpha = clamp(opts.opacity, 0, 1).toFixed(2);
  return `${Math.round(opts.x)}px ${Math.round(opts.y)}px ${Math.max(0, Math.round(opts.blur))}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function generateTextShadowCss(opts: TextShadowOptions): string {
  return `text-shadow: ${generateTextShadowValue(opts)};`;
}

export interface CssFilterOptions {
  blur: number;
  brightness: number;
  contrast: number;
  saturate: number;
  grayscale: number;
  hueRotate: number;
}

export function generateCssFilterValue(opts: CssFilterOptions): string {
  return [
    `blur(${opts.blur}px)`,
    `brightness(${opts.brightness}%)`,
    `contrast(${opts.contrast}%)`,
    `saturate(${opts.saturate}%)`,
    `grayscale(${opts.grayscale}%)`,
    `hue-rotate(${opts.hueRotate}deg)`
  ].join(' ');
}

export function generateCssFilterCss(opts: CssFilterOptions): string {
  return `filter: ${generateCssFilterValue(opts)};`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function calculateAspectRatioInfo(width: number, height: number): {
  ratioText: string;
  decimal: number;
  css: string;
} {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const divisor = gcd(w, h);
  const rw = w / divisor;
  const rh = h / divisor;
  return {
    ratioText: `${rw}:${rh}`,
    decimal: +(w / h).toFixed(4),
    css: `aspect-ratio: ${rw} / ${rh};`
  };
}
