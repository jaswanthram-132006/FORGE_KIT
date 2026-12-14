import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const registryDir = path.resolve(__dirname, '../src/registry');

const redirectsPath = path.join(registryDir, 'redirects.json');
const redirects = JSON.parse(fs.readFileSync(redirectsPath, 'utf8'));

const FILES = [
  'converters.json',
  'calculators.json',
  'text.json',
  'developer.json',
  'image-pdf.json',
  'visual.json',
  'date-everyday.json'
];

const existingIds = new Set();
const existingSlugs = new Set();

const registries = {};
for (const file of FILES) {
  const fullPath = path.join(registryDir, file);
  const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  registries[file] = data;
  for (const tool of data) {
    existingIds.add(tool.id);
    existingSlugs.add(tool.slug);
  }
}

const makeTool = ({
  slug,
  name,
  category,
  engine,
  description,
  tags,
  aliases = [],
  icon = 'Wrench',
  popular = false,
  disclaimer,
  config
}) => ({
  id: slug,
  name,
  slug,
  category,
  engine,
  description,
  tags,
  aliases,
  icon,
  ...(popular ? { popular: true } : {}),
  ...(disclaimer ? { disclaimer } : {}),
  config,
  seo: {
    title: `${name} – ForgeKit`,
    description: `${description} 100% private and free offline browser utility.`
  }
});

