// Pure client-side cryptography & developer formatters (0 backend calls)

// ---- 1. Pure RFC 1321 MD5 ----
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
];

const MD5_K = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0
);

export function md5Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const origBitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, origBitLen >>> 0, true);
  view.setUint32(paddedLen - 4, Math.floor(origBitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      F = (F + A + MD5_K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << MD5_S[i]) | (F >>> (32 - MD5_S[i])))) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return Array.from(out)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ---- 2. Web Crypto HMAC & AES-256-GCM ----
export async function computeHmacHex(
  message: string,
  secret: string,
  algo: 'SHA-256' | 'SHA-512' | 'SHA-1' = 'SHA-256'
): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: algo },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function aesGcmEncrypt(plaintext: string, passphrase: string): Promise<string> {
  if (!passphrase) throw new Error('Passphrase is required for encryption.');
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    new TextEncoder().encode(plaintext)
  );
  return [
    bytesToBase64(salt),
    bytesToBase64(iv),
    bytesToBase64(new Uint8Array(cipherBuffer))
  ].join(':');
}

export async function aesGcmDecrypt(payload: string, passphrase: string): Promise<string> {
  if (!passphrase) throw new Error('Passphrase is required for decryption.');
  const parts = payload.trim().split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid AES payload format (expected salt:iv:ciphertext).');
  }
  const [saltB64, ivB64, cipherB64] = parts;
  const salt = base64ToBytes(saltB64);
  const iv = base64ToBytes(ivB64);
  const cipherBytes = base64ToBytes(cipherB64);
  const key = await deriveAesKey(passphrase, salt);
  const plainBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    cipherBytes.buffer as ArrayBuffer
  );
  return new TextDecoder().decode(plainBuffer);
}

