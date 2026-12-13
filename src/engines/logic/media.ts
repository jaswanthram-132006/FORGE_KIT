export type ImageOutputMime = 'image/webp' | 'image/png' | 'image/jpeg';

const MIME_MAP: Record<ImageOutputMime, { ext: string; label: string }> = {
  'image/webp': { ext: 'webp', label: 'WebP' },
  'image/png': { ext: 'png', label: 'PNG' },
  'image/jpeg': { ext: 'jpg', label: 'JPEG' }
};

export function getExtensionForMime(mime: ImageOutputMime): string {
  return MIME_MAP[mime]?.ext ?? 'png';
}

export function getLabelForMime(mime: ImageOutputMime): string {
  return MIME_MAP[mime]?.label ?? 'PNG';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx++;
  }
  const decimals = idx === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[idx]}`;
}

export function calculateSavingsPercent(originalBytes: number, newBytes: number): number {
  if (originalBytes <= 0) return 0;
  return Math.round(((originalBytes - newBytes) / originalBytes) * 100);
}

export function calculateAspectDimensions(
  origWidth: number,
  origHeight: number,
  targetWidth: number,
  targetHeight: number,
  changed: 'width' | 'height',
  lockAspect: boolean
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(targetWidth || origWidth || 1));
  const safeH = Math.max(1, Math.round(targetHeight || origHeight || 1));

  if (!lockAspect || origWidth <= 0 || origHeight <= 0) {
    return { width: safeW, height: safeH };
  }

  const ratio = origWidth / origHeight;
  if (changed === 'width') {
    return {
      width: safeW,
      height: Math.max(1, Math.round(safeW / ratio))
    };
  }
  return {
    width: Math.max(1, Math.round(safeH * ratio)),
    height: safeH
  };
}

export function parsePageRanges(
  rangeStr: string,
  totalPages: number
): { pages: number[]; error?: string } {
  const trimmed = rangeStr.trim();
  if (!trimmed) {
    return { pages: [], error: 'Enter page numbers or ranges (e.g., 1-3, 5).' };
  }
  if (totalPages <= 0) {
    return { pages: [], error: 'PDF has no pages.' };
  }

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  const selected = new Set<number>();

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end > totalPages || start > end) {
        return {
          pages: [],
          error: `Range "${part}" is outside valid pages 1–${totalPages}.`
        };
      }
      for (let p = start; p <= end; p++) {
        selected.add(p - 1);
      }
      continue;
    }

    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Page "${page}" is outside valid pages 1–${totalPages}.`
        };
      }
      selected.add(page - 1);
      continue;
    }

    return { pages: [], error: `Invalid range token "${part}".` };
  }

  return { pages: Array.from(selected).sort((a, b) => a - b) };
}
