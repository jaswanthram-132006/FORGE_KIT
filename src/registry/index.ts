import type { CategoryId, CategoryMeta, ToolDefinition } from '@/types/tool';
import convertersData from './converters.json';
import calculatorsData from './calculators.json';
import textData from './text.json';
import developerData from './developer.json';
import imagePdfData from './image-pdf.json';
import visualData from './visual.json';
import dateEverydayData from './date-everyday.json';
import redirectsData from './redirects.json';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'converters',
    name: 'Unit & Data Converters',
    shortName: 'Converters',
    description: 'Length, weight, temperature, data sizes, number bases, and currency.',
    icon: 'ArrowLeftRight',
    accentFrom: '#38bdf8',
    accentTo: '#6366f1'
  },
  {
    id: 'calculators',
    name: 'Math & Finance Calculators',
    shortName: 'Calculators',
    description: 'EMI, compound interest, percentages, BMI, statistics, and equations.',
    icon: 'Calculator',
    accentFrom: '#818cf8',
    accentTo: '#a855f7'
  },
  {
    id: 'text',
    name: 'Text & Writing',
    shortName: 'Text',
    description: 'Case conversion, word counter, diff checker, Markdown, and cleanup.',
    icon: 'Type',
    accentFrom: '#a855f7',
    accentTo: '#ec4899'
  },
  {
    id: 'developer',
    name: 'Developer Utilities',
    shortName: 'Developer',
    description: 'JSON formatter, regex tester, JWT decoder, hashes, and encoding.',
    icon: 'Code2',
    accentFrom: '#22d3ee',
    accentTo: '#38bdf8'
  },
  {
    id: 'image-pdf',
    name: 'Image & PDF',
    shortName: 'Image & PDF',
    description: 'Resize, compress, crop, watermark, and client-side PDF tools.',
    icon: 'Image',
    accentFrom: '#f472b6',
    accentTo: '#fb7185'
  },
  {
    id: 'visual',
    name: 'Visual & CSS',
    shortName: 'Visual',
    description: 'Color palettes, frosted glassmorphism CSS, gradients, shadows, and SVG tools.',
    icon: 'Palette',
    accentFrom: '#c084fc',
    accentTo: '#f472b6'
  },
  {
    id: 'date-everyday',
    name: 'Date & Everyday',
    shortName: 'Everyday',
    description: 'Timezone planner, age calculator, Pomodoro, QR codes, and generators.',
    icon: 'CalendarClock',
    accentFrom: '#38bdf8',
    accentTo: '#2dd4bf'
  }
];

export const TOOLS: ToolDefinition[] = [
  ...(convertersData as ToolDefinition[]),
  ...(calculatorsData as ToolDefinition[]),
  ...(textData as ToolDefinition[]),
  ...(developerData as ToolDefinition[]),
  ...(imagePdfData as ToolDefinition[]),
  ...(visualData as ToolDefinition[]),
  ...(dateEverydayData as ToolDefinition[])
];

export const ALL_TOOLS: ToolDefinition[] = TOOLS;

export const TOOL_REDIRECTS: Record<string, string> = redirectsData as Record<string, string>;

export function getRedirectTargetSlug(slug: string): string | undefined {
  return TOOL_REDIRECTS[slug];
}

export function getCategoryById(id: string): CategoryMeta | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function getToolsByCategory(categoryId: CategoryId | string): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.category === categoryId);
}

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

export function getPopularTools(limit = 6): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.popular).slice(0, limit);
}

export function getRelatedTools(tool: ToolDefinition, limit = 4): ToolDefinition[] {
  const sameCategory = TOOLS.filter(
    (candidate) => candidate.id !== tool.id && candidate.category === tool.category
  );
  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }
  const tagSet = new Set(tool.tags.map((t) => t.toLowerCase()));
  const others = TOOLS.filter(
    (candidate) =>
      candidate.id !== tool.id &&
      candidate.category !== tool.category &&
      candidate.tags.some((t) => tagSet.has(t.toLowerCase()))
  );
  const fallback = TOOLS.filter(
    (candidate) =>
      candidate.id !== tool.id &&
      !sameCategory.includes(candidate) &&
      !others.includes(candidate)
  );
  return [...sameCategory, ...others, ...fallback].slice(0, limit);
}
