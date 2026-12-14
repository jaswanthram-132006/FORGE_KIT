import { describe, expect, it } from 'vitest';
import {
  ALL_TOOLS,
  CATEGORIES,
  getRedirectTargetSlug,
  getToolBySlug,
  getToolsByCategory,
  TOOL_REDIRECTS,
  TOOLS
} from '@/registry';
import { CATEGORY_IDS, VALID_ENGINES } from '@/types/tool';
import { convertAllUnits, type ConversionConfig } from '@/engines/math/conversion';
import { evaluateFormula, type FormulaInputs, type FormulaToolConfig } from '@/engines/math/formulas';

describe('ForgeKit Tool Registry (Cleaned & Curated)', () => {
  it('defines all 7 tool categories and dynamically populates positive per-category tool counts', () => {
    expect(CATEGORIES).toHaveLength(7);
    const ids = CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(7);
    for (const categoryId of CATEGORY_IDS) {
      expect(ids).toContain(categoryId);
      expect(getToolsByCategory(categoryId).length).toBeGreaterThan(0);
    }

    expect(ALL_TOOLS.length).toBeGreaterThan(0);
    expect(ALL_TOOLS).toBe(TOOLS);
  });

  it('excludes all 8 removed high-risk tax/statutory tools from registry and redirects', () => {
    const removedSlugs = [
      'income-tax-india-new-regime',
      'hra-exemption-calculator',
      'gratuity-calculator',
      'ctc-to-in-hand-salary',
      'gst-5-percent-calculator',
      'gst-12-percent-calculator',
      'gst-18-percent-calculator',
      'gst-28-percent-calculator'
    ];
    for (const slug of removedSlugs) {
      expect(getToolBySlug(slug)).toBeUndefined();
      expect(getRedirectTargetSlug(slug)).toBeUndefined();
    }
  });

  it('includes the 6 reworked user-entered-rate calculators with empty rate defaults and Glassmorphism rename', () => {
    for (const slug of [
      'gst-calculator',
      'vat-sales-tax-calculator',
      'reverse-vat-extractor',
      'ppf-calculator',
      'epf-calculator',
      'nps-calculator'
    ]) {
      const tool = getToolBySlug(slug);
      expect(tool).toBeDefined();
      expect(tool?.disclaimer).toBe('finance');
      const fields = (tool?.config as { fields?: Array<{ id: string; defaultValue: unknown }> }).fields ?? [];
      const rateField = fields.find((f) => /rate|return/i.test(f.id));
      expect(rateField?.defaultValue).toBe('');
    }

    const elss = getToolBySlug('elss-sip-calculator');
    expect(elss?.name).toBe('ELSS SIP Calculator');
    expect(elss?.name).not.toMatch(/tax saver/i);

    const glass = getToolBySlug('glassmorphism-generator');
    expect(glass?.name).toBe('Glassmorphism Generator');
    expect(getRedirectTargetSlug('liquid-glass-generator')).toBe('glassmorphism-generator');
    expect(getToolBySlug('radiation-dose-converter')?.disclaimer).toBeUndefined();
  });

  it('ensures every redirect alias resolves to a valid canonical tool and never collides with active slugs', () => {
    const activeSlugs = new Set(ALL_TOOLS.map((t) => t.slug));
    const entries = Object.entries(TOOL_REDIRECTS);
    expect(entries.length).toBeGreaterThan(0);

    for (const [oldSlug, canonicalSlug] of entries) {
      expect(activeSlugs.has(oldSlug)).toBe(false);
      expect(activeSlugs.has(canonicalSlug)).toBe(true);
      expect(getToolBySlug(canonicalSlug)).toBeDefined();
    }
  });

  it('attaches only the refined contextual disclaimers and privacy badges', () => {
    const validDisclaimers = new Set([
      'finance',
      'health',
      'university',
      'land',
      'holidays',
      'sizing',
      'verify',
      'sha1',
      'rng'
    ]);
    for (const tool of ALL_TOOLS) {
      if (tool.disclaimer !== undefined) {
        expect(validDisclaimers.has(tool.disclaimer)).toBe(true);
      }
    }

    expect(getToolBySlug('sip-calculator')?.disclaimer).toBe('finance');
    expect(getToolBySlug('emi-calculator')?.disclaimer).toBe('finance');
    expect(getToolBySlug('pe-ratio-calculator')?.disclaimer).toBe('finance');
    expect(getToolBySlug('protein-intake-calculator')?.disclaimer).toBe('health');
    expect(getToolBySlug('steps-to-calories-distance-calculator')?.disclaimer).toBe('health');
    expect(getToolBySlug('cgpa-to-percentage-calculator')?.disclaimer).toBe('university');
    expect(getToolBySlug('land-area-converter')?.disclaimer).toBe('land');
    expect(getToolBySlug('working-business-days-calculator')?.disclaimer).toBe('holidays');
    expect(getToolBySlug('shoe-size-converter')?.disclaimer).toBe('sizing');
    expect(getToolBySlug('upi-payment-qr-generator')?.disclaimer).toBe('verify');
    expect(getToolBySlug('sha1-hash-generator')?.disclaimer).toBe('sha1');
    expect(getToolBySlug('randomizer')?.disclaimer).toBe('rng');

    // Pure formulas must NOT display banners
    for (const cleanSlug of [
      'bmi-calculator',
      'bmi-imperial-calculator',
      'bmr-calculator',
      'tdee-calculator',
      'waist-to-hip-ratio-calculator',
      'waist-to-height-ratio-calculator',
      'ideal-body-weight-calculator',
      'lean-body-mass-calculator',
      'simple-interest-calculator',
      'compound-interest-calculator',
      'cagr-calculator',
      'roi-calculator',
      'rule-of-72-calculator',
      'solar-panel-output-calculator'
    ]) {
      expect(getToolBySlug(cleanSlug)?.disclaimer).toBeUndefined();
    }

    // Privacy badge tools
    for (const privSlug of [
      'jwt-decoder',
      'base64-encoder-decoder',
      'env-to-json-converter',
      'chmod-calculator',
      'sha256-hash-generator',
      'sha1-hash-generator',
      'password-generator',
      'wifi-qr-generator'
    ]) {
      expect(getToolBySlug(privSlug)?.privacyBadge).toBe(true);
    }
  });

  it('includes the starter tools (Length Converter and EMI Calculator)', () => {
    expect(getToolBySlug('length-converter')?.name).toBe('Length Converter');
    expect(getToolBySlug('emi-calculator')?.name).toBe('EMI Calculator');
  });

  it('ensures every tool ID is unique', () => {
    const ids = TOOLS.map((tool) => tool.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('ensures every tool slug is unique', () => {
    const slugs = TOOLS.map((tool) => tool.slug);
    const uniqueSlugs = new Set(slugs);
    expect(uniqueSlugs.size).toBe(slugs.length);
  });

  it('ensures every tool engine name is valid and non-placeholder', () => {
    const validEngineSet = new Set<string>(VALID_ENGINES);
    for (const tool of TOOLS) {
      expect(validEngineSet.has(tool.engine)).toBe(true);
      expect(tool.engine).not.toBe('placeholder');
    }
  });

  it('ensures every tool has valid category, non-empty tags, valid config, and ForgeKit SEO title', () => {
    const validCategorySet = new Set<string>(CATEGORY_IDS);
    for (const tool of TOOLS) {
      expect(tool.id.trim().length).toBeGreaterThan(0);
      expect(tool.name.trim().length).toBeGreaterThan(0);
      expect(tool.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(validCategorySet.has(tool.category)).toBe(true);
      expect(tool.description.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(tool.tags)).toBe(true);
      expect(tool.tags.length).toBeGreaterThan(0);
      expect(Array.isArray(tool.aliases)).toBe(true);
      expect(tool.icon.trim().length).toBeGreaterThan(0);
      expect(typeof tool.config).toBe('object');
      expect(tool.config).not.toBeNull();
      expect(tool.seo.title.trim().endsWith('ForgeKit')).toBe(true);
      expect(tool.seo.description.trim().length).toBeGreaterThan(0);
    }
  });

  it('evaluates every converter and calculator config without errors', () => {
    for (const tool of getToolsByCategory('converters')) {
      const rawCfg = tool.config as { mode?: string };
      if (tool.engine === 'conversion' && Array.isArray((tool.config as unknown as ConversionConfig).units)) {
        const cfg = tool.config as unknown as ConversionConfig;
        const rows = convertAllUnits(cfg.defaultValue, cfg.defaultFrom, cfg.units, cfg.mode, 4);
        expect(rows.length).toBeGreaterThanOrEqual(2);
        const targetRow = rows.find((r) => r.unit.id === cfg.defaultTo);
        expect(targetRow).toBeDefined();
        expect(targetRow?.numericValue).not.toBeNull();
      } else {
        expect(typeof rawCfg.mode).toBe('string');
      }
    }

    for (const tool of getToolsByCategory('calculators')) {
      if (tool.engine === 'formula') {
        const cfg = tool.config as unknown as FormulaToolConfig;
        const defaults: FormulaInputs = {};
        for (const f of cfg.fields) {
          defaults[f.id] = f.defaultValue;
        }
        const res = evaluateFormula(cfg, defaults);
        expect(res.primaryCards.length).toBeGreaterThan(0);
        expect(Number.isFinite(res.primaryCards[0].value)).toBe(true);
      } else {
        expect(tool.engine).toBe('sci-cs');
      }
    }
  });
});
