import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const registryDir = path.resolve(__dirname, '../src/registry');

const FILES = [
  'converters.json',
  'calculators.json',
  'text.json',
  'developer.json',
  'image-pdf.json',
  'visual.json',
  'date-everyday.json'
];

const REMOVED_HIGH_RISK = new Set([
  'income-tax-india-new-regime',
  'hra-exemption-calculator',
  'ctc-to-in-hand-salary',
  'gratuity-calculator',
  'gst-5-percent-calculator',
  'gst-12-percent-calculator',
  'gst-18-percent-calculator',
  'gst-28-percent-calculator'
]);

const FINANCE_DISCL = new Set([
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
  'sip-calculator',
  'mutual-fund-sip-calculator',
  'elss-sip-calculator',
  'crorepati-sip-calculator',
  'usd-sip-calculator',
  'step-up-sip-calculator',
  'swp-sustainability-calculator',
  'lumpsum-calculator',
  'fd-calculator',
  'rd-calculator',
  'retirement-corpus-calculator',
  'inflation-calculator',
  'loan-prepayment-calculator',
  'credit-card-interest-calculator',
  'dti-ratio-calculator',
  'emergency-fund-calculator',
  'stock-average-price-calculator',
  'dividend-yield-calculator',
  'pe-ratio-calculator',
  'rental-yield-calculator',
  'gst-calculator',
  'vat-sales-tax-calculator',
  'reverse-vat-extractor',
  'ppf-calculator',
  'epf-calculator',
  'nps-calculator'
]);

const HEALTH_DISCL = new Set([
  'protein-intake-calculator',
  'daily-water-intake-calculator',
  'calorie-deficit-weight-loss',
  'heart-rate-zones-calculator',
  'sleep-cycle-duration-calculator',
  'caffeine-half-life-calculator',
  'body-fat-deurenberg-estimator',
  'steps-to-calories-distance-calculator'
]);

const UNIVERSITY_DISCL = new Set([
  'cgpa-to-percentage-calculator',
  'percentage-to-cgpa-calculator'
]);

const LAND_DISCL = new Set([
  'land-area-converter',
  'bigha-to-acre',
  'guntha-to-sqft',
  'ground-to-sqft',
  'sqft-to-cent',
  'cent-to-sqft',
  'acre-to-cent'
]);

const HOLIDAYS_DISCL = new Set(['working-business-days-calculator']);

const SIZING_DISCL = new Set([
  'shoe-size-converter',
  'us-to-uk-shoe-size',
  'clothing-size-converter',
  'ring-size-converter'
]);

const VERIFY_DISCL = new Set(['upi-payment-qr-generator']);
const SHA1_DISCL = new Set(['sha1-hash-generator']);
const RNG_DISCL = new Set(['randomizer']);

const PRIVACY_BADGE_SLUGS = new Set([
  'jwt-decoder',
  'base64-encoder-decoder',
  'env-to-json-converter',
  'chmod-calculator',
  'sha256-hash-generator',
  'sha512-hash-generator',
  'sha1-hash-generator',
  'md5-hash-generator',
  'hmac-generator',
  'aes-encrypt-decrypt',
  'password-generator',
  'pin-code-generator',
  'memorable-passphrase-generator',
  'wifi-qr-generator'
]);