// ---- 3. Lazy YAML <-> JSON ----
export async function jsonToYaml(jsonStr: string): Promise<{ valid: boolean; output: string; error?: string }> {
  try {
    const parsed = JSON.parse(jsonStr);
    const yaml = await import('js-yaml');
    return { valid: true, output: yaml.dump(parsed, { indent: 2, lineWidth: 100 }) };
  } catch (err) {
    return { valid: false, output: '', error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

export async function yamlToJson(yamlStr: string): Promise<{ valid: boolean; output: string; error?: string }> {
  try {
    const yaml = await import('js-yaml');
    const parsed = yaml.load(yamlStr);
    return { valid: true, output: JSON.stringify(parsed ?? null, null, 2) };
  } catch (err) {
    return { valid: false, output: '', error: err instanceof Error ? err.message : 'Invalid YAML' };
  }
}

// ---- 4. XML <-> JSON (pure lightweight parser, works in Browser + Node) ----
interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

function unescapeXmlText(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseXmlAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(raw)) !== null) {
    attrs[m[1]] = unescapeXmlText(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

function nodeToJsonValue(node: XmlNode): unknown {
  const hasAttrs = Object.keys(node.attrs).length > 0;
  if (node.children.length === 0) {
    if (!hasAttrs) return node.text;
    return { '@attributes': node.attrs, ...(node.text ? { '#text': node.text } : {}) };
  }
  const obj: Record<string, unknown> = {};
  if (hasAttrs) obj['@attributes'] = node.attrs;
  if (node.text) obj['#text'] = node.text;
  for (const child of node.children) {
    const childVal = nodeToJsonValue(child);
    if (Object.prototype.hasOwnProperty.call(obj, child.tag)) {
      const prev = obj[child.tag];
      if (Array.isArray(prev)) prev.push(childVal);
      else obj[child.tag] = [prev, childVal];
    } else {
      obj[child.tag] = childVal;
    }
  }
  return obj;
}

export function xmlToJson(xmlStr: string): { valid: boolean; output: string; error?: string } {
  const cleaned = xmlStr
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
  if (!cleaned) return { valid: false, output: '', error: 'Enter XML content to convert.' };

  const stack: XmlNode[] = [];
  let root: XmlNode | null = null;
  const tokenRe = /<(\/?)([a-zA-Z0-9_:-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(cleaned)) !== null) {
    const [, closingSlash, tagName, attrRaw, selfSlash, textPart] = match;
    if (textPart !== undefined) {
      const trimmed = textPart.trim();
      if (trimmed && stack.length > 0) {
        stack[stack.length - 1].text += (stack[stack.length - 1].text ? ' ' : '') + unescapeXmlText(trimmed);
      }
      continue;
    }

    if (closingSlash) {
      const popped = stack.pop();
      if (!popped || popped.tag !== tagName) {
        return { valid: false, output: '', error: `Mismatched closing tag </${tagName}>.` };
      }
      continue;
    }

    const node: XmlNode = {
      tag: tagName,
      attrs: parseXmlAttrs(attrRaw || ''),
      children: [],
      text: ''
    };
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else if (!root) {
      root = node;
    }
    if (!selfSlash) {
      stack.push(node);
    }
  }

  if (!root || stack.length > 0) {
    return { valid: false, output: '', error: 'Invalid or unclosed XML elements.' };
  }

  return {
    valid: true,
    output: JSON.stringify({ [root.tag]: nodeToJsonValue(root) }, null, 2)
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildXmlElement(tag: string, value: unknown, indent = ''): string {
  if (value === null || value === undefined) return `${indent}<${tag} />`;
  if (typeof value !== 'object') {
    return `${indent}<${tag}>${escapeXml(String(value))}</${tag}>`;
  }
  if (Array.isArray(value)) {
    return value.map((item) => buildXmlElement(tag, item, indent)).join('\n');
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return `${indent}<${tag} />`;
  const inner = entries.map(([k, v]) => buildXmlElement(k, v, `${indent}  `)).join('\n');
  return `${indent}<${tag}>\n${inner}\n${indent}</${tag}>`;
}

export function jsonToXml(jsonStr: string): { valid: boolean; output: string; error?: string } {
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const keys = Object.keys(parsed as Record<string, unknown>);
      if (keys.length === 1) {
        return {
          valid: true,
          output: `<?xml version="1.0" encoding="UTF-8"?>\n${buildXmlElement(keys[0], (parsed as Record<string, unknown>)[keys[0]])}`
        };
      }
    }
    return {
      valid: true,
      output: `<?xml version="1.0" encoding="UTF-8"?>\n${buildXmlElement('root', parsed)}`
    };
  } catch (err) {
    return { valid: false, output: '', error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

// ---- 5. JSON to TypeScript ----
export function jsonToTypeScript(
  jsonStr: string,
  rootName = 'RootObject'
): { valid: boolean; output: string; error?: string } {
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    const interfaces: string[] = [];
    const seen = new Set<string>();

    const toPascal = (s: string) =>
      s
        .replace(/[^a-zA-Z0-9]+/g, ' ')
        .trim()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join('') || 'Item';

    const inferType = (val: unknown, nameHint: string): string => {
      if (val === null) return 'null';
      if (typeof val === 'string') return 'string';
      if (typeof val === 'number') return 'number';
      if (typeof val === 'boolean') return 'boolean';
      if (Array.isArray(val)) {
        if (val.length === 0) return 'unknown[]';
        const elemTypes = Array.from(new Set(val.map((item) => inferType(item, `${nameHint}Item`))));
        const union = elemTypes.length === 1 ? elemTypes[0] : `(${elemTypes.join(' | ')})`;
        return `${union}[]`;
      }
      if (typeof val === 'object') {
        let ifaceName = toPascal(nameHint);
        while (seen.has(ifaceName)) ifaceName += 'Sub';
        seen.add(ifaceName);

        const entries = Object.entries(val as Record<string, unknown>);
        const lines = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeKey}: ${inferType(v, k)};`;
        });
        interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
        return ifaceName;
      }
      return 'unknown';
    };

    const rootType = inferType(parsed, rootName);
    if (Array.isArray(parsed)) {
      interfaces.push(`export type ${toPascal(rootName)}List = ${rootType};`);
    }
    return { valid: true, output: interfaces.reverse().join('\n\n') };
  } catch (err) {
    return { valid: false, output: '', error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

// ---- 6. JSONPath Evaluator ----
export function evaluateJsonPath(
  jsonStr: string,
  pathExpr: string
): { valid: boolean; output: string; count: number; error?: string } {
  try {
    const data: unknown = JSON.parse(jsonStr);
    const expr = pathExpr.trim();
    if (!expr || !expr.startsWith('$')) {
      return { valid: false, output: '', count: 0, error: 'JSONPath must start with $ (e.g. $.store.book[*].author)' };
    }

    // Parse path steps after $
    const tokens: string[] = [];
    let rest = expr.slice(1);
    while (rest.length > 0) {
      if (rest.startsWith('..')) {
        const m = rest.match(/^\.\.([a-zA-Z0-9_$-]+|\*)/);
        if (!m) return { valid: false, output: '', count: 0, error: `Invalid recursive token near "${rest}"` };
        tokens.push(`..${m[1]}`);
        rest = rest.slice(m[0].length);
      } else if (rest.startsWith('.')) {
        const m = rest.match(/^\.([a-zA-Z0-9_$-]+|\*)/);
        if (!m) return { valid: false, output: '', count: 0, error: `Invalid dot token near "${rest}"` };
        tokens.push(m[1]);
        rest = rest.slice(m[0].length);
      } else if (rest.startsWith('[')) {
        const closeIdx = rest.indexOf(']');
        if (closeIdx === -1) return { valid: false, output: '', count: 0, error: 'Unclosed [ bracket' };
        tokens.push(`[${rest.slice(1, closeIdx).trim()}]`);
        rest = rest.slice(closeIdx + 1);
      } else {
        return { valid: false, output: '', count: 0, error: `Unexpected token near "${rest}"` };
      }
    }

    const collectRecursive = (node: unknown, key: string): unknown[] => {
      const hits: unknown[] = [];
      if (Array.isArray(node)) {
        for (const item of node) {
          if (key === '*') hits.push(item);
          hits.push(...collectRecursive(item, key));
        }
      } else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          if (key === '*' || k === key) hits.push(v);
          hits.push(...collectRecursive(v, key));
        }
      }
      return hits;
    };

    let current: unknown[] = [data];
    for (const tok of tokens) {
      const next: unknown[] = [];
      for (const item of current) {
        if (tok.startsWith('..')) {
          next.push(...collectRecursive(item, tok.slice(2)));
        } else if (tok === '*' || tok === '[*]') {
          if (Array.isArray(item)) next.push(...item);
          else if (item && typeof item === 'object') next.push(...Object.values(item as Record<string, unknown>));
        } else if (tok.startsWith('[') && tok.endsWith(']')) {
          const inner = tok.slice(1, -1).trim();
          const filterMatch = inner.match(/^\?\(@\.([a-zA-Z0-9_$-]+)\s*(==|!=|>|<)\s*(.+)\)$/);
          if (filterMatch && Array.isArray(item)) {
            const [, prop, op, rawTarget] = filterMatch;
            const target = rawTarget.replace(/^['"]|['"]$/g, '');
            for (const elem of item) {
              if (!elem || typeof elem !== 'object') continue;
              const propVal = (elem as Record<string, unknown>)[prop];
              const ok =
                op === '=='
                  ? String(propVal) === target
                  : op === '!='
                    ? String(propVal) !== target
                    : op === '>'
                      ? Number(propVal) > Number(target)
                      : Number(propVal) < Number(target);
              if (ok) next.push(elem);
            }
          } else if (inner.includes(':') && Array.isArray(item)) {
            const [sStr, eStr] = inner.split(':');
            const s = sStr ? Number(sStr) : 0;
            const e = eStr ? Number(eStr) : item.length;
            next.push(...item.slice(s, e));
          } else if (/^-?\d+$/.test(inner) && Array.isArray(item)) {
            const idx = Number(inner);
            const resolved = idx < 0 ? item.length + idx : idx;
            if (resolved >= 0 && resolved < item.length) next.push(item[resolved]);
          } else if (item && typeof item === 'object') {
            const key = inner.replace(/^['"]|['"]$/g, '');
            if (key in (item as Record<string, unknown>)) {
              next.push((item as Record<string, unknown>)[key]);
            }
          }
        } else if (item && typeof item === 'object' && !Array.isArray(item)) {
          if (tok in (item as Record<string, unknown>)) {
            next.push((item as Record<string, unknown>)[tok]);
          }
        }
      }
      current = next;
    }

    return {
      valid: true,
      count: current.length,
      output: JSON.stringify(current.length === 1 ? current[0] : current, null, 2)
    };
  } catch (err) {
    return { valid: false, output: '', count: 0, error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

// ---- 7. HTML / CSS / JS Minifier & Beautifier ----
export function formatOrMinifyWebCode(
  code: string,
  lang: 'html' | 'css' | 'js',
  action: 'beautify' | 'minify'
): string {
  const trimmed = code.trim();
  if (!trimmed) return '';

  if (action === 'minify') {
    if (lang === 'html') {
      return trimmed
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    if (lang === 'css') {
      return trimmed
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s*([{}:;,>+~])\s*/g, '$1')
        .replace(/;}/g, '}')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    return trimmed
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '')
      .replace(/\s*([{}();,=+\-*/<>!&|?:])\s*/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  // Beautify
  if (lang === 'css') {
    return trimmed
      .replace(/\s*\{\s*/g, ' {\n  ')
      .replace(/\s*;\s*/g, ';\n  ')
      .replace(/\s*\}\s*/g, '\n}\n\n')
      .replace(/\n\s+\n}/g, '\n}')
      .trim();
  }

  if (lang === 'html') {
    const tokens = trimmed.replace(/>\s*</g, '>\n<').split('\n');
    let depth = 0;
    const voidTags = /^<(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
    return tokens
      .map((line) => {
        const l = line.trim();
        if (l.startsWith('</')) depth = Math.max(0, depth - 1);
        const out = `${'  '.repeat(depth)}${l}`;
        if (l.startsWith('<') && !l.startsWith('</') && !l.startsWith('<!') && !l.endsWith('/>') && !voidTags.test(l) && !l.includes('</')) {
          depth++;
        }
        return out;
      })
      .join('\n');
  }

  // JS basic brace beautifier
  let depth = 0;
  return trimmed
    .replace(/\s*\{\s*/g, ' {\n')
    .replace(/\s*\}\s*/g, '\n}\n')
    .replace(/;\s*/g, ';\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('}')) depth = Math.max(0, depth - 1);
      const out = `${'  '.repeat(depth)}${line}`;
      if (line.endsWith('{')) depth++;
      return out;
    })
    .join('\n');
}

// ---- 8. SQL Formatter ----
const SQL_NEWLINE_CLAUSES = [
  'SELECT',
  'FROM',
  'WHERE',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'FULL JOIN',
  'JOIN',
  'ON',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'LIMIT',
  'OFFSET',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'UNION ALL',
  'UNION'
];

export function formatSql(sql: string, minify = false): string {
  const normalized = sql.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  if (minify) return normalized;

  let out = normalized;
  for (const kw of SQL_NEWLINE_CLAUSES) {
    const escaped = kw.replace(/\s+/g, '\\s+');
    out = out.replace(new RegExp(`\\b(${escaped})\\b`, 'gi'), () => `\n${kw}`);
  }
  out = out.replace(/\b(AND|OR)\b/gi, (_, m: string) => `\n  ${m.toUpperCase()}`);
  out = out.replace(/,\s*/g, ',\n  ');
  return out.trim();
}

// ---- 9. cURL to Fetch / Axios ----
export function convertCurlToCode(curlInput: string): { fetchCode: string; axiosCode: string } {
  const singleLine = curlInput.replace(/\\\r?\n/g, ' ').trim();
  const urlMatch = singleLine.match(/https?:\/\/[^\s'"]+/);
  const url = urlMatch ? urlMatch[0] : 'https://api.example.com/resource';

  const methodMatch = singleLine.match(/(?:-X|--request)\s+['"]?([A-Z]+)['"]?/i);
  const headers: Record<string, string> = {};
  const headerRe = /(?:-H|--header)\s+['"]([^'"]+)['"]/g;
  let hm: RegExpExecArray | null;
  while ((hm = headerRe.exec(singleLine)) !== null) {
    const colon = hm[1].indexOf(':');
    if (colon > 0) {
      headers[hm[1].slice(0, colon).trim()] = hm[1].slice(colon + 1).trim();
    }
  }

  const dataMatch = singleLine.match(/(?:-d|--data|--data-raw)\s+(['"])([\s\S]*?)\1/);
  const body = dataMatch ? dataMatch[2] : undefined;
  const method = (methodMatch?.[1] ?? (body ? 'POST' : 'GET')).toUpperCase();

  const headerJson = JSON.stringify(headers, null, 2);
  const fetchLines = [`const response = await fetch('${url}', {`, `  method: '${method}',`];
  if (Object.keys(headers).length > 0) fetchLines.push(`  headers: ${headerJson.replace(/\n/g, '\n  ')},`);
  if (body !== undefined) fetchLines.push(`  body: ${JSON.stringify(body)},`);
  fetchLines.push('});', 'const data = await response.json();');

  const axiosConfig: string[] = [`  method: '${method.toLowerCase()}',`, `  url: '${url}',`];
  if (Object.keys(headers).length > 0) axiosConfig.push(`  headers: ${headerJson.replace(/\n/g, '\n  ')},`);
  if (body !== undefined) axiosConfig.push(`  data: ${JSON.stringify(body)},`);
  const axiosLines = [
    `const { data } = await axios({`,
    ...axiosConfig,
    '});'
  ];

  return { fetchCode: fetchLines.join('\n'), axiosCode: axiosLines.join('\n') };
}

// ---- 10. User-Agent Parser ----
export interface ParsedUserAgent {
  browser: string;
  os: string;
  device: 'Mobile' | 'Tablet' | 'Desktop' | 'Bot / Crawler';
  engine: string;
}

export function parseUserAgent(ua: string): ParsedUserAgent {
  const s = ua.trim();
  const isBot = /bot|crawl|spider|slurp|curl|wget/i.test(s);
  const isTablet = /ipad|tablet|playbook|silk/i.test(s);
  const isMobile = !isTablet && /iphone|ipod|android.*mobile|windows phone|blackberry/i.test(s);
  const device: ParsedUserAgent['device'] = isBot
    ? 'Bot / Crawler'
    : isTablet
      ? 'Tablet'
      : isMobile
        ? 'Mobile'
        : 'Desktop';

  let browser = 'Unknown Browser';
  const edg = s.match(/Edg(?:e|A|iOS)?\/([\d.]+)/);
  const opr = s.match(/(?:OPR|Opera)\/([\d.]+)/);
  const chrome = s.match(/Chrome\/([\d.]+)/);
  const firefox = s.match(/Firefox\/([\d.]+)/);
  const safari = s.match(/Version\/([\d.]+).*Safari/);
  if (edg) browser = `Microsoft Edge ${edg[1]}`;
  else if (opr) browser = `Opera ${opr[1]}`;
  else if (chrome) browser = `Google Chrome ${chrome[1]}`;
  else if (firefox) browser = `Mozilla Firefox ${firefox[1]}`;
  else if (safari) browser = `Apple Safari ${safari[1]}`;

  let os = 'Unknown OS';
  if (/Windows NT 10\.0/.test(s)) os = 'Windows 10 / 11';
  else if (/Mac OS X ([\d_]+)/.test(s)) os = `macOS ${s.match(/Mac OS X ([\d_]+)/)![1].replace(/_/g, '.')}`;
  else if (/Android ([\d.]+)/.test(s)) os = `Android ${s.match(/Android ([\d.]+)/)![1]}`;
  else if (/iPhone OS ([\d_]+)/.test(s)) os = `iOS ${s.match(/iPhone OS ([\d_]+)/)![1].replace(/_/g, '.')}`;
  else if (/Linux/.test(s)) os = 'Linux';

  let engine = 'Unknown';
  if (/AppleWebKit\/[\d.]+/.test(s)) engine = /Chrome|Edg/.test(s) ? 'Blink' : 'WebKit';
  else if (/Gecko\/[\d.]+/.test(s)) engine = 'Gecko';

  return { browser, os, device, engine };
}

// ---- 11. Fake Data Generator ----
const FIRST_NAMES = ['Aarav', 'Maya', 'Liam', 'Sophia', 'Rohan', 'Elena', 'Noah', 'Diya', 'Kai', 'Nora'];
const LAST_NAMES = ['Sharma', 'Patel', 'Mercer', 'Chen', 'Kowalski', 'Vance', 'Nair', 'Rossi', 'Kim', 'Silva'];
const CITIES = ['Bengaluru', 'San Francisco', 'London', 'Tokyo', 'Berlin', 'Toronto', 'Austin', 'Singapore'];
const COMPANIES = ['Aether Labs', 'ForgeWorks', 'Solstice Cloud', 'Vanguard AI', 'Kestrel Systems', 'Apex Mesh'];

export function generateFakeDataset(count = 5, format: 'json' | 'csv' | 'sql' = 'json'): string {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const pick = <T,>(arr: T[], idx: number) => arr[(idx * 7 + 3) % arr.length];

  const rows = Array.from({ length: safeCount }, (_, i) => {
    const first = pick(FIRST_NAMES, i + 1);
    const last = pick(LAST_NAMES, i + 2);
    const domain = pick(COMPANIES, i).toLowerCase().replace(/\s+/g, '');
    return {
      id: i + 1,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@${domain}.example`,
      city: pick(CITIES, i + 3),
      company: pick(COMPANIES, i),
      phone: `+1-555-${String(100 + ((i * 37) % 899)).padStart(3, '0')}-${String(1000 + ((i * 193) % 8999)).padStart(4, '0')}`
    };
  });

  if (format === 'csv') {
    const headers = Object.keys(rows[0]).join(',');
    const body = rows.map((r) => Object.values(r).map((v) => JSON.stringify(v)).join(','));
    return [headers, ...body].join('\n');
  }
  if (format === 'sql') {
    return rows
      .map(
        (r) =>
          `INSERT INTO users (id, name, email, city, company, phone) VALUES (${r.id}, '${r.name}', '${r.email}', '${r.city}', '${r.company}', '${r.phone}');`
      )
      .join('\n');
  }
  return JSON.stringify(rows, null, 2);
}

// ---- 12. IP / CIDR Subnet Calculator ----
export interface IpCidrResult {
  valid: boolean;
  error?: string;
  ip?: string;
  prefix?: number;
  subnetMask?: string;
  wildcardMask?: string;
  networkAddress?: string;
  broadcastAddress?: string;
  firstHost?: string;
  lastHost?: string;
  totalAddresses?: number;
  usableHosts?: number;
  ipClass?: string;
  scope?: string;
  binaryIp?: string;
}

function intToIpv4(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
}

export function calculateIpCidr(rawInput: string): IpCidrResult {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
  if (!match) {
    return { valid: false, error: 'Enter a valid IPv4 CIDR (e.g. 192.168.1.42/24).' };
  }
  const octets = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
  if (octets.some((o) => o < 0 || o > 255)) {
    return { valid: false, error: 'Each IPv4 octet must be between 0 and 255.' };
  }
  const prefix = match[5] !== undefined ? Number(match[5]) : 24;
  if (prefix < 0 || prefix > 32) {
    return { valid: false, error: 'CIDR prefix must be between /0 and /32.' };
  }

  const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);
  const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalAddresses - 2);
  const firstHostInt = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0;
  const lastHostInt = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

  const firstOctet = octets[0];
  const ipClass =
    firstOctet < 128 ? 'Class A' : firstOctet < 192 ? 'Class B' : firstOctet < 224 ? 'Class C' : firstOctet < 240 ? 'Class D (Multicast)' : 'Class E';
  const isPrivate =
    firstOctet === 10 ||
    (firstOctet === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (firstOctet === 192 && octets[1] === 168);

  return {
    valid: true,
    ip: octets.join('.'),
    prefix,
    subnetMask: intToIpv4(maskInt),
    wildcardMask: intToIpv4(wildcardInt),
    networkAddress: intToIpv4(networkInt),
    broadcastAddress: intToIpv4(broadcastInt),
    firstHost: intToIpv4(firstHostInt),
    lastHost: intToIpv4(lastHostInt),
    totalAddresses,
    usableHosts,
    ipClass,
    scope: firstOctet === 127 ? 'Loopback' : isPrivate ? 'Private (RFC 1918)' : 'Public',
    binaryIp: octets.map((o) => o.toString(2).padStart(8, '0')).join('.')
  };
}

// ---- 13. ASCII & Unicode Reference Table ----
export interface AsciiEntry {
  dec: number;
  hex: string;
  oct: string;
  bin: string;
  char: string;
  unicode: string;
  description: string;
}

const CONTROL_NAMES: Record<number, string> = {
  0: 'NUL (Null)',
  9: 'TAB (Horizontal Tab)',
  10: 'LF (Line Feed)',
  13: 'CR (Carriage Return)',
  27: 'ESC (Escape)',
  32: 'SPACE',
  127: 'DEL (Delete)'
};

export const ASCII_TABLE: AsciiEntry[] = Array.from({ length: 128 }, (_, dec) => {
  const char = dec >= 33 && dec <= 126 ? String.fromCharCode(dec) : CONTROL_NAMES[dec] ?? `CTRL-${dec}`;
  return {
    dec,
    hex: `0x${dec.toString(16).toUpperCase().padStart(2, '0')}`,
    oct: dec.toString(8).padStart(3, '0'),
    bin: dec.toString(2).padStart(8, '0'),
    char,
    unicode: `U+${dec.toString(16).toUpperCase().padStart(4, '0')}`,
    description:
      dec >= 48 && dec <= 57
        ? 'Digit'
        : dec >= 65 && dec <= 90
          ? 'Uppercase Letter'
          : dec >= 97 && dec <= 122
            ? 'Lowercase Letter'
            : dec >= 33 && dec <= 126
              ? 'Printable Symbol'
              : 'Control Character'
  };
});
