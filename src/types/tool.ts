export const CATEGORY_IDS = [
  'converters',
  'calculators',
  'text',
  'developer',
  'image-pdf',
  'visual',
  'date-everyday'
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const VALID_ENGINES = [
  'conversion',
  'formula',
  'text',
  'codec',
  'date-utility',
  'canvas-pdf',
  'visual',
  'placeholder'
] as const;

export type EngineName = (typeof VALID_ENGINES)[number];

export interface ToolSeo {
  title: string;
  description: string;
}

export type ToolDisclaimerType =
  | 'investment'
  | 'loan'
  | 'health'
  | 'stock'
  | 'hardware'
  | 'security';

export interface ToolDefinition {
  id: string;
  name: string;
  slug: string;
  category: CategoryId;
  engine: EngineName;
  description: string;
  tags: string[];
  aliases: string[];
  icon: string;
  popular?: boolean;
  disclaimer?: ToolDisclaimerType;
  config: Record<string, unknown>;
  seo: ToolSeo;
}

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  accentFrom: string;
  accentTo: string;
}
