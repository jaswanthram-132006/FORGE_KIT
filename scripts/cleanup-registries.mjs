import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const registryDir = path.join(rootDir, 'src', 'registry');

// 1. High-risk government/tax/retirement tools to remove completely (no redirects)
const HIGH_RISK_SLUGS = new Set([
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
]);

// 2. Duplicate / thin-content variants mapped -> canonical target slug
const MERGE_TO_CANONICAL = {
  // Visual
  'emerald-color-converter': 'color-converter',
  'dark-surface-hex-converter': 'color-converter',
  'amber-color-converter': 'color-converter',
  'rose-color-converter': 'color-converter',
  'oklch-color-picker': 'color-converter',
  'light-glass-card-generator': 'liquid-glass-generator',
  'dark-glass-card-generator': 'liquid-glass-generator',
  'frosted-navbar-glass-maker': 'liquid-glass-generator',
  'wcag-aa-contrast-checker': 'wcag-color-contrast-checker',
  'wcag-aaa-contrast-checker': 'wcag-color-contrast-checker',
  'light-mode-contrast-checker': 'wcag-color-contrast-checker',
  'button-contrast-auditor': 'wcag-color-contrast-checker',
  'css-linear-gradient-generator': 'css-gradient-generator',
  'css-radial-gradient-generator': 'css-gradient-generator',
  'css-conic-gradient-generator': 'css-gradient-generator',
  'aurora-gradient-builder': 'css-gradient-generator',
  'button-gradient-designer': 'css-gradient-generator',
  'subtle-card-shadow-generator': 'css-box-shadow-generator',
  'neon-glow-shadow-generator': 'css-box-shadow-generator',
  'inset-shadow-generator': 'css-box-shadow-generator',
  'asymmetric-border-radius': 'css-border-radius-generator',
  'squircle-border-radius': 'css-border-radius-generator',
  'h1-clamp-calculator': 'fluid-typography-clamp-generator',
  'body-clamp-calculator': 'fluid-typography-clamp-generator',
  'neon-text-shadow-generator': 'css-text-shadow-generator',
  'grayscale-css-filter': 'css-filter-generator',
  'hue-saturate-css-filter': 'css-filter-generator',
  '16-9-aspect-ratio-checker': 'aspect-ratio-calculator',
  'css-aspect-ratio-helper': 'aspect-ratio-calculator',

  // Developer
  'chmod-755-helper': 'chmod-calculator',
  'chmod-644-helper': 'chmod-calculator',
  'chmod-600-helper': 'chmod-calculator',
  'cron-every-5-minutes': 'cron-expression-explainer',
  'cron-midnight-daily': 'cron-expression-explainer',
  'batch-uuid-generator': 'uuid-v4-generator',
  'single-uuid-generator': 'uuid-v4-generator',
  'guid-generator': 'uuid-v4-generator',
  'base64-encoder': 'base64-encoder-decoder',
  'base64-decoder': 'base64-encoder-decoder',
  'basic-auth-base64': 'base64-encoder-decoder',
  'k8s-secret-base64': 'base64-encoder-decoder',
  'bearer-base64-decoder': 'base64-encoder-decoder',
  'text-to-base64-encoder': 'base64-encoder-decoder',
  'json-minifier': 'json-formatter-validator',
  'json-validator': 'json-formatter-validator',
  'json-pretty-printer': 'json-formatter-validator',
  'package-json-formatter': 'json-formatter-validator',
  'tsconfig-json-validator': 'json-formatter-validator',
  'api-payload-formatter': 'json-formatter-validator',
  'geojson-formatter': 'json-formatter-validator',
  'webhook-json-minifier': 'json-formatter-validator',
  'graphql-variables-formatter': 'json-formatter-validator',
  'curl-json-minifier': 'json-formatter-validator',
  'prettier-json-formatter': 'json-formatter-validator',
  'json-array-validator': 'json-formatter-validator',
  'jwt-expiry-checker': 'jwt-decoder',
  'jwt-claims-inspector': 'jwt-decoder',
  'http-2xx-lookup': 'http-status-code-reference',
  'http-4xx-lookup': 'http-status-code-reference',
  'http-5xx-lookup': 'http-status-code-reference',
  'image-mime-types': 'mime-type-lookup',
  'font-mime-types': 'mime-type-lookup',
  'npm-semver-checker': 'semver-comparator',
  'git-tag-semver-comparator': 'semver-comparator',
  'docker-env-parser': 'env-to-json-converter',
  'utm-parameter-inspector': 'query-string-parser',
  'form-urlencoded-parser': 'query-string-parser',
  'sri-payload-sha256': 'sha256-hash-generator',
  'webhook-sha256-hasher': 'sha256-hash-generator',

  // Text
  'uppercase-converter': 'case-converter',
  'lowercase-converter': 'case-converter',
  'title-case-converter': 'case-converter',
  'sentence-case-converter': 'case-converter',
  'camel-case-converter': 'case-converter',
  'pascal-case-converter': 'case-converter',
  'snake-case-converter': 'case-converter',
  'kebab-case-converter': 'case-converter',
  'lorem-ipsum-words': 'lorem-ipsum-paragraphs',
  'lorem-ipsum-sentences': 'lorem-ipsum-paragraphs',
  'lorem-ipsum-100-words': 'lorem-ipsum-paragraphs',
  'lorem-ipsum-5-paragraphs': 'lorem-ipsum-paragraphs',
  'underscore-slug-generator': 'slug-generator',
  'url-permalink-slugifier': 'slug-generator',
  'blog-post-slug-converter': 'slug-generator',
  'repeat-string-10x': 'text-repeater',
  'repeat-test-payload-20x': 'text-repeater',
  'sort-lines-az': 'duplicate-line-remover',
  'sort-lines-za': 'duplicate-line-remover',
  'remove-empty-lines': 'duplicate-line-remover',
  'trim-lines-tool': 'duplicate-line-remover',
  'dedupe-preserve-order': 'duplicate-line-remover',
  'unique-email-list-cleaner': 'duplicate-line-remover',
  'unique-keyword-sorter': 'duplicate-line-remover',
  'sort-imports-az': 'duplicate-line-remover',
  'unique-url-deduplicator': 'duplicate-line-remover',
  'dedupe-csv-lines': 'duplicate-line-remover',
  'sort-shopping-list': 'duplicate-line-remover',
  'compare-code-snippets': 'text-diff-checker',
  'compare-json-configs': 'text-diff-checker',
  'compare-env-files': 'text-diff-checker',
  'compare-article-drafts': 'text-diff-checker',
  'compare-prompt-versions': 'text-diff-checker',
  'compare-csv-lists': 'text-diff-checker',
  'clean-pasted-pdf-text': 'remove-extra-spaces',
  'normalize-log-whitespace': 'remove-extra-spaces',
  'zero-width-space-cleaner': 'invisible-character-remover',
  'clean-ai-invisible-chars': 'invisible-character-remover',
  'number-prompt-steps': 'line-numbering-tool',
  'number-code-lines': 'line-numbering-tool',
  'html-to-plain-text': 'strip-html-tags',
  'extract-web-links': 'extract-urls-from-text',
  'markdown-list-to-html': 'markdown-to-html',
  'sql-result-to-markdown': 'csv-to-markdown-table',
  'github-markdown-table-generator': 'csv-to-markdown-table',
  'mirror-string-backwards': 'reverse-text-characters',

  // Date & Everyday
  'ist-india-world-clock': 'world-clock',
  'us-eastern-world-clock': 'world-clock',
  'us-pacific-world-clock': 'world-clock',
  'london-gmt-world-clock': 'world-clock',
  'utc-world-clock': 'world-clock',
  'tokyo-jst-world-clock': 'world-clock',
  'deep-work-50-10-pomodoro': 'pomodoro-focus-timer',
  'countdown-timer': 'pomodoro-focus-timer',
  '5-minute-countdown-timer': 'pomodoro-focus-timer',
  '15-minute-countdown-timer': 'pomodoro-focus-timer',
  'dice-roller': 'random-number-generator',
  'coin-flip': 'random-number-generator',
  'yes-no-decision-flipper': 'random-number-generator',
  'strong-24-char-password': 'password-generator',

  // Calculators
  'ohms-law-current-calculator': 'ohms-law-voltage-calculator',
  'ohms-law-resistance-calculator': 'ohms-law-voltage-calculator',

  // Image & PDF
  'instagram-square-resizer': 'image-resizer',
  'instagram-portrait-resizer': 'image-resizer',
  'instagram-story-resizer': 'image-resizer',
  'youtube-thumbnail-resizer': 'image-resizer',
  'linkedin-banner-resizer': 'image-resizer',
  'linkedin-post-resizer': 'image-resizer',
  'twitter-header-resizer': 'image-resizer',
  'twitter-post-resizer': 'image-resizer',
  'facebook-cover-resizer': 'image-resizer',
  'passport-photo-resizer': 'image-resizer',
  'favicon-32-resizer': 'image-resizer',
  'favicon-64-resizer': 'image-resizer',
  'pwa-icon-192-resizer': 'image-resizer',
  'pwa-icon-512-resizer': 'image-resizer',
  'og-image-resizer': 'image-resizer',
  'hd-720p-resizer': 'image-resizer',
  'full-hd-1080p-resizer': 'image-resizer',
  '4k-uhd-resizer': 'image-resizer',
  'square-1000-product-resizer': 'image-resizer',
  'png-to-base64': 'image-to-base64',
  'svg-to-data-url': 'image-to-base64',
  'webp-to-base64': 'image-to-base64',
  'css-background-data-uri': 'image-to-base64',
  'combine-reorder-pdfs': 'pdf-merger',
  'join-pdf-invoices': 'pdf-merger',
  'extract-pdf-pages': 'pdf-splitter',
  'pdf-first-pages-extractor': 'pdf-splitter'
};

