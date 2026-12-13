import { describe, expect, it } from 'vitest';
import { TOOLS } from '@/registry';
import {
  generateBorderRadiusCss,
  generateBoxShadowCss,
  generateGlassmorphismCss,
  generateGradientCss,
  getContrastRatio,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  oklchToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToOklch
} from '@/engines/logic/visual';
import {
  calculateAspectDimensions,
  calculateSavingsPercent,
  formatFileSize,
  getExtensionForMime,
  parsePageRanges
} from '@/engines/logic/media';

describe('Phase 4 Visual Logic', () => {
  it('converts HEX <-> RGB <-> HSL accurately for #38bdf8, #ffffff, and #000000', () => {
    expect(normalizeHex('38f')).toBe('#3388ff');
    expect(normalizeHex('not-a-hex')).toBeNull();

    const cyanRgb = hexToRgb('#38bdf8');
    expect(cyanRgb).toEqual({ r: 56, g: 189, b: 248 });
    expect(rgbToHex(cyanRgb!)).toBe('#38bdf8');

    const cyanHsl = rgbToHsl(cyanRgb!);
    expect(cyanHsl).toEqual({ h: 198, s: 93, l: 60 });
    const roundTrip = hslToRgb(cyanHsl);
    expect(Math.abs(roundTrip.r - cyanRgb!.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(roundTrip.g - cyanRgb!.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(roundTrip.b - cyanRgb!.b)).toBeLessThanOrEqual(2);

    expect(hexToRgb('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(rgbToHsl({ r: 255, g: 255, b: 255 })).toEqual({ h: 0, s: 0, l: 100 });

    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(rgbToHsl({ r: 0, g: 0, b: 0 })).toEqual({ h: 0, s: 0, l: 0 });
  });

  it('converts RGB <-> OKLCH within sRGB tolerance', () => {
    const src = { r: 56, g: 189, b: 248 };
    const oklch = rgbToOklch(src);
    expect(oklch.l).toBeGreaterThan(70);
    expect(oklch.c).toBeGreaterThan(0.1);
    const back = oklchToRgb(oklch);
    expect(Math.abs(back.r - src.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.g - src.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.b - src.b)).toBeLessThanOrEqual(2);
  });

  it('computes WCAG 2.1 contrast ratio and AA/AAA pass/fail statuses', () => {
    const maxContrast = getContrastRatio('#000000', '#ffffff');
    expect(maxContrast).not.toBeNull();
    expect(maxContrast!.ratio).toBeCloseTo(21, 6);
    expect(maxContrast!.formatted).toBe('21.00:1');
    expect(maxContrast!.aaNormal).toBe(true);
    expect(maxContrast!.aaaNormal).toBe(true);
    expect(maxContrast!.aaLarge).toBe(true);
    expect(maxContrast!.aaaLarge).toBe(true);

    const lowContrast = getContrastRatio('#777777', '#888888');
    expect(lowContrast).not.toBeNull();
    expect(lowContrast!.ratio).toBeLessThan(3);
    expect(lowContrast!.aaNormal).toBe(false);
    expect(lowContrast!.aaaNormal).toBe(false);
    expect(lowContrast!.aaLarge).toBe(false);
  });

  it('generates clean CSS for gradient, glassmorphism, box-shadow, and border-radius', () => {
    const grad = generateGradientCss({
      type: 'linear',
      angle: 135,
      stops: [
        { color: '#38bdf8', position: 0 },
        { color: '#f472b6', position: 100 }
      ]
    });
    expect(grad).toBe('background: linear-gradient(135deg, #38bdf8 0%, #f472b6 100%);');

    const glass = generateGlassmorphismCss({
      blur: 22,
      opacity: 0.09,
      saturation: 180,
      borderOpacity: 0.22,
      borderRadius: 24,
      tintHex: '#ffffff'
    });
    expect(glass).toContain('background: rgba(255, 255, 255, 0.09);');
    expect(glass).toContain('backdrop-filter: blur(22px) saturate(180%);');
    expect(glass).toContain('border-radius: 24px;');

    const shadow = generateBoxShadowCss({
      x: 0,
      y: 12,
      blur: 40,
      spread: 0,
      color: '#000000',
      opacity: 0.25,
      inset: false
    });
    expect(shadow).toBe('box-shadow: 0px 12px 40px 0px rgba(0, 0, 0, 0.25);');

    expect(
      generateBorderRadiusCss({
        topLeft: 24,
        topRight: 24,
        bottomRight: 24,
        bottomLeft: 24
      })
    ).toBe('border-radius: 24px;');
  });
});

describe('Phase 4 Media Logic', () => {
  it('calculates aspect-ratio locked resize dimensions accurately', () => {
    const locked = calculateAspectDimensions(1920, 1080, 960, 1080, 'width', true);
    expect(locked).toEqual({ width: 960, height: 540 });

    const lockedHeight = calculateAspectDimensions(1920, 1080, 1920, 270, 'height', true);
    expect(lockedHeight).toEqual({ width: 480, height: 270 });

    const unlocked = calculateAspectDimensions(1920, 1080, 500, 500, 'width', false);
    expect(unlocked).toEqual({ width: 500, height: 500 });
  });

  it('formats file sizes, computes savings, maps MIME extensions, and parses PDF page ranges', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(1536)).toBe('1.50 KB');
    expect(calculateSavingsPercent(1000, 250)).toBe(75);
    expect(getExtensionForMime('image/webp')).toBe('webp');

    expect(parsePageRanges('1-3, 5', 6)).toEqual({ pages: [0, 1, 2, 4] });
    expect(parsePageRanges('1-9', 5).error).toBeTruthy();
  });

  it('registers all Phase 4 image-pdf and visual tools', () => {
    const phase4Count = TOOLS.filter(
      (t) => t.category === 'image-pdf' || t.category === 'visual'
    ).length;
    expect(phase4Count).toBeGreaterThanOrEqual(10);
    expect(TOOLS.length).toBeGreaterThanOrEqual(35);
  });
});