const REWORKED_6_CALCULATORS = [
  {
    id: 'gst-calculator',
    name: 'GST Calculator',
    slug: 'gst-calculator',
    category: 'calculators',
    engine: 'formula',
    description:
      'Add or extract tax from a base or gross amount using your own custom user-entered tax percentage.',
    tags: ['gst', 'tax', 'inclusive', 'exclusive', 'percentage'],
    aliases: ['gst inclusive exclusive', 'custom gst calculator'],
    icon: 'Receipt',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'gst',
      currencySymbol: '₹',
      fields: [
        {
          id: 'amount',
          label: 'Amount',
          type: 'number',
          defaultValue: 1000,
          min: 0,
          max: 1000000000,
          step: 10,
          prefix: '₹'
        },
        {
          id: 'gstRate',
          label: 'Custom Rate (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 100,
          step: 0.1,
          suffix: '%'
        },
        {
          id: 'mode',
          label: 'Calculation Mode',
          type: 'toggle',
          defaultValue: 'add',
          options: [
            { label: 'Add Tax', value: 'add' },
            { label: 'Remove Tax', value: 'remove' }
          ]
        }
      ]
    },
    seo: {
      title: 'GST Calculator – ForgeKit',
      description:
        'Add or extract GST from any amount using a custom user-entered tax rate.'
    }
  },
  {
    id: 'vat-sales-tax-calculator',
    name: 'VAT / Sales Tax Calculator',
    slug: 'vat-sales-tax-calculator',
    category: 'calculators',
    engine: 'formula',
    description:
      'Compute tax amount and gross invoice total from a net price using your entered VAT or sales tax rate.',
    tags: ['vat', 'sales tax', 'invoice', 'tax', 'percentage'],
    aliases: ['sales tax calculator', 'vat adder'],
    icon: 'Receipt',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'custom',
      customTitle: 'Gross Total (Incl. Tax)',
      customPrefix: '$',
      customDecimals: 2,
      customExpression: 'netAmount * (1 + taxRate / 100)',
      secondaryExpressions: [
        {
          id: 'taxAmount',
          label: 'Tax Amount',
          expression: 'netAmount * (taxRate / 100)',
          prefix: '$',
          accent: 'pink'
        }
      ],
      fields: [
        {
          id: 'netAmount',
          label: 'Net Amount',
          type: 'number',
          defaultValue: 1000,
          min: 0,
          max: 1000000000,
          step: 10,
          prefix: '$'
        },
        {
          id: 'taxRate',
          label: 'Custom Tax Rate (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 100,
          step: 0.1,
          suffix: '%'
        }
      ]
    },
    seo: {
      title: 'VAT / Sales Tax Calculator – ForgeKit',
      description:
        'Calculate VAT or sales tax and total price using a custom user-entered tax percentage.'
    }
  },
  {
    id: 'reverse-vat-extractor',
    name: 'Reverse VAT / Tax Extractor',
    slug: 'reverse-vat-extractor',
    category: 'calculators',
    engine: 'formula',
    description:
      'Extract pre-tax base price and included tax amount from a gross total using your custom tax rate.',
    tags: ['reverse vat', 'reverse tax', 'extract tax', 'gross to net'],
    aliases: ['reverse sales tax calculator', 'remove vat'],
    icon: 'Receipt',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'custom',
      customTitle: 'Net Base Price (Excl. Tax)',
      customPrefix: '$',
      customDecimals: 2,
      customExpression: 'grossAmount / (1 + taxRate / 100)',
      secondaryExpressions: [
        {
          id: 'extractedTax',
          label: 'Included Tax Amount',
          expression: 'grossAmount - (grossAmount / (1 + taxRate / 100))',
          prefix: '$',
          accent: 'pink'
        }
      ],
      fields: [
        {
          id: 'grossAmount',
          label: 'Tax-Inclusive Total',
          type: 'number',
          defaultValue: 1000,
          min: 0,
          max: 1000000000,
          step: 10,
          prefix: '$'
        },
        {
          id: 'taxRate',
          label: 'Custom Tax Rate (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 100,
          step: 0.1,
          suffix: '%'
        }
      ]
    },
    seo: {
      title: 'Reverse VAT / Tax Extractor – ForgeKit',
      description:
        'Extract net pre-tax price and included tax from a gross bill with a custom user-entered rate.'
    }
  },
  {
    id: 'ppf-calculator',
    name: 'PPF Calculator',
    slug: 'ppf-calculator',
    category: 'calculators',
    engine: 'formula',
    description:
      'Project long-term savings growth from monthly contributions using your own entered annual rate and duration.',
    tags: ['ppf', 'savings', 'compound', 'corpus', 'calculator'],
    aliases: ['public provident fund calculator', 'ppf estimator'],
    icon: 'TrendingUp',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'sip',
      currencySymbol: '₹',
      fields: [
        {
          id: 'monthlyInvestment',
          label: 'Monthly Contribution',
          type: 'number',
          defaultValue: 5000,
          min: 100,
          max: 10000000,
          step: 500,
          prefix: '₹'
        },
        {
          id: 'annualReturn',
          label: 'Annual Interest Rate (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 50,
          step: 0.1,
          suffix: '%'
        },
        {
          id: 'tenureYears',
          label: 'Duration',
          type: 'number',
          defaultValue: 15,
          min: 1,
          max: 50,
          step: 1,
          suffix: 'yrs'
        }
      ]
    },
    seo: {
      title: 'PPF Calculator – ForgeKit',
      description:
        'Estimate PPF savings maturity and yearly balance from your entered deposit and custom annual rate.'
    }
  },
  {
    id: 'epf-calculator',
    name: 'EPF Calculator',
    slug: 'epf-calculator',
    category: 'calculators',
    engine: 'formula',
    description:
      'Estimate cumulative provident savings from combined monthly contributions using a user-entered interest rate.',
    tags: ['epf', 'provident fund', 'savings', 'corpus', 'calculator'],
    aliases: ['employee provident fund calculator', 'epf estimator'],
    icon: 'TrendingUp',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'sip',
      currencySymbol: '₹',
      fields: [
        {
          id: 'monthlyInvestment',
          label: 'Combined Monthly Contribution',
          type: 'number',
          defaultValue: 6000,
          min: 100,
          max: 10000000,
          step: 500,
          prefix: '₹'
        },
        {
          id: 'annualReturn',
          label: 'Annual Interest Rate (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 50,
          step: 0.1,
          suffix: '%'
        },
        {
          id: 'tenureYears',
          label: 'Duration',
          type: 'number',
          defaultValue: 20,
          min: 1,
          max: 50,
          step: 1,
          suffix: 'yrs'
        }
      ]
    },
    seo: {
      title: 'EPF Calculator – ForgeKit',
      description:
        'Project provident fund growth over time using your entered monthly contribution and custom annual rate.'
    }
  },
  {
    id: 'nps-calculator',
    name: 'NPS Calculator',
    slug: 'nps-calculator',
    category: 'calculators',
    engine: 'formula',
    description:
      'Simulate long-term pension savings growth from monthly investments using your entered expected return rate.',
    tags: ['nps', 'pension', 'corpus', 'sip', 'calculator'],
    aliases: ['national pension scheme calculator', 'nps estimator'],
    icon: 'TrendingUp',
    popular: false,
    disclaimer: 'finance',
    config: {
      formula: 'sip',
      currencySymbol: '₹',
      fields: [
        {
          id: 'monthlyInvestment',
          label: 'Monthly Contribution',
          type: 'number',
          defaultValue: 5000,
          min: 100,
          max: 10000000,
          step: 500,
          prefix: '₹'
        },
        {
          id: 'annualReturn',
          label: 'Expected Annual Return (% — User Entered)',
          type: 'number',
          defaultValue: '',
          placeholder: 'Enter custom %',
          min: 0,
          max: 50,
          step: 0.1,
          suffix: '%'
        },
        {
          id: 'tenureYears',
          label: 'Duration',
          type: 'number',
          defaultValue: 25,
          min: 1,
          max: 50,
          step: 1,
          suffix: 'yrs'
        }
      ]
    },
    seo: {
      title: 'NPS Calculator – ForgeKit',
      description:
        'Estimate long-term NPS savings corpus from your entered monthly contribution and custom return rate.'
    }
  }
];