// Rename certain upgraded canonical tools while keeping slugs/redirects safe
const RENAME_SLUG_MAP = {
  'mean-average-calculator': 'statistics-calculator',
  'random-number-generator': 'randomizer'
};

// 3. Disclaimers mapping
const INVESTMENT_SLUGS = new Set([
  'sip-calculator',
  'mutual-fund-sip-calculator',
  'elss-sip-calculator',
  'crorepati-sip-calculator',
  'usd-sip-calculator',
  'step-up-sip-calculator',
  'swp-sustainability-calculator',
  'fd-calculator',
  'lumpsum-calculator',
  'rd-calculator',
  'retirement-corpus-calculator',
  'inflation-calculator'
]);

const LOAN_SLUGS = new Set([
  'emi-calculator',
  'home-loan-emi-calculator',
  'car-loan-emi-calculator',
  'personal-loan-emi-calculator',
  'education-loan-emi-calculator',
  'bike-loan-emi-calculator',
  'gold-loan-emi-calculator',
  'business-loan-emi-calculator',
  'mortgage-emi-calculator',
  '15-year-mortgage-emi',
  '30-year-mortgage-emi',
  'loan-prepayment-calculator',
  'credit-card-interest-calculator',
  'dti-ratio-calculator'
]);

const HEALTH_SLUGS = new Set([
  'bmi-calculator',
  'bmi-imperial-calculator',
  'bmr-calculator',
  'tdee-calculator',
  'daily-water-intake-calculator',
  'protein-intake-calculator',
  'ideal-body-weight-calculator',
  'body-fat-deurenberg-estimator',
  'lean-body-mass-calculator',
  'calorie-deficit-weight-loss',
  'heart-rate-zones-calculator',
  'one-rep-max-calculator',
  'sleep-cycle-duration-calculator',
  'caffeine-half-life-calculator',
  'waist-to-height-ratio-calculator',
  'waist-to-hip-ratio-calculator'
]);

