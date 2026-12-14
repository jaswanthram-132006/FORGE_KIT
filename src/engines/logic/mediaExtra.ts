export interface ExifTagEntry {
  tag: string;
  value: string;
}

export interface ExifParseResult {
  format: string;
  hasExif: boolean;
  tags: ExifTagEntry[];
}

const TIFF_TAG_NAMES: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x011a: 'X Resolution',
  0x011b: 'Y Resolution',
  0x0131: 'Software',
  0x0132: 'Modify Date',
  0x013b: 'Artist / Author',
  0x8298: 'Copyright',
  0x8769: 'Exif IFD Offset',
  0x8825: 'GPS IFD Offset',
  0x9003: 'Date Taken (Original)',
  0x9004: 'Create Date',
  0x920a: 'Focal Length',
  0xa002: 'Exif Width',
  0xa003: 'Exif Height'
};

function readAscii(view: DataView, offset: number, length: number): string {
  const chars: string[] = [];
  const end = Math.min(view.byteLength, offset + length);
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) chars.push(String.fromCharCode(code));
  }
  return chars.join('').trim();
}

export function parseJpegExif(buffer: ArrayBuffer): ExifParseResult {
  const view = new DataView(buffer);
  if (view.byteLength < 4) {
    return { format: 'Unknown', hasExif: false, tags: [] };
  }

  // Check PNG signature
  if (
    view.getUint8(0) === 0x89 &&
    view.getUint8(1) === 0x50 &&
    view.getUint8(2) === 0x4e &&
    view.getUint8(3) === 0x47
  ) {
    return {
      format: 'PNG',
      hasExif: false,
      tags: [{ tag: 'Container', value: 'PNG Image (Canvas re-export strips ancillary chunks)' }]
    };
  }

  // Check JPEG SOI 0xFFD8
  if (view.getUint16(0, false) !== 0xffd8) {
    return { format: 'Image', hasExif: false, tags: [] };
  }

  let offset = 2;
  const tags: ExifTagEntry[] = [];
  let hasExif = false;

  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
    const segLen = view.getUint16(offset + 2, false);
    if (segLen < 2 || offset + 2 + segLen > view.byteLength) break;

    if (marker === 0xe1 && segLen >= 14) {
      const header = readAscii(view, offset + 4, 6);
      if (header === 'Exif') {
        hasExif = true;
        const tiffStart = offset + 10;
        const byteOrder = view.getUint16(tiffStart, false);
        const littleEndian = byteOrder === 0x4949;
        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);

        const readIfd = (ifdPos: number, depth = 0) => {
          if (depth > 2 || ifdPos + 2 > view.byteLength) return;
          const count = view.getUint16(ifdPos, littleEndian);
          for (let i = 0; i < count; i++) {
            const entry = ifdPos + 2 + i * 12;
            if (entry + 12 > view.byteLength) break;
            const tagId = view.getUint16(entry, littleEndian);
            const type = view.getUint16(entry + 2, littleEndian);
            const numValues = view.getUint32(entry + 4, littleEndian);
            const valueOffset = view.getUint32(entry + 8, littleEndian);
            const name = TIFF_TAG_NAMES[tagId];

            if (tagId === 0x8769) {
              tags.push({ tag: 'Exif Sub-IFD', value: 'Present' });
              readIfd(tiffStart + valueOffset, depth + 1);
            } else if (tagId === 0x8825) {
              tags.push({ tag: 'GPS Metadata', value: 'Present (Location data detected)' });
            } else if (name && type === 2 && numValues > 0) {
              const strOffset = numValues <= 4 ? entry + 8 : tiffStart + valueOffset;
              const str = readAscii(view, strOffset, numValues);
              if (str) tags.push({ tag: name, value: str });
            } else if (name && (type === 3 || type === 4) && numValues === 1) {
              const num =
                type === 3
                  ? view.getUint16(entry + 8, littleEndian)
                  : view.getUint32(entry + 8, littleEndian);
              tags.push({ tag: name, value: String(num) });
            } else if (name && type === 5 && numValues === 1) {
              const rOff = tiffStart + valueOffset;
              if (rOff + 8 <= view.byteLength) {
                const n = view.getUint32(rOff, littleEndian);
                const d = view.getUint32(rOff + 4, littleEndian) || 1;
                tags.push({ tag: name, value: String(Math.round((n / d) * 100) / 100) });
              }
            }
          }
        };

        readIfd(tiffStart + firstIfdOffset);
        break;
      }
    }
    offset += 2 + segLen;
  }

  return { format: 'JPEG', hasExif, tags };
}

export interface SvgOptimizeOptions {
  removeComments?: boolean;
  removeMetadata?: boolean;
  roundDecimals?: boolean;
}

export function optimizeSvgString(
  rawSvg: string,
  options: SvgOptimizeOptions = {}
): { optimized: string; originalBytes: number; optimizedBytes: number; savingsPct: number } {
  const { removeComments = true, removeMetadata = true, roundDecimals = true } = options;
  let out = rawSvg.trim();

  if (removeComments) {
    out = out.replace(/<!--[\s\S]*?-->/g, '');
  }
  out = out.replace(/<\?xml[\s\S]*?\?>/gi, '');
  out = out.replace(/<!DOCTYPE[\s\S]*?>/gi, '');

  if (removeMetadata) {
    out = out.replace(/<metadata[\s\S]*?<\/metadata>/gi, '');
    out = out.replace(/\s+(?:xmlns:(?:sketch|illustrator|inkscape|sodipodi)|sketch:type|data-name)="[^"]*"/gi, '');
  }

  if (roundDecimals) {
    out = out.replace(/(\d+\.\d{3,})/g, (m) => String(Number(Number(m).toFixed(2))));
  }

  out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();

  const encoder = new TextEncoder();
  const originalBytes = encoder.encode(rawSvg).length;
  const optimizedBytes = encoder.encode(out).length;
  const savingsPct =
    originalBytes > 0 ? Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100) : 0;

  return { optimized: out, originalBytes, optimizedBytes, savingsPct };
}

export interface IcoFrameInput {
  size: number;
  pngBytes: Uint8Array;
}

/**
 * Builds a valid multi-resolution Windows .ico file embedding PNG images directly.
 */
export function buildMultiSizeIco(frames: IcoFrameInput[]): Uint8Array {
  const count = frames.length;
  const headerSize = 6 + count * 16;
  const totalDataSize = frames.reduce((sum, f) => sum + f.pngBytes.length, 0);
  const out = new Uint8Array(headerSize + totalDataSize);
  const view = new DataView(out.buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type = 1 (.ico)
  view.setUint16(4, count, true);

  let dataOffset = headerSize;
  for (let i = 0; i < count; i++) {
    const frame = frames[i];
    const dirOff = 6 + i * 16;
    const dimByte = frame.size >= 256 ? 0 : frame.size;
    view.setUint8(dirOff + 0, dimByte);
    view.setUint8(dirOff + 1, dimByte);
    view.setUint8(dirOff + 2, 0); // palette colors
    view.setUint8(dirOff + 3, 0); // reserved
    view.setUint16(dirOff + 4, 1, true); // planes
    view.setUint16(dirOff + 6, 32, true); // bits per pixel
    view.setUint32(dirOff + 8, frame.pngBytes.length, true);
    view.setUint32(dirOff + 12, dataOffset, true);

    out.set(frame.pngBytes, dataOffset);
    dataOffset += frame.pngBytes.length;
  }

  return out;
}