const registries = {};
for (const file of FILES) {
  const fullPath = path.join(registryDir, file);
  let items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));

  // Remove the 8 high-risk tools if present
  items = items.filter((t) => !REMOVED_HIGH_RISK.has(t.slug));

  // Rework / normalize every tool
  for (const tool of items) {
    // Strip old disclaimer/privacyBadge first so ONLY exact specified ones remain
    delete tool.disclaimer;
    delete tool.privacyBadge;

    // Trademark rename: Liquid Glass -> Glassmorphism Generator
    if (tool.slug === 'liquid-glass-generator') {
      tool.id = 'glassmorphism-generator';
      tool.slug = 'glassmorphism-generator';
      tool.name = 'Glassmorphism Generator';
      tool.description =
        'Craft frosted glassmorphism CSS cards with live backdrop blur, saturation, fill opacity, border highlight, and radius controls.';
      tool.tags = ['glassmorphism', 'backdrop-filter', 'blur', 'css', 'frosted', 'glass'];
      tool.aliases = ['glass css generator', 'frosted glass css', 'glassmorphism maker'];
      tool.seo = {
        title: 'Glassmorphism Generator – ForgeKit',
        description:
          'Craft frosted glassmorphism CSS cards with live backdrop blur, saturation, fill opacity, border highlight, and radius controls.'
      };
    }

    // Rename ELSS Tax Saver SIP -> ELSS SIP Calculator (remove tax-saving claims)
    if (tool.slug === 'elss-sip-calculator') {
      tool.name = 'ELSS SIP Calculator';
      tool.description =
        'Estimate future corpus, invested capital, and yearly returns for an equity-linked systematic investment plan.';
      tool.aliases = ['elss sip calculator', 'elss mutual fund sip'];
      tool.seo = {
        title: 'ELSS SIP Calculator – ForgeKit',
        description:
          'Estimate future corpus, invested capital, and yearly returns for an equity-linked systematic investment plan.'
      };
    }

    // Remove remaining "Liquid Glass" marketing strings in sample defaults / descriptions
    if (typeof tool.description === 'string' && tool.description.includes('Liquid Glass')) {
      tool.description = tool.description.replace(/Liquid Glass/gi, 'frosted-glass');
    }
    if (tool.config && typeof tool.config.defaultInput === 'string') {
      tool.config.defaultInput = tool.config.defaultInput.replace(/Liquid Glass/gi, 'Glassmorphism');
    }
    if (tool.config && typeof tool.config.defaultSecondaryInput === 'string') {
      tool.config.defaultSecondaryInput = tool.config.defaultSecondaryInput.replace(
        /Liquid Glass/gi,
        'Glassmorphism'
      );
    }

    // Apply exact refined disclaimers
    if (FINANCE_DISCL.has(tool.slug)) tool.disclaimer = 'finance';
    else if (HEALTH_DISCL.has(tool.slug)) tool.disclaimer = 'health';
    else if (UNIVERSITY_DISCL.has(tool.slug)) tool.disclaimer = 'university';
    else if (LAND_DISCL.has(tool.slug)) tool.disclaimer = 'land';
    else if (HOLIDAYS_DISCL.has(tool.slug)) tool.disclaimer = 'holidays';
    else if (SIZING_DISCL.has(tool.slug)) tool.disclaimer = 'sizing';
    else if (VERIFY_DISCL.has(tool.slug)) tool.disclaimer = 'verify';
    else if (SHA1_DISCL.has(tool.slug)) tool.disclaimer = 'sha1';
    else if (RNG_DISCL.has(tool.slug)) tool.disclaimer = 'rng';

    // Apply exact local privacy badge
    if (PRIVACY_BADGE_SLUGS.has(tool.slug)) {
      tool.privacyBadge = true;
    }
  }

  registries[file] = items;
}

