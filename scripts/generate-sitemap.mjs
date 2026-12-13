import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const registryDir = path.join(rootDir, 'src', 'registry');
const publicDir = path.join(rootDir, 'public');

const rawBaseUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://forgekit.vercel.app');
const baseUrl = rawBaseUrl.replace(/\/+$/, '');

const categoryFiles = [
  'converters.json',
  'calculators.json',
  'text.json',
  'developer.json',
  'image-pdf.json',
  'visual.json',
  'date-everyday.json'
];

const categoryIds = categoryFiles.map((f) => f.replace(/\.json$/, ''));
const toolSlugs = [];

for (const file of categoryFiles) {
  const fullPath = path.join(registryDir, file);
  const items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  for (const tool of items) {
    if (tool && typeof tool.slug === 'string') {
      toolSlugs.push(tool.slug);
    }
  }
}

const today = new Date().toISOString().slice(0, 10);

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(route, priority, changefreq) {
  return [
    '  <url>',
    `    <loc>${escapeXml(`${baseUrl}${route}`)}</loc>`,
    `    <lastmod>${today}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>'
  ].join('\n');
}

const entries = [
  urlEntry('/', '1.0', 'weekly'),
  ...categoryIds.map((id) => urlEntry(`/category/${id}`, '0.8', 'weekly')),
  ...toolSlugs.map((slug) => urlEntry(`/tool/${slug}`, '0.7', 'monthly'))
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  '</urlset>',
  ''
].join('\n');

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
console.log(
  `Generated public/sitemap.xml with ${entries.length} URLs (1 home + ${categoryIds.length} categories + ${toolSlugs.length} tools)`
);