const ADDITIONS = {
  'image-pdf.json': [
    makeTool({
      slug: 'image-to-pdf',
      name: 'Image to PDF Converter',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Combine multiple JPG, PNG, or WebP images into a single A4 or fit-to-image PDF in your browser.',
      tags: ['image', 'pdf', 'jpg to pdf', 'png to pdf', 'combine'],
      aliases: ['jpg to pdf', 'png to pdf', 'photos to pdf'],
      icon: 'FileText',
      popular: true,
      config: { mode: 'image-to-pdf' }
    }),
    makeTool({
      slug: 'pdf-compressor',
      name: 'PDF Compressor',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Shrink PDF file size offline using lossless stream packing or adjustable JPEG page compression.',
      tags: ['pdf', 'compress', 'reduce size', 'shrink'],
      aliases: ['compress pdf', 'reduce pdf size'],
      icon: 'FileText',
      popular: true,
      config: { mode: 'pdf-compress', defaultQuality: 0.72 }
    }),
    makeTool({
      slug: 'pdf-to-jpg',
      name: 'PDF to JPG Converter',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Render every page of a PDF document into downloadable high-resolution JPG images locally.',
      tags: ['pdf', 'jpg', 'convert', 'render', 'images'],
      aliases: ['pdf to image', 'pdf to png'],
      icon: 'Image',
      popular: true,
      config: { mode: 'pdf-to-jpg' }
    }),
    makeTool({
      slug: 'pdf-page-manager',
      name: 'PDF Page Manager & Watermark',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Rotate, reorder, delete PDF pages, stamp text watermarks, and add page numbers 100% locally.',
      tags: ['pdf', 'rotate', 'reorder', 'delete pages', 'watermark', 'page numbers'],
      aliases: ['rotate pdf', 'watermark pdf', 'organize pdf'],
      icon: 'FileText',
      config: { mode: 'pdf-page-manager' }
    }),
    makeTool({
      slug: 'image-cropper',
      name: 'Image Cropper',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Crop PNG, JPG, and WebP images with custom coordinates or 1:1, 16:9, and 4:3 aspect presets.',
      tags: ['image', 'crop', 'cut', 'trim', 'aspect ratio'],
      aliases: ['crop image', 'photo cropper'],
      icon: 'Crop',
      config: { mode: 'image-crop' }
    }),
    makeTool({
      slug: 'image-rotate-flip',
      name: 'Image Rotate & Flip',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Rotate photos by 90 or 180 degrees and flip horizontally or vertically offline.',
      tags: ['image', 'rotate', 'flip', 'mirror'],
      aliases: ['rotate image', 'flip image', 'mirror photo'],
      icon: 'RotateCw',
      config: { mode: 'image-rotate-flip' }
    }),
    makeTool({
      slug: 'image-ocr-text',
      name: 'OCR — Image to Text',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Extract editable text from screenshots, scans, and photos offline using client-side Tesseract OCR.',
      tags: ['ocr', 'image to text', 'tesseract', 'scan', 'extract text'],
      aliases: ['extract text from image', 'photo to text'],
      icon: 'ScanText',
      popular: true,
      config: { mode: 'image-ocr' }
    }),
    makeTool({
      slug: 'exif-viewer-remover',
      name: 'EXIF Viewer & Metadata Remover',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Inspect camera EXIF tags inside JPEG photos and strip hidden metadata for privacy before sharing.',
      tags: ['exif', 'metadata', 'privacy', 'strip exif', 'photo tags'],
      aliases: ['remove exif', 'exif cleaner'],
      icon: 'ShieldCheck',
      config: { mode: 'exif-viewer-stripper' }
    }),
    makeTool({
      slug: 'svg-optimizer',
      name: 'SVG Optimizer & Minifier',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Strip comments, editor metadata, and redundant whitespace from SVG icons cleanly in-browser.',
      tags: ['svg', 'optimize', 'minify', 'clean', 'vector'],
      aliases: ['minify svg', 'svgo'],
      icon: 'Sparkles',
      config: { mode: 'svg-optimizer' }
    }),
    makeTool({
      slug: 'favicon-pack-generator',
      name: 'ICO & Favicon Pack Generator',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Generate multi-resolution favicon.ico files and 16px, 32px, 48px, and 180px PNG icons locally.',
      tags: ['favicon', 'ico', 'app icon', 'apple touch icon'],
      aliases: ['png to ico', 'favicon maker'],
      icon: 'Sparkles',
      config: { mode: 'favicon-pack' }
    })
  ],
  'developer.json': [
    makeTool({
      slug: 'md5-hash-generator',
      name: 'MD5 Hash Generator',
      category: 'developer',
      engine: 'codec',
      description: 'Compute RFC 1321 MD5 128-bit hexadecimal checksums instantly for any input string.',
      tags: ['md5', 'hash', 'checksum', 'digest'],
      aliases: ['md5 checksum'],
      icon: 'Lock',
      disclaimer: 'security',
      config: { mode: 'md5-hash', defaultInput: 'ForgeKit' }
    }),
    makeTool({
      slug: 'hmac-generator',
      name: 'HMAC Signature Generator',
      category: 'developer',
      engine: 'codec',
      description: 'Generate keyed HMAC-SHA256, HMAC-SHA512, and HMAC-SHA1 signatures locally via Web Crypto.',
      tags: ['hmac', 'sha256', 'signature', 'auth', 'webhook'],
      aliases: ['hmac sha256'],
      icon: 'ShieldCheck',
      disclaimer: 'security',
      config: { mode: 'hmac-generator', defaultInput: 'payload-to-sign', defaultSecondaryInput: 'secret-key', defaultAlgo: 'SHA-256' }
    }),
    makeTool({
      slug: 'aes-encrypt-decrypt',
      name: 'AES-256 Encrypt & Decrypt',
      category: 'developer',
      engine: 'codec',
      description: 'Encrypt and decrypt sensitive text locally with AES-GCM and PBKDF2 passphrase derivation.',
      tags: ['aes', 'encrypt', 'decrypt', 'cipher', 'webcrypto'],
      aliases: ['aes encryption', 'aes decryption'],
      icon: 'Lock',
      disclaimer: 'security',
      config: { mode: 'aes-encrypt-decrypt', defaultInput: 'Confidential text', defaultSecondaryInput: 'passphrase-123' }
    }),
    makeTool({
      slug: 'json-yaml-converter',
      name: 'JSON ↔ YAML Converter',
      category: 'developer',
      engine: 'codec',
      description: 'Convert between JSON objects and clean YAML configuration files bidirectionally.',
      tags: ['json', 'yaml', 'yml', 'kubernetes', 'config'],
      aliases: ['yaml to json', 'json to yaml'],
      icon: 'Code2',
      popular: true,
      config: { mode: 'json-yaml', defaultInput: '{\n  "name": "forgekit",\n  "offline": true\n}' }
    }),
    makeTool({
      slug: 'xml-json-converter',
      name: 'XML ↔ JSON Converter',
      category: 'developer',
      engine: 'codec',
      description: 'Transform XML feeds and config documents to JSON and back cleanly inside the browser.',
      tags: ['xml', 'json', 'convert', 'parser'],
      aliases: ['xml to json', 'json to xml'],
      icon: 'Code2',
      config: { mode: 'xml-json', defaultInput: '<tool name="ForgeKit"><offline>true</offline></tool>' }
    }),
    makeTool({
      slug: 'json-to-typescript',
      name: 'JSON to TypeScript Interface',
      category: 'developer',
      engine: 'codec',
      description: 'Infer typed TypeScript interfaces automatically from sample JSON payloads.',
      tags: ['json', 'typescript', 'interface', 'types', 'codegen'],
      aliases: ['json2ts', 'ts interface generator'],
      icon: 'Braces',
      popular: true,
      config: { mode: 'json-to-ts', defaultInput: '{\n  "id": 1,\n  "title": "ForgeKit",\n  "tags": ["offline", "pwa"]\n}', defaultSecondaryInput: 'ToolPayload' }
    }),
    makeTool({
      slug: 'jsonpath-tester',
      name: 'JSONPath Expression Tester',
      category: 'developer',
      engine: 'codec',
      description: 'Evaluate JSONPath queries like $.items[*].name live against any JSON payload.',
      tags: ['jsonpath', 'query', 'json', 'filter'],
      aliases: ['json path evaluator'],
      icon: 'Search',
      config: { mode: 'jsonpath-tester', defaultInput: '{\n  "items": [\n    { "name": "Alpha", "ok": true },\n    { "name": "Beta", "ok": false }\n  ]\n}', defaultSecondaryInput: '$.items[*].name' }
    }),
    makeTool({
      slug: 'code-minifier-beautifier',
      name: 'HTML / CSS / JS Formatter & Minifier',
      category: 'developer',
      engine: 'codec',
      description: 'Beautify or minify HTML, CSS, and JavaScript snippets in one offline workspace.',
      tags: ['html', 'css', 'js', 'minify', 'beautify', 'format'],
      aliases: ['css minifier', 'js minifier', 'html formatter'],
      icon: 'Code2',
      config: { mode: 'code-formatter-minifier', defaultLang: 'css', defaultFormatAction: 'beautify', defaultInput: '.glass{backdrop-filter:blur(16px);padding:16px;}' }
    }),
    makeTool({
      slug: 'sql-formatter',
      name: 'SQL Query Formatter',
      category: 'developer',
      engine: 'codec',
      description: 'Format, uppercase keywords, indent clauses, or minify SQL queries instantly.',
      tags: ['sql', 'format', 'beautify', 'minify', 'database'],
      aliases: ['format sql', 'sql beautifier'],
      icon: 'Database',
      config: { mode: 'sql-formatter', defaultInput: 'select id, name from tools where offline = true order by name asc;' }
    }),
    makeTool({
      slug: 'curl-to-fetch-axios',
      name: 'cURL to Fetch / Axios Converter',
      category: 'developer',
      engine: 'codec',
      description: 'Convert cURL terminal commands into ready-to-paste JavaScript Fetch and Axios code.',
      tags: ['curl', 'fetch', 'axios', 'http', 'api'],
      aliases: ['curl to fetch', 'curl to js'],
      icon: 'Terminal',
      config: { mode: 'curl-to-code', defaultInput: "curl -X POST https://api.example.com/v1/items -H 'Content-Type: application/json' -d '{\"active\":true}'" }
    }),
    makeTool({
      slug: 'user-agent-parser',
      name: 'User-Agent Parser',
      category: 'developer',
      engine: 'codec',
      description: 'Decode browser, OS, rendering engine, and device type from any User-Agent header.',
      tags: ['user-agent', 'browser', 'device', 'parser'],
      aliases: ['ua parser', 'what is my user agent'],
      icon: 'Globe',
      config: { mode: 'user-agent-parser' }
    }),
    makeTool({
      slug: 'fake-data-generator',
      name: 'Fake Test Data Generator',
      category: 'developer',
      engine: 'codec',
      description: 'Generate sample user records, emails, roles, and UUIDs in JSON or CSV format offline.',
      tags: ['mock', 'fake data', 'json', 'csv', 'seed'],
      aliases: ['mock json generator', 'test data'],
      icon: 'Database',
      config: { mode: 'fake-data-generator', defaultCount: 5 }
    }),
    makeTool({
      slug: 'ip-cidr-subnet-calculator',
      name: 'IP / CIDR Subnet Calculator',
      category: 'developer',
      engine: 'codec',
      description: 'Compute network, broadcast, usable host range, subnet mask, and wildcard from IPv4 CIDR.',
      tags: ['ip', 'cidr', 'subnet', 'network', 'netmask'],
      aliases: ['subnet calculator', 'ipv4 cidr'],
      icon: 'Network',
      config: { mode: 'ip-cidr-calculator', defaultInput: '192.168.1.42/24' }
    }),
    makeTool({
      slug: 'ascii-unicode-table',
      name: 'ASCII & Unicode Reference Table',
      category: 'developer',
      engine: 'codec',
      description: 'Searchable ASCII 0–127 table (Dec/Hex/Oct) plus instant Unicode U+ code-point inspector.',
      tags: ['ascii', 'unicode', 'hex', 'character table', 'utf8'],
      aliases: ['ascii chart', 'unicode lookup'],
      icon: 'Table',
      config: { mode: 'ascii-unicode-table' }
    })
  ],
  'calculators.json': [
    makeTool({
      slug: 'scientific-calculator',
      name: 'Scientific Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Full browser scientific calculator with trig, logarithms, powers, Deg/Rad toggle, memory, and keyboard input.',
      tags: ['scientific', 'calculator', 'trig', 'sin', 'cos', 'log', 'math'],
      aliases: ['sci calc', 'trigonometry calculator'],
      icon: 'Calculator',
      popular: true,
      config: { mode: 'scientific-calc' }
    }),
    makeTool({
      slug: 'anna-university-cgpa-calculator',
      name: 'Anna University CGPA & SGPA Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Calculate SGPA and CGPA using Anna University 10-point letter grades (O, A+, A, B+, B, C) and subject credits.',
      tags: ['anna university', 'cgpa', 'sgpa', 'gpa', 'grades'],
      aliases: ['au cgpa', 'anna university gpa'],
      icon: 'GraduationCap',
      popular: true,
      config: { mode: 'anna-cgpa' }
    }),
    makeTool({
      slug: 'gpa-4-0-calculator',
      name: '4.0 Scale GPA Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Compute semester or cumulative US 4.0 GPA weighted by course credit hours.',
      tags: ['gpa', '4.0 scale', 'college', 'grades', 'credits'],
      aliases: ['4.0 gpa', 'semester gpa'],
      icon: 'GraduationCap',
      config: { mode: 'gpa-4-calc' }
    }),
    makeTool({
      slug: 'fraction-calculator',
      name: 'Fraction Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Add, subtract, multiply, and divide fractions with automatic simplification and mixed numbers.',
      tags: ['fraction', 'math', 'simplify', 'numerator', 'denominator'],
      aliases: ['simplify fraction', 'fraction math'],
      icon: 'Calculator',
      config: { mode: 'fraction-calc' }
    }),
    makeTool({
      slug: 'gcd-lcm-calculator',
      name: 'GCD & LCM Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Compute Greatest Common Divisor (HCF) and Least Common Multiple for two or more integers.',
      tags: ['gcd', 'lcm', 'hcf', 'factors', 'math'],
      aliases: ['hcf calculator', 'greatest common divisor'],
      icon: 'Calculator',
      config: { mode: 'gcd-lcm' }
    }),
    makeTool({
      slug: 'prime-factorizer',
      name: 'Prime Checker & Factorizer',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Test primality, compute prime factorization, and list all positive divisors for any integer.',
      tags: ['prime', 'factorization', 'divisors', 'number theory'],
      aliases: ['is prime', 'prime factors'],
      icon: 'Hash',
      config: { mode: 'prime-factorizer' }
    }),
    makeTool({
      slug: 'matrix-calculator',
      name: 'Matrix Calculator (2x2 & 3x3)',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Add, subtract, multiply matrices and compute determinants and transposes locally.',
      tags: ['matrix', 'determinant', 'transpose', 'linear algebra'],
      aliases: ['matrix multiplication', 'determinant calculator'],
      icon: 'Grid',
      config: { mode: 'matrix-calc' }
    }),
    makeTool({
      slug: 'truth-table-generator',
      name: 'Boolean Truth Table Generator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Generate complete Boolean truth tables from expressions using AND, OR, NOT, XOR, ->, and <->.',
      tags: ['truth table', 'boolean', 'logic', 'digital logic', 'cs'],
      aliases: ['boolean table'],
      icon: 'Table',
      popular: true,
      config: { mode: 'truth-table' }
    }),
    makeTool({
      slug: 'kmap-solver',
      name: 'Karnaugh Map (K-Map) Solver',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Interactive 2, 3, and 4-variable K-Map grid with automatic SOP Boolean minimization.',
      tags: ['k-map', 'karnaugh', 'boolean minimization', 'sop', 'digital logic'],
      aliases: ['karnaugh map solver', '4 variable kmap'],
      icon: 'Grid',
      popular: true,
      config: { mode: 'kmap-solver' }
    }),
    makeTool({
      slug: 'logic-gate-simulator',
      name: 'Digital Logic Gate Simulator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Test AND, OR, XOR, NAND, NOR, XNOR, and NOT logic gates with interactive binary inputs.',
      tags: ['logic gate', 'nand', 'nor', 'xor', 'digital'],
      aliases: ['gate simulator'],
      icon: 'Cpu',
      config: { mode: 'logic-gate-sim' }
    }),
    makeTool({
      slug: 'twos-complement-calculator',
      name: "Two's Complement Calculator",
      category: 'calculators',
      engine: 'sci-cs',
      description: "Convert signed decimal numbers to 4, 8, 16, or 32-bit two's complement binary and hex.",
      tags: ['twos complement', 'binary', 'signed integer', 'computer architecture'],
      aliases: ['2s complement'],
      icon: 'Binary',
      config: { mode: 'twos-complement' }
    }),
    makeTool({
      slug: 'ieee-754-float-converter',
      name: 'IEEE 754 Float Converter',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Inspect Sign, Exponent, Mantissa bits, and 32-bit hex layout for IEEE 754 single floats.',
      tags: ['ieee 754', 'float', 'binary', 'mantissa', 'exponent'],
      aliases: ['float to binary'],
      icon: 'Cpu',
      config: { mode: 'ieee-754' }
    }),
    makeTool({
      slug: 'bitwise-calculator',
      name: 'Bitwise Operations Calculator',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Compute AND, OR, XOR, NOT, left shift, and right shift across decimal, hex, and binary.',
      tags: ['bitwise', 'and', 'or', 'xor', 'shift', 'binary'],
      aliases: ['bit shift calculator'],
      icon: 'Binary',
      config: { mode: 'bitwise-calc' }
    }),
    makeTool({
      slug: 'gray-hamming-code-converter',
      name: 'Gray Code & Hamming(7,4) Code',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Convert Binary ↔ Gray code and encode/detect/correct single-bit errors in Hamming(7,4).',
      tags: ['gray code', 'hamming code', 'error correction', 'digital'],
      aliases: ['binary to gray', 'hamming 7 4'],
      icon: 'Cpu',
      config: { mode: 'gray-hamming' }
    }),
    makeTool({
      slug: 'big-o-complexity-cheatsheet',
      name: 'Big-O Algorithm Cheat Sheet',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Searchable time and space complexity reference across sorting, graph, and data-structure algorithms.',
      tags: ['big-o', 'algorithms', 'time complexity', 'space complexity', 'dsa'],
      aliases: ['time complexity chart'],
      icon: 'BookOpen',
      config: { mode: 'big-o-cheatsheet' }
    }),
    makeTool({
      slug: 'resistor-color-code-calculator',
      name: '4-Band Resistor Colour Code',
      category: 'calculators',
      engine: 'sci-cs',
      description: 'Decode 4-band resistor colour stripes into resistance in Ohms/kOhms/MOhms and tolerance.',
      tags: ['resistor', 'ohms', 'electronics', 'color code'],
      aliases: ['resistor calculator'],
      icon: 'Zap',
      disclaimer: 'hardware',
      config: { mode: 'resistor-color-code' }
    })
  ],
  'converters.json': [
    makeTool({
      slug: 'number-to-words',
      name: 'Number to Words (Indian & International)',
      category: 'converters',
      engine: 'conversion',
      description: 'Spell numbers out in both Indian (Lakh / Crore) and International (Million / Billion) formats.',
      tags: ['number to words', 'lakh', 'crore', 'million', 'spelling'],
      aliases: ['amount in words', 'rupees in words'],
      icon: 'Hash',
      popular: true,
      config: { mode: 'number-to-words', defaultValue: '1254321' }
    }),
    makeTool({
      slug: 'text-to-binary-hex-ascii',
      name: 'Text to Binary / Hex / ASCII Converter',
      category: 'converters',
      engine: 'conversion',
      description: 'Convert UTF-8 text into binary, hexadecimal, decimal ASCII codes, octal, and back.',
      tags: ['binary', 'hex', 'ascii', 'text to binary', 'utf8'],
      aliases: ['binary translator', 'text to hex'],
      icon: 'Binary',
      config: { mode: 'text-binary-hex', defaultValue: 'ForgeKit' }
    }),
    makeTool({
      slug: 'morse-code-translator',
      name: 'Morse Code Translator',
      category: 'converters',
      engine: 'conversion',
      description: 'Encode plain text into ITU Morse code dots and dashes or decode Morse back to text.',
      tags: ['morse', 'dots', 'dashes', 'cipher', 'signal'],
      aliases: ['text to morse', 'morse decoder'],
      icon: 'Radio',
      config: { mode: 'morse-code', defaultValue: 'HELLO FORGEKIT' }
    }),
    makeTool({
      slug: 'rot13-caesar-cipher',
      name: 'ROT13 & Caesar Cipher Converter',
      category: 'converters',
      engine: 'conversion',
      description: 'Encode or decode ROT13 and custom Caesar shift ciphers with brute-force 25-shift preview.',
      tags: ['rot13', 'caesar cipher', 'shift cipher', 'text'],
      aliases: ['caesar shift', 'rot 13'],
      icon: 'KeyRound',
      config: { mode: 'caesar-cipher', defaultValue: 'ForgeKit Offline Tools', defaultShift: 13 }
    }),
    makeTool({
      slug: 'timezone-meeting-planner',
      name: 'Timezone Converter & Meeting Planner',
      category: 'converters',
      engine: 'date-utility',
      description: 'Slide UTC time to compare working-hour overlap across global cities simultaneously.',
      tags: ['timezone', 'meeting planner', 'utc', 'ist', 'est', 'overlap'],
      aliases: ['meeting time planner', 'time zone overlap'],
      icon: 'Clock',
      popular: true,
      config: { mode: 'timezone-planner' }
    })
  ],
  'text.json': [
    makeTool({
      slug: 'word-frequency-counter',
      name: 'Word Frequency Counter',
      category: 'text',
      engine: 'text',
      description: 'Rank the most frequently used words in your writing with occurrence counts and percentage share.',
      tags: ['word frequency', 'keyword density', 'count', 'analytics'],
      aliases: ['keyword density checker'],
      icon: 'BarChart3',
      config: { mode: 'word-frequency', defaultInput: 'ForgeKit tools run locally in your browser. Browser tools keep data local and fast.' }
    }),
    makeTool({
      slug: 'readability-score-checker',
      name: 'Readability Score (Flesch-Kincaid)',
      category: 'text',
      engine: 'text',
      description: 'Measure Flesch Reading Ease and Kincaid Grade Level to ensure clear, accessible prose.',
      tags: ['readability', 'flesch', 'grade level', 'writing'],
      aliases: ['flesch kincaid', 'reading level'],
      icon: 'BookOpen',
      config: { mode: 'readability-score', defaultInput: 'Clear writing helps readers grasp complex ideas quickly. Short sentences improve comprehension across every device.' }
    }),
    makeTool({
      slug: 'fancy-text-generator',
      name: 'Fancy Unicode Text Generator',
      category: 'text',
      engine: 'text',
      description: 'Convert normal text into Bold, Italic, Monospace, Small Caps, Bubble, and Squared Unicode styles.',
      tags: ['fancy text', 'unicode fonts', 'instagram bio', 'stylish text'],
      aliases: ['unicode font generator'],
      icon: 'Sparkles',
      config: { mode: 'fancy-text', defaultInput: 'ForgeKit Tools' }
    }),
    makeTool({
      slug: 'markdown-live-previewer',
      name: 'Markdown Live Previewer',
      category: 'text',
      engine: 'text',
      description: 'Write Markdown on the left and inspect styled headings, code blocks, lists, and HTML output live.',
      tags: ['markdown', 'preview', 'html', 'editor'],
      aliases: ['md preview', 'markdown editor'],
      icon: 'FileCode',
      popular: true,
      config: { mode: 'markdown-preview', defaultInput: '# ForgeKit Notes\n\nWrite **bold**, `inline code`, or lists:\n- Fast\n- Offline' }
    }),
    makeTool({
      slug: 'remove-line-breaks',
      name: 'Remove Line Breaks',
      category: 'text',
      engine: 'text',
      description: 'Join wrapped PDF or email lines into clean paragraphs using spaces, commas, or direct joins.',
      tags: ['line breaks', 'newlines', 'unwrap', 'clean text'],
      aliases: ['unwrap text', 'remove newlines'],
      icon: 'WrapText',
      config: { mode: 'remove-line-breaks', defaultInput: 'Line one wrapped\nin a PDF copy\npaste.' }
    }),
    makeTool({
      slug: 'text-to-speech',
      name: 'Text-to-Speech Reader',
      category: 'text',
      engine: 'text',
      description: 'Listen to any article or note read aloud locally via your browser Web Speech API with speed and pitch controls.',
      tags: ['tts', 'text to speech', 'voice', 'audio', 'accessibility'],
      aliases: ['read aloud', 'speech synthesizer'],
      icon: 'Volume2',
      config: { mode: 'text-to-speech', defaultInput: 'Welcome to ForgeKit. All utilities run privately inside your browser.' }
    })
  ],
  'visual.json': [
    makeTool({
      slug: 'color-palette-generator',
      name: 'Colour Palette Generator',
      category: 'visual',
      engine: 'visual',
      description: 'Generate harmonious Complementary, Analogous, Triadic, Tetradic, and Monochromatic palettes.',
      tags: ['color palette', 'harmony', 'scheme', 'design'],
      aliases: ['color scheme generator'],
      icon: 'Palette',
      popular: true,
      config: { mode: 'palette-generator', defaultHex: '#38bdf8' }
    }),
    makeTool({
      slug: 'palette-from-image',
      name: 'Colour Palette from Image',
      category: 'visual',
      engine: 'visual',
      description: 'Extract dominant colour swatches from any uploaded photo locally using an HTML5 Canvas.',
      tags: ['image palette', 'eyedropper', 'dominant colors', 'photo'],
      aliases: ['extract colors from image'],
      icon: 'Image',
      config: { mode: 'image-palette' }
    }),
    makeTool({
      slug: 'css-grid-flexbox-generator',
      name: 'CSS Grid & Flexbox Generator',
      category: 'visual',
      engine: 'visual',
      description: 'Interactively configure CSS Grid columns or Flexbox alignment with live preview and copyable CSS.',
      tags: ['css grid', 'flexbox', 'layout', 'css generator'],
      aliases: ['flexbox generator', 'grid layout'],
      icon: 'LayoutGrid',
      config: { mode: 'grid-flex-generator' }
    }),
    makeTool({
      slug: 'css-clip-path-animation-generator',
      name: 'Clip-Path & Keyframe Generator',
      category: 'visual',
      engine: 'visual',
      description: 'Pick polygon clip-path shapes and @keyframes motion presets with instant CSS export.',
      tags: ['clip-path', 'keyframes', 'animation', 'css'],
      aliases: ['css animation generator'],
      icon: 'Sparkles',
      config: { mode: 'clip-animation-generator' }
    }),
    makeTool({
      slug: 'svg-blob-wave-generator',
      name: 'SVG Blob & Wave Generator',
      category: 'visual',
      engine: 'visual',
      description: 'Create organic SVG blobs and layered section waves with randomization and one-click SVG download.',
      tags: ['svg', 'blob', 'wave', 'background', 'vector'],
      aliases: ['blob maker', 'svg wave'],
      icon: 'Sparkles',
      config: { mode: 'svg-blob-wave', defaultHex: '#38bdf8' }
    }),
    makeTool({
      slug: 'tailwind-color-shades',
      name: 'Tailwind Colour Shade Generator',
      category: 'visual',
      engine: 'visual',
      description: 'Generate a full 50–950 Tailwind CSS tint and shade scale from any brand HEX colour.',
      tags: ['tailwind', 'shades', 'color scale', '50-950'],
      aliases: ['tailwind palette'],
      icon: 'Palette',
      config: { mode: 'tailwind-shades', defaultHex: '#38bdf8' }
    }),
    makeTool({
      slug: 'color-blindness-simulator',
      name: 'Colour-Blindness Simulator',
      category: 'visual',
      engine: 'visual',
      description: 'Preview how colours appear under Protanopia, Deuteranopia, Tritanopia, and Achromatopsia.',
      tags: ['accessibility', 'color blindness', 'a11y', 'simulation'],
      aliases: ['colorblind test'],
      icon: 'Eye',
      config: { mode: 'color-blindness-sim', defaultHex: '#f472b6' }
    })
  ],
  'date-everyday.json': [
    makeTool({
      slug: 'typing-speed-test',
      name: 'Typing Speed Test (WPM & Accuracy)',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Measure your live words-per-minute (WPM) typing speed and character accuracy offline.',
      tags: ['typing test', 'wpm', 'speed', 'keyboard', 'accuracy'],
      aliases: ['wpm test'],
      icon: 'Keyboard',
      popular: true,
      config: { mode: 'typing-speed-test' }
    }),
    makeTool({
      slug: 'week-number-day-finder',
      name: 'Week Number & Day-of-Week Finder',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Find the ISO 8601 week number, day of year, quarter, and weekday for any calendar date.',
      tags: ['week number', 'iso week', 'day of year', 'calendar'],
      aliases: ['what week is it'],
      icon: 'CalendarDays',
      config: { mode: 'week-day-finder' }
    }),
    makeTool({
      slug: 'leap-year-checker',
      name: 'Leap Year Checker',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Check if any year is a leap year, inspect Gregorian divisibility rules, and see nearest leap years.',
      tags: ['leap year', 'calendar', 'february 29'],
      aliases: ['is leap year'],
      icon: 'Calendar',
      config: { mode: 'leap-year-checker' }
    }),
    makeTool({
      slug: 'spin-the-wheel',
      name: 'Spin the Wheel Decision Maker',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Add custom choices and spin a colorful interactive prize wheel to pick winners fairly.',
      tags: ['spin wheel', 'decision', 'random picker', 'raffle'],
      aliases: ['wheel of names', 'random wheel'],
      icon: 'Sparkles',
      config: { mode: 'spin-wheel' }
    }),
    makeTool({
      slug: 'local-notes-todo',
      name: 'Local Offline Notes & To-Do List',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Private scratchpad notes and daily to-do checklist automatically saved in browser localStorage.',
      tags: ['notes', 'todo', 'checklist', 'offline', 'localstorage'],
      aliases: ['notepad', 'todo list'],
      icon: 'CheckSquare',
      popular: true,
      config: { mode: 'local-notes-todo' }
    })
  ]
};

let addedCount = 0;
for (const [file, items] of Object.entries(ADDITIONS)) {
  const fullPath = path.join(registryDir, file);
  const current = registries[file];
  for (const item of items) {
    if (existingIds.has(item.id) || existingSlugs.has(item.slug)) {
      console.log(`Skipped duplicate: ${item.slug}`);
      continue;
    }
    if (redirects[item.slug]) {
      delete redirects[item.slug];
      console.log(`Removed superseded redirect: ${item.slug}`);
    }
    current.push(item);
    existingIds.add(item.id);
    existingSlugs.add(item.slug);
    addedCount += 1;
  }
  fs.writeFileSync(fullPath, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
}

fs.writeFileSync(redirectsPath, `${JSON.stringify(redirects, null, 2)}\n`, 'utf8');

console.log(`Added ${addedCount} new tools. Per-category counts:`);
let total = 0;
for (const file of FILES) {
  total += registries[file].length;
  console.log(`  ${file}: ${registries[file].length}`);
}
console.log(`TOTAL TOOLS: ${total}`);
