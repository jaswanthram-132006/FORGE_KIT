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

const CATEGORY_META = [
  { file: 'converters.json', id: 'converters', title: 'Converters', subtitle: 'Unit & Data Converters' },
  { file: 'calculators.json', id: 'calculators', title: 'Calculators', subtitle: 'Math, CS & Finance Calculators' },
  { file: 'text.json', id: 'text', title: 'Text', subtitle: 'Text & Writing' },
  { file: 'developer.json', id: 'developer', title: 'Developer', subtitle: 'Developer Utilities' },
  { file: 'image-pdf.json', id: 'image-pdf', title: 'Image & PDF', subtitle: 'Image & PDF' },
  { file: 'visual.json', id: 'visual', title: 'Visual', subtitle: 'Visual & CSS' },
  { file: 'date-everyday.json', id: 'date-everyday', title: 'Date & Everyday', subtitle: 'Date & Everyday' }
];

const categoryIds = CATEGORY_META.map((c) => c.id);
const toolSlugs = [];
const categoryData = [];

for (const meta of CATEGORY_META) {
  const fullPath = path.join(registryDir, meta.file);
  const items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  categoryData.push({ ...meta, items });
  for (const tool of items) {
    if (tool && typeof tool.slug === 'string') {
      toolSlugs.push(tool.slug);
    }
  }
}

const totalTools = toolSlugs.length;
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

// 1. Generate public/sitemap.xml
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

// 2. Sync live tool count into index.html
const indexHtmlPath = path.join(rootDir, 'index.html');
if (fs.existsSync(indexHtmlPath)) {
  let indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  indexHtml = indexHtml.replace(
    /<title>.*?<\/title>/,
    `<title>ForgeKit — ${totalTools} Free Browser Utility Tools</title>`
  );
  indexHtml = indexHtml.replace(
    /(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/,
    `$1${totalTools} free client-side utility tools that run 100% in your browser. Fast, private, offline-ready, with no backend.$2`
  );
  fs.writeFileSync(indexHtmlPath, indexHtml, 'utf8');
}

// 3. Regenerate ALL_TOOLS.md automatically
const mdLines = [
  `# ForgeKit — Complete Tool Directory (${totalTools} Tools)`,
  '',
  `All ${totalTools} utilities run 100% client-side in your browser with zero backend calls and full offline PWA support.`,
  '',
  '## Categories Overview',
  '',
  '| # | Category | Registry | Tools |',
  '| ---: | --- | --- | ---: |'
];

categoryData.forEach((cat, idx) => {
  const anchor = `${cat.id}-${cat.items.length}`;
  mdLines.push(
    `| ${idx + 1} | [${cat.title}](#${anchor}) (${cat.subtitle}) | \`src/registry/${cat.file}\` | ${cat.items.length} |`
  );
});
mdLines.push(`| | **Total** | | **${totalTools}** |`, '');

for (const cat of categoryData) {
  mdLines.push(`## ${cat.title} (${cat.items.length})`, '');
  cat.items.forEach((tool, idx) => {
    mdLines.push(`${idx + 1}. **${tool.name}** — ${tool.description}`);
  });
  mdLines.push('');
}

fs.writeFileSync(path.join(rootDir, 'ALL_TOOLS.md'), `${mdLines.join('\n')}`, 'utf8');

console.log(
  `Synced live count (${totalTools} tools) to sitemap.xml (${entries.length} URLs), index.html, and ALL_TOOLS.md`
);
