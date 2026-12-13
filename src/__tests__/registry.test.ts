import { describe, expect, it } from 'vitest';
import { CATEGORIES, getToolBySlug, getToolsByCategory, TOOLS } from '@/registry';
import { CATEGORY_IDS, VALID_ENGINES } from '@/types/tool';
import { convertAllUnits, type ConversionConfig } from '@/engines/math/conversion';
import { evaluateFormula, type FormulaInputs, type FormulaToolConfig } from '@/engines/math/formulas';

describe('ForgeKit Tool Registry (525+ Tools)', () => {
  it('defines all 7 tool categories and meets Phase 5 per-category counts', () => {
    expect(CATEGORIES).toHaveLength(7);
    const ids = CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(7);
    for (const categoryId of CATEGORY_IDS) {
      expect(ids).toContain(categoryId);
    }

    expect(TOOLS.length).toBeGreaterThanOrEqual(525);
    expect(getToolsByCategory('converters').length).toBeGreaterThanOrEqual(130);
    expect(getToolsByCategory('calculators').length).toBeGreaterThanOrEqual(110);
    expect(getToolsByCategory('text').length).toBeGreaterThanOrEqual(85);
    expect(getToolsByCategory('developer').length).toBeGreaterThanOrEqual(80);
    expect(getToolsByCategory('image-pdf').length).toBeGreaterThanOrEqual(50);
    expect(getToolsByCategory('visual').length).toBeGreaterThanOrEqual(40);
    expect(getToolsByCategory('date-everyday').length).toBeGreaterThanOrEqual(30);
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