const STOCK_SLUGS = new Set([
  'stock-average-price-calculator',
  'dividend-yield-calculator',
  'pe-ratio-calculator'
]);

const HARDWARE_SLUGS = new Set([
  'ups-backup-time-calculator',
  'solar-panel-output-calculator',
  'ac-tonnage-calculator',
  'radiation-dose-converter',
  'msv-to-mrem'
]);

const SECURITY_SLUGS = new Set([
  'chmod-calculator',
  'base64-encoder-decoder',
  'password-generator',
  'pin-code-generator',
  'memorable-passphrase-generator'
]);

function resolveDisclaimer(slug) {
  if (INVESTMENT_SLUGS.has(slug)) return 'investment';
  if (LOAN_SLUGS.has(slug)) return 'loan';
  if (HEALTH_SLUGS.has(slug)) return 'health';
  if (STOCK_SLUGS.has(slug)) return 'stock';
  if (HARDWARE_SLUGS.has(slug)) return 'hardware';
  if (SECURITY_SLUGS.has(slug)) return 'security';
  return undefined;
}

const files = [
  'converters.json',
  'calculators.json',
  'text.json',
  'developer.json',
  'image-pdf.json',
  'visual.json',
  'date-everyday.json'
];

let beforeCount = 0;
let afterCount = 0;
const redirects = {};