// Re-add the 6 reworked user-entered-rate calculators (idempotent replace/append)
const calcList = registries['calculators.json'];
const reworkedMap = new Map(REWORKED_6_CALCULATORS.map((t) => [t.slug, t]));
for (let i = 0; i < calcList.length; i++) {
  if (reworkedMap.has(calcList[i].slug)) {
    calcList[i] = reworkedMap.get(calcList[i].slug);
    reworkedMap.delete(calcList[i].slug);
  }
}
for (const remaining of reworkedMap.values()) {
  calcList.push(remaining);
}

for (const file of FILES) {
  fs.writeFileSync(path.join(registryDir, file), `${JSON.stringify(registries[file], null, 2)}\n`, 'utf8');
}

// Update redirects.json: remove any high-risk redirects & update old glass redirects -> glassmorphism-generator
const redirectsPath = path.join(registryDir, 'redirects.json');
const redirects = JSON.parse(fs.readFileSync(redirectsPath, 'utf8'));
for (const k of Object.keys(redirects)) {
  if (REMOVED_HIGH_RISK.has(k) || REMOVED_HIGH_RISK.has(redirects[k])) {
    delete redirects[k];
  } else if (redirects[k] === 'liquid-glass-generator') {
    redirects[k] = 'glassmorphism-generator';
  }
}
redirects['liquid-glass-generator'] = 'glassmorphism-generator';
fs.writeFileSync(redirectsPath, `${JSON.stringify(redirects, null, 2)}\n`, 'utf8');

let total = 0;
for (const file of FILES) {
  total += registries[file].length;
  console.log(`${file}: ${registries[file].length}`);
}
console.log(`TOTAL TOOLS: ${total}`);
