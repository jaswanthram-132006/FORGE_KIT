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
  it('defines all 7 tool categories and matches cleaned per-category tool counts', () => {
    expect(CATEGORIES).toHaveLength(7);
    const ids = CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(7);
    for (const categoryId of CATEGORY_IDS) {
      expect(ids).toContain(categoryId);
    }

    expect(ALL_TOOLS).toHaveLength(438);
    expect(ALL_TOOLS).toBe(TOOLS);
    expect(getToolsByCategory('converters')).toHaveLength(152);
    expect(getToolsByCategory('calculators')).toHaveLength(138);
    expect(getToolsByCategory('text')).toHaveLength(44);
    expect(getToolsByCategory('developer')).toHaveLength(42);
    expect(getToolsByCategory('image-pdf')).toHaveLength(30);
    expect(getToolsByCategory('visual')).toHaveLength(14);
    expect(getToolsByCategory('date-everyday')).toHaveLength(18);
  });

  it('excludes all high-risk tax, GST/VAT, and government retirement tools', () => {
    const removedSlugs = [
      'income-tax-india-new-regime',
      'hra-exemption-calculator',
      'gratuity-calculator',
      'ctc-to-in-hand-salary',
      'gst-calculator',
      'gst-5-percent-calculator',
      'gst-12-percent-calculator',
      'gst-18-percent-calculator',
      'gst-28-percent-calculator',
      'vat-calculator',
      'reverse-vat-calculator',
      'ppf-calculator',
      'epf-calculator',
      'nps-calculator'
    ];
    for (const slug of removedSlugs) {
      expect(getToolBySlug(slug)).toBeUndefined();
      expect(getRedirectTargetSlug(slug)).toBeUndefined();
    }
  });

  it('ensures every redirect alias resolves to a valid canonical tool and never collides with active slugs', () => {
    const activeSlugs = new Set(ALL_TOOLS.map((t) => t.slug));
    const entries = Object.entries(TOOL_REDIRECTS);
    expect(entries.length).toBeGreaterThanOrEqual(150);

    for (const [oldSlug, canonicalSlug] of entries) {
      expect(activeSlugs.has(oldSlug)).toBe(false);
      expect(activeSlugs.has(canonicalSlug)).toBe(true);
      expect(getToolBySlug(canonicalSlug)).toBeDefined();
    }
  });

  it('attaches valid contextual disclaimers to investment, loan, health, stock, hardware, and security tools', () => {
    const validDisclaimers = new Set(['investment', 'loan', 'health', 'stock', 'hardware', 'security']);
    for (const tool of ALL_TOOLS) {
      if (tool.disclaimer !== undefined) {
        expect(validDisclaimers.has(tool.disclaimer)).toBe(true);
      }
    }

    expect(getToolBySlug('sip-calculator')?.disclaimer).toBe('investment');
    expect(getToolBySlug('emi-calculator')?.disclaimer).toBe('loan');
    expect(getToolBySlug('bmi-calculator')?.disclaimer).toBe('health');
    expect(getToolBySlug('pe-ratio-calculator')?.disclaimer).toBe('stock');
    expect(getToolBySlug('ups-backup-time-calculator')?.disclaimer).toBe('hardware');
    expect(getToolBySlug('chmod-calculator')?.disclaimer).toBe('security');
    expect(getToolBySlug('password-generator')?.disclaimer).toBe('security');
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
      const cfg = tool.config as unknown as ConversionConfig;
      const rows = convertAllUnits(cfg.defaultValue, cfg.defaultFrom, cfg.units, cfg.mode, 4);
      expect(rows.length).toBeGreaterThanOrEqual(2);
      const targetRow = rows.find((r) => r.unit.id === cfg.defaultTo);
      expect(targetRow).toBeDefined();
      expect(targetRow?.numericValue).not.toBeNull();
    }

    for (const tool of getToolsByCategory('calculators')) {
      const cfg = tool.config as unknown as FormulaToolConfig;
      const defaults: FormulaInputs = {};
      for (const f of cfg.fields) {
        defaults[f.id] = f.defaultValue;
      }
      const res = evaluateFormula(cfg, defaults);
      expect(res.primaryCards.length).toBeGreaterThan(0);
      expect(Number.isFinite(res.primaryCards[0].value)).toBe(true);
    }
  });
});