// Add direct merge redirects (applying any final canonical slug renames)
for (const [oldSlug, targetSlug] of Object.entries(MERGE_TO_CANONICAL)) {
  redirects[oldSlug] = RENAME_SLUG_MAP[targetSlug] ?? targetSlug;
}
for (const [oldSlug, newSlug] of Object.entries(RENAME_SLUG_MAP)) {
  redirects[oldSlug] = newSlug;
}

for (const file of files) {
  const fullPath = path.join(registryDir, file);
  const items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  beforeCount += items.length;

  const kept = [];
  for (const tool of items) {
    if (HIGH_RISK_SLUGS.has(tool.slug)) {
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(MERGE_TO_CANONICAL, tool.slug)) {
      continue;
    }

    // Upgrade specific canonical tools
    const updated = { ...tool };
    if (RENAME_SLUG_MAP[tool.slug]) {
      updated.slug = RENAME_SLUG_MAP[tool.slug];
      updated.id = updated.slug;
    }

    if (updated.slug === 'statistics-calculator') {
      updated.name = 'Statistics Calculator';
      updated.description =
        'Calculate mean, median, mode, population & sample standard deviation, variance, range, min, max, and sum from any list of numbers.';
      updated.tags = ['statistics', 'mean', 'median', 'mode', 'std-dev', 'variance'];
      updated.aliases = ['mean average', 'median calculator', 'standard deviation', 'variance'];
      updated.config = {
        formula: 'statistics',
        fields: [
          {
            id: 'values',
            label: 'Numbers (comma, space, or line separated)',
            type: 'text',
            defaultValue: '12, 18, 22, 18, 30, 42'
          }
        ]
      };
      updated.seo = {
        title: 'Statistics Calculator (Mean, Median, Mode, Std Dev) – ForgeKit',
        description:
          'Compute mean, median, mode, variance, and standard deviation directly in your browser.'
      };
    } else if (updated.slug === 'randomizer') {
      updated.name = 'Randomizer (RNG, Dice, Coin & Yes/No)';
      updated.description =
        'All-in-one client-side randomizer: random number range, 2d6 dice roller, coin flipper, Yes/No oracle, name picker, and team splitter.';
      updated.tags = ['randomizer', 'rng', 'dice', 'coin-flip', 'yes-no', 'name-picker'];
      updated.aliases = ['dice roller', 'coin flip', 'yes no flipper', 'random number', 'raffle'];
      updated.popular = true;
      updated.config = { mode: 'randomizer', defaultRandomMode: 'number' };
      updated.seo = {
        title: 'Randomizer (RNG, Dice Roller, Coin Flip & Yes/No) – ForgeKit',
        description:
          'Cryptographically fair random numbers, 2d6 dice roll, coin flip, Yes/No decision, and team splitter.'
      };
    } else if (updated.slug === 'pomodoro-focus-timer') {
      updated.name = 'Pomodoro & Countdown Timer';
      updated.description =
        'Focus timer with instant presets for Classic 25/5, Deep Work 50/10, 15m Standup, and 5m Quick Break.';
      updated.aliases = ['pomodoro', 'countdown timer', '5 minute timer', '15 minute timer', '50 10 timer'];
    } else if (updated.slug === 'chmod-calculator') {
      updated.name = 'Chmod Calculator';
      updated.description =
        'Convert Linux file permissions between octal (755, 644, 600) and symbolic (rwxr-xr-x) notation with instant presets.';
      updated.aliases = ['chmod 755', 'chmod 644', 'chmod 600', 'linux permissions'];
    } else if (updated.slug === 'cron-expression-explainer') {
      updated.name = 'Cron Explainer';
      updated.description =
        'Translate 5-field cron schedules into readable English with built-in presets for 5-minute, hourly, and midnight runs.';
      updated.aliases = ['cron parser', 'cron every 5 minutes', 'midnight cron', 'crontab'];
    } else if (updated.slug === 'duplicate-line-remover') {
      updated.name = 'Sort & Dedupe';
      updated.description =
        'Remove duplicate lines, sort alphabetically (A–Z / Z–A), trim whitespace, and strip empty lines in one click.';
      updated.aliases = ['sort lines', 'deduplicate', 'unique lines', 'remove empty lines', 'trim lines'];
    } else if (updated.slug === 'text-diff-checker') {
      updated.name = 'Text Diff Checker';
      updated.description =
        'Compare code, JSON, .env configs, CSV lists, or article drafts line-by-line with color-coded diff highlighting.';
      updated.aliases = ['diff checker', 'compare text', 'code diff', 'json diff', 'env diff'];
    } else if (updated.slug === 'lorem-ipsum-paragraphs') {
      updated.name = 'Lorem Ipsum Generator';
      updated.description =
        'Generate customizable placeholder paragraphs, sentences, or exact word counts locally in your browser.';
      updated.aliases = ['lorem ipsum', 'dummy text', 'placeholder text', '100 words', '5 paragraphs'];
    } else if (updated.slug === 'uuid-v4-generator') {
      updated.name = 'UUID Generator';
      updated.description =
        'Generate single or batch RFC 4122 UUID v4 / GUID identifiers with customizable count, hyphens, and uppercase options.';
      updated.aliases = ['uuid', 'guid', 'batch uuid', 'uuid v4'];
    } else if (updated.slug === 'ohms-law-voltage-calculator') {
      updated.name = "Ohm's Law Calculator";
      updated.description =
        "Compute voltage (V = I × R), electrical power (W), and resistance equivalents from current and load.";
      updated.aliases = ['ohms law', 'voltage calculator', 'current calculator', 'resistance calculator'];
    } else if (updated.slug === 'image-resizer') {
      updated.description =
        'Resize any image locally on HTML5 Canvas with built-in presets for Instagram, YouTube, LinkedIn, X, Passport, OG, HD/4K, and PWA icons.';
      updated.aliases = [
        ...(updated.aliases || []),
        'instagram resizer',
        'youtube thumbnail resizer',
        'linkedin banner',
        'passport photo size',
        'favicon resizer'
      ];
    } else if (updated.slug === 'base64-encoder-decoder') {
      updated.aliases = [
        ...(updated.aliases || []),
        'base64 encode',
        'base64 decode',
        'kubernetes secret base64',
        'basic auth base64'
      ];
    }

    const disclaimer = resolveDisclaimer(updated.slug);
    if (disclaimer) {
      updated.disclaimer = disclaimer;
    } else {
      delete updated.disclaimer;
    }

    kept.push(updated);
  }

  afterCount += kept.length;
  fs.writeFileSync(fullPath, JSON.stringify(kept, null, 2) + '\n', 'utf8');
  console.log(`${file}: ${items.length} -> ${kept.length}`);
}

fs.writeFileSync(
  path.join(registryDir, 'redirects.json'),
  JSON.stringify(redirects, null, 2) + '\n',
  'utf8'
);

console.log(`Total tools: ${beforeCount} -> ${afterCount} (removed/merged ${beforeCount - afterCount}, redirects: ${Object.keys(redirects).length})`);
