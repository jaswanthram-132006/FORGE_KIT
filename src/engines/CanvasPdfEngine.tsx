import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FileUp,
  Image as ImageIcon,
  Lock,
  QrCode,
  RotateCcw,
  Trash2,
  Unlock
} from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useToast } from '@/components/Toast';
import {
  calculateAspectDimensions,
  calculateSavingsPercent,
  formatFileSize,
  getExtensionForMime,
  getLabelForMime,
  parsePageRanges,
  type ImageOutputMime
} from './logic/media';

export type CanvasPdfMode =
  | 'image-compress-convert'
  | 'image-resize'
  | 'image-to-base64'
  | 'qr-generator'
  | 'pdf-merge'
  | 'pdf-split';

interface CanvasPdfConfig {
  mode: CanvasPdfMode;
  defaultFormat?: ImageOutputMime;
  defaultQuality?: number;
  defaultQrText?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  defaultLockAspect?: boolean;
}

interface CanvasPdfEngineProps {
  tool: ToolDefinition;
}

interface LoadedImageInfo {
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  dataUrl: string;
}

interface PdfFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function CanvasPdfEngine({ tool }: CanvasPdfEngineProps) {
  const config = tool.config as unknown as CanvasPdfConfig;
  const mode = config.mode ?? 'image-compress-convert';

  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // Image state
  const [sourceImage, setSourceImage] = useState<LoadedImageInfo | null>(null);
  const [outputFormat, setOutputFormat] = useState<ImageOutputMime>(
    config.defaultFormat ?? 'image/webp'
  );
  const [quality, setQuality] = useState<number>(config.defaultQuality ?? 0.82);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const [convertedSize, setConvertedSize] = useState<number>(0);

  // Resize state
  const [targetWidth, setTargetWidth] = useState<number>(config.defaultWidth ?? 800);
  const [targetHeight, setTargetHeight] = useState<number>(config.defaultHeight ?? 600);
  const [lockAspect, setLockAspect] = useState<boolean>(config.defaultLockAspect ?? true);

  // Image-to-Base64 toggle
  const [includeDataPrefix, setIncludeDataPrefix] = useState<boolean>(true);

  // QR Code state
  const [qrText, setQrText] = useState<string>(
    config.defaultQrText ?? 'https://forgekit.dev'
  );
  const [qrSize, setQrSize] = useState<number>(320);
  const [qrDark, setQrDark] = useState<string>('#0f172a');
  const [qrLight, setQrLight] = useState<string>('#ffffff');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSvg, setQrSvg] = useState<string>('');

  // PDF state
  const [pdfItems, setPdfItems] = useState<PdfFileItem[]>([]);
  const [pdfProcessing, setPdfProcessing] = useState<boolean>(false);
  const [pdfSplitRange, setPdfSplitRange] = useState<string>('1-2');

  const [copied, setCopied] = useState<boolean>(false);

  // Reset tool-specific transient state on tool switch
  useEffect(() => {
    setSourceImage(null);
    setConvertedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setConvertedSize(0);
    setPdfItems([]);
    setOutputFormat(config.defaultFormat ?? 'image/webp');
    setQuality(config.defaultQuality ?? 0.82);
    setQrText(config.defaultQrText ?? 'https://forgekit.dev');
    setTargetWidth(config.defaultWidth ?? 800);
    setTargetHeight(config.defaultHeight ?? 600);
    setLockAspect(config.defaultLockAspect ?? true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  // Revoke object URL on unmount or update
  useEffect(() => {
    return () => {
      if (convertedUrl && convertedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(convertedUrl);
      }
    };
  }, [convertedUrl]);

  // Process Canvas image compress/convert or resize
  useEffect(() => {
    if (
      !sourceImage ||
      (mode !== 'image-compress-convert' && mode !== 'image-resize')
    ) {
      return;
    }

    let cancelled = false;

    const runCanvas = async () => {
      const img = await loadImageElement(sourceImage.dataUrl);
      const canvas = document.createElement('canvas');
      const w = mode === 'image-resize' ? Math.max(1, targetWidth) : img.naturalWidth;
      const h = mode === 'image-resize' ? Math.max(1, targetHeight) : img.naturalHeight;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (outputFormat === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);

      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) return;
          const nextUrl = URL.createObjectURL(blob);
          setConvertedUrl((prev) => {
            if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
            return nextUrl;
          });
          setConvertedSize(blob.size);
        },
        outputFormat,
        outputFormat === 'image/png' ? undefined : quality
      );
    };

    runCanvas().catch(() => {
      if (!cancelled) showToast('Unable to process image on canvas', 'info');
    });

    return () => {
      cancelled = true;
    };
  }, [sourceImage, mode, outputFormat, quality, targetWidth, targetHeight, showToast]);

  // Generate QR Code via dynamic import
  useEffect(() => {
    if (mode !== 'qr-generator') return;
    const text = qrText.trim();
    if (!text) {
      setQrDataUrl('');
      setQrSvg('');
      return;
    }

    let cancelled = false;
    (async () => {
      const QRCode = await import('qrcode');
      const opts = {
        width: qrSize,
        margin: 2,
        color: {
          dark: qrDark,
          light: qrLight
        }
      };
      const [dataUrl, svgString] = await Promise.all([
        QRCode.toDataURL(text, opts),
        QRCode.toString(text, { ...opts, type: 'svg' })
      ]);
      if (!cancelled) {
        setQrDataUrl(dataUrl);
        setQrSvg(svgString);
      }
    })().catch(() => {
      if (!cancelled) showToast('Failed to generate QR code', 'info');
    });

    return () => {
      cancelled = true;
    };
  }, [mode, qrText, qrSize, qrDark, qrLight, showToast]);

  const handleImageFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP, SVG)', 'info');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      setSourceImage({
        name: file.name,
        size: file.size,
        type: file.type,
        width: img.naturalWidth,
        height: img.naturalHeight,
        dataUrl
      });
      setTargetWidth(config.defaultWidth ?? img.naturalWidth);
      setTargetHeight(config.defaultHeight ?? img.naturalHeight);
    } catch {
      showToast('Unable to read selected image', 'info');
    }
  };

  const handlePdfFiles = async (files: FileList | File[]) => {
    const incoming = Array.from(files).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (incoming.length === 0) {
      showToast('Please select valid PDF files', 'info');
      return;
    }

    setPdfProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const loaded: PdfFileItem[] = [];
      for (const file of incoming) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        loaded.push({
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount()
        });
      }
      setPdfItems((prev) =>
        mode === 'pdf-split' ? loaded.slice(0, 1) : [...prev, ...loaded]
      );
      showToast(`Loaded ${loaded.length} PDF file(s)`, 'success');
    } catch {
      showToast('Could not parse one of the PDF files', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (mode === 'pdf-merge' || mode === 'pdf-split') {
      void handlePdfFiles(files);
    } else {
      void handleImageFiles(files);
    }
  };

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadConvertedImage = () => {
    if (!convertedUrl || !sourceImage) return;
    const baseName = sourceImage.name.replace(/\.[^.]+$/, '') || 'forgekit-image';
    const ext = getExtensionForMime(outputFormat);
    triggerDownload(convertedUrl, `${baseName}-forgekit.${ext}`);
    showToast(`Downloaded ${getLabelForMime(outputFormat)} image`, 'success');
  };

  const handleMergePdfs = async () => {
    if (pdfItems.length < 2) {
      showToast('Add at least 2 PDF files to merge', 'info');
      return;
    }
    setPdfProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const merged = await PDFDocument.create();
      for (const item of pdfItems) {
        const bytes = await item.file.arrayBuffer();
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const copiedPages = await merged.copyPages(src, src.getPageIndices());
        copiedPages.forEach((p) => merged.addPage(p));
      }
      const mergedBytes = await merged.save();
      const blob = new Blob([mergedBytes.buffer as ArrayBuffer], {
        type: 'application/pdf'
      });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, 'forgekit-merged.pdf');
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Merged PDF downloaded', 'success');
    } catch {
      showToast('Failed to merge PDFs', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleSplitPdf = async () => {
    const item = pdfItems[0];
    if (!item) return;
    const parsed = parsePageRanges(pdfSplitRange, item.pageCount);
    if (parsed.error) {
      showToast(parsed.error, 'info');
      return;
    }

    setPdfProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const srcBytes = await item.file.arrayBuffer();
      const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, parsed.pages);
      pages.forEach((p) => out.addPage(p));
      const outBytes = await out.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], {
        type: 'application/pdf'
      });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${item.name.replace(/\.pdf$/i, '')}-extract.pdf`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Extracted ${parsed.pages.length} page(s)`, 'success');
    } catch {
      showToast('Failed to split PDF', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const movePdfItem = (index: number, delta: -1 | 1) => {
    setPdfItems((prev) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const base64String = sourceImage
    ? includeDataPrefix
      ? sourceImage.dataUrl
      : sourceImage.dataUrl.split(',')[1] ?? ''
    : '';

  const copyText = async (text: string, label = 'Output') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
      showToast(`${label} copied to clipboard`, 'success');
    } catch {
      showToast('Clipboard permission denied', 'info');
    }
  };

  const savingsPct = sourceImage
    ? calculateSavingsPercent(sourceImage.size, convertedSize)
    : 0;

  return (
    <div className="space-y-5">
      <section aria-label={`${tool.name} workspace`} className="glass p-5 sm:p-7 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
            {mode === 'qr-generator' ? (
              <QrCode className="w-3.5 h-3.5 fk-icon-accent" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 fk-icon-accent" />
            )}
            <span>CANVAS &amp; PDF ENGINE · {mode.toUpperCase()}</span>
          </span>

          {(sourceImage || pdfItems.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setSourceImage(null);
                setPdfItems([]);
                setConvertedUrl(null);
                setConvertedSize(0);
              }}
              className="glass-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium fk-text-primary"
            >
              <RotateCcw className="w-3.5 h-3.5 fk-text-muted" />
              <span>Clear Files</span>
            </button>
          )}
        </div>

        {/* QR Code Generator Mode */}
        {mode === 'qr-generator' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 glass p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="fk-qr-text"
                  className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                >
                  Text, URL, or UPI Link
                </label>
                <textarea
                  id="fk-qr-text"
                  rows={4}
                  value={qrText}
                  onChange={(e) => setQrText(e.target.value)}
                  placeholder="https://example.com or any text..."
                  className="glass-input w-full p-3.5 text-sm resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="fk-qr-size"
                    className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                  >
                    Size (px)
                  </label>
                  <select
                    id="fk-qr-size"
                    value={qrSize}
                    onChange={(e) => setQrSize(Number(e.target.value))}
                    className="glass-input w-full px-3 py-2 text-sm font-medium cursor-pointer"
                  >
                    <option value={256} className="fk-select-option">
                      256 × 256
                    </option>
                    <option value={320} className="fk-select-option">
                      320 × 320
                    </option>
                    <option value={512} className="fk-select-option">
                      512 × 512
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="fk-qr-fg"
                    className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                  >
                    Foreground
                  </label>
                  <div className="glass-input px-2.5 py-1.5 flex items-center gap-2">
                    <input
                      id="fk-qr-fg"
                      type="color"
                      value={qrDark}
                      onChange={(e) => setQrDark(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                    />
                    <span className="font-mono text-xs fk-text-primary">{qrDark}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="fk-qr-bg"
                    className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                  >
                    Background
                  </label>
                  <div className="glass-input px-2.5 py-1.5 flex items-center gap-2">
                    <input
                      id="fk-qr-bg"
                      type="color"
                      value={qrLight}
                      onChange={(e) => setQrLight(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                    />
                    <span className="font-mono text-xs fk-text-primary">{qrLight}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 glass p-6 flex flex-col items-center justify-center space-y-4">
              {qrDataUrl ? (
                <>
                  <div className="glass p-3 rounded-3xl bg-white/80">
                    <img
                      src={qrDataUrl}
                      alt="Generated QR code"
                      className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerDownload(qrDataUrl, 'forgekit-qrcode.png');
                        showToast('Downloaded QR PNG', 'success');
                      }}
                      className="fk-btn-primary px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([qrSvg], { type: 'image/svg+xml' });
                        const url = URL.createObjectURL(blob);
                        triggerDownload(url, 'forgekit-qrcode.svg');
                        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                        showToast('Downloaded QR SVG', 'success');
                      }}
                      className="glass-pill px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold fk-text-primary"
                    >
                      <Download className="w-4 h-4 fk-icon-accent" />
                      <span>Download SVG</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm fk-text-muted">
                  Enter text or a URL to generate a live QR code.
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Glass Drag-and-Drop File Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload files"
              className={`glass cursor-pointer p-8 text-center border-2 border-dashed transition-all duration-300 ${
                dragging
                  ? 'fk-active-surface scale-[1.01]'
                  : 'fk-divider hover:border-[#B89B72] dark:hover:border-[#39FF14]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={
                  mode === 'pdf-merge' || mode === 'pdf-split'
                    ? 'application/pdf,.pdf'
                    : 'image/*'
                }
                multiple={mode === 'pdf-merge'}
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="glass-pill w-12 h-12 mx-auto mb-3 flex items-center justify-center fk-icon-accent">
                <FileUp className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-base fk-text-primary">
                {mode === 'pdf-merge'
                  ? 'Drop multiple PDF files here or click to add'
                  : mode === 'pdf-split'
                    ? 'Drop a PDF file here or click to upload'
                    : 'Drop an image here or click to upload'}
              </p>
              <p className="text-xs fk-text-muted mt-1">
                Processed 100% locally in your browser — files never leave your device.
              </p>
            </div>

            {/* Image Compress / Convert */}
            {mode === 'image-compress-convert' && sourceImage && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 glass p-4 sm:p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fk-img-format"
                      className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                    >
                      Output Format
                    </label>
                    <select
                      id="fk-img-format"
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value as ImageOutputMime)}
                      className="glass-input w-full px-3.5 py-2.5 text-sm font-medium cursor-pointer"
                    >
                      <option value="image/webp" className="fk-select-option">
                        WebP (Smallest size)
                      </option>
                      <option value="image/jpeg" className="fk-select-option">
                        JPEG (Universal)
                      </option>
                      <option value="image/png" className="fk-select-option">
                        PNG (Lossless)
                      </option>
                    </select>
                  </div>

                  {outputFormat !== 'image/png' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="uppercase tracking-wider fk-text-muted">
                          Quality
                        </span>
                        <span className="fk-text-primary">{Math.round(quality * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.02}
                        value={quality}
                        onChange={(e) => setQuality(Number(e.target.value))}
                        className="w-full cursor-pointer"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="glass p-3">
                      <div className="text-[11px] fk-text-muted">
                        Original
                      </div>
                      <div className="font-display font-bold text-base fk-text-primary">
                        {formatFileSize(sourceImage.size)}
                      </div>
                    </div>
                    <div className="glass p-3">
                      <div className="text-[11px] fk-text-muted">
                        Converted
                      </div>
                      <div className="font-display font-bold text-base fk-text-accent">
                        {formatFileSize(convertedSize)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="fk-badge-secondary px-3 py-1 rounded-full text-xs font-semibold">
                      {savingsPct >= 0
                        ? `${savingsPct}% smaller`
                        : `${Math.abs(savingsPct)}% larger`}
                    </span>
                    <button
                      type="button"
                      disabled={!convertedUrl}
                      onClick={handleDownloadConvertedImage}
                      className="fk-btn-primary px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download {getLabelForMime(outputFormat)}</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 glass p-4 flex flex-col items-center justify-center space-y-2">
                  <div className="text-xs font-medium fk-text-muted">
                    Preview ({sourceImage.width} × {sourceImage.height}px)
                  </div>
                  <img
                    src={convertedUrl ?? sourceImage.dataUrl}
                    alt={sourceImage.name}
                    className="max-h-80 rounded-2xl object-contain"
                  />
                </div>
              </div>
            )}

            {/* Image Resize */}
            {mode === 'image-resize' && sourceImage && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 glass p-4 sm:p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fk-resize-preset"
                      className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                    >
                      Social &amp; Standard Presets
                    </label>
                    <select
                      id="fk-resize-preset"
                      value={`${targetWidth}x${targetHeight}`}
                      onChange={(e) => {
                        const [wStr, hStr] = e.target.value.split('x');
                        const w = Number(wStr);
                        const h = Number(hStr);
                        if (w > 0 && h > 0) {
                          setLockAspect(false);
                          setTargetWidth(w);
                          setTargetHeight(h);
                        }
                      }}
                      className="glass-input w-full px-3.5 py-2 text-sm font-medium cursor-pointer"
                    >
                      <option value="" className="fk-select-option">
                        Custom Dimensions
                      </option>
                      {[
                        ['1080x1080', 'Instagram Square (1080×1080)'],
                        ['1080x1350', 'Instagram Portrait (1080×1350)'],
                        ['1080x1920', 'Instagram Story / Reels (1080×1920)'],
                        ['1280x720', 'YouTube Thumbnail / HD 720p (1280×720)'],
                        ['1584x396', 'LinkedIn Banner (1584×396)'],
                        ['1200x627', 'LinkedIn Post (1200×627)'],
                        ['1500x500', 'X / Twitter Header (1500×500)'],
                        ['1200x675', 'X / Twitter Post (1200×675)'],
                        ['820x312', 'Facebook Cover (820×312)'],
                        ['1200x630', 'Open Graph OG Image (1200×630)'],
                        ['1920x1080', 'Full HD 1080p (1920×1080)'],
                        ['3840x2160', '4K UHD (3840×2160)'],
                        ['413x531', 'Passport Photo 35×45mm (413×531)'],
                        ['1000x1000', 'Square Product (1000×1000)'],
                        ['512x512', 'PWA App Icon (512×512)'],
                        ['192x192', 'PWA App Icon (192×192)'],
                        ['64x64', 'Favicon (64×64)'],
                        ['32x32', 'Favicon (32×32)']
                      ].map(([val, label]) => (
                        <option key={val} value={val} className="fk-select-option">
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="fk-resize-w"
                        className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                      >
                        Width (px)
                      </label>
                      <input
                        id="fk-resize-w"
                        type="number"
                        min={1}
                        max={8000}
                        value={targetWidth}
                        onChange={(e) => {
                          const dims = calculateAspectDimensions(
                            sourceImage.width,
                            sourceImage.height,
                            Number(e.target.value),
                            targetHeight,
                            'width',
                            lockAspect
                          );
                          setTargetWidth(dims.width);
                          setTargetHeight(dims.height);
                        }}
                        className="glass-input w-full px-3 py-2 text-sm font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="fk-resize-h"
                        className="block text-xs font-semibold uppercase tracking-wider fk-text-muted"
                      >
                        Height (px)
                      </label>
                      <input
                        id="fk-resize-h"
                        type="number"
                        min={1}
                        max={8000}
                        value={targetHeight}
                        onChange={(e) => {
                          const dims = calculateAspectDimensions(
                            sourceImage.width,
                            sourceImage.height,
                            targetWidth,
                            Number(e.target.value),
                            'height',
                            lockAspect
                          );
                          setTargetWidth(dims.width);
                          setTargetHeight(dims.height);
                        }}
                        className="glass-input w-full px-3 py-2 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLockAspect((p) => !p)}
                    aria-pressed={lockAspect}
                    className={`glass-pill w-full py-2 inline-flex items-center justify-center gap-2 text-xs font-semibold ${
                      lockAspect ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    {lockAspect ? (
                      <Lock className="w-3.5 h-3.5 fk-icon-accent" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 fk-text-muted" />
                    )}
                    <span>Aspect Ratio Lock: {lockAspect ? 'On' : 'Off'}</span>
                  </button>

                  <select
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value as ImageOutputMime)}
                    aria-label="Output format"
                    className="glass-input w-full px-3.5 py-2 text-sm font-medium cursor-pointer"
                  >
                    <option value="image/png" className="fk-select-option">
                      PNG
                    </option>
                    <option value="image/webp" className="fk-select-option">
                      WebP
                    </option>
                    <option value="image/jpeg" className="fk-select-option">
                      JPEG
                    </option>
                  </select>

                  <button
                    type="button"
                    disabled={!convertedUrl}
                    onClick={handleDownloadConvertedImage}
                    className="fk-btn-primary w-full py-2.5 inline-flex items-center justify-center gap-2 text-xs font-semibold disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      Download ({targetWidth} × {targetHeight})
                    </span>
                  </button>
                </div>

                <div className="lg:col-span-7 glass p-4 flex flex-col items-center justify-center space-y-2">
                  <div className="text-xs font-medium fk-text-muted">
                    Original: {sourceImage.width} × {sourceImage.height}px → New: {targetWidth} ×{' '}
                    {targetHeight}px
                  </div>
                  <img
                    src={convertedUrl ?? sourceImage.dataUrl}
                    alt={sourceImage.name}
                    className="max-h-80 rounded-2xl object-contain"
                  />
                </div>
              </div>
            )}

            {/* Image to Base64 */}
            {mode === 'image-to-base64' && sourceImage && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIncludeDataPrefix((p) => !p)}
                    className={`glass-pill px-3.5 py-1.5 text-xs font-semibold ${
                      includeDataPrefix ? 'fk-active-surface' : 'fk-text-secondary'
                    }`}
                  >
                    Include Data URL Prefix: {includeDataPrefix ? 'On' : 'Off'}
                  </button>

                  <button
                    type="button"
                    onClick={() => copyText(base64String, 'Base64 string')}
                    className="fk-btn-primary px-4 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy Base64'}</span>
                  </button>
                </div>

                <textarea
                  rows={8}
                  readOnly
                  value={base64String}
                  aria-label="Encoded Base64 output"
                  className="glass-input w-full p-4 font-mono text-xs break-all resize-y"
                />
              </div>
            )}

            {/* PDF Merge & Split */}
            {(mode === 'pdf-merge' || mode === 'pdf-split') && pdfItems.length > 0 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  {pdfItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="glass px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm fk-text-primary truncate">
                          {idx + 1}. {item.name}
                        </div>
                        <div className="text-xs fk-text-muted">
                          {item.pageCount} page(s) · {formatFileSize(item.size)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {mode === 'pdf-merge' && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => movePdfItem(idx, -1)}
                              aria-label="Move PDF up"
                              className="glass-pill p-1.5 fk-text-primary disabled:opacity-40"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === pdfItems.length - 1}
                              onClick={() => movePdfItem(idx, 1)}
                              aria-label="Move PDF down"
                              className="glass-pill p-1.5 fk-text-primary disabled:opacity-40"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setPdfItems((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          aria-label="Remove PDF"
                          className="glass-pill p-1.5 text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {mode === 'pdf-merge' ? (
                  <button
                    type="button"
                    disabled={pdfProcessing || pdfItems.length < 2}
                    onClick={handleMergePdfs}
                    className="fk-btn-primary px-5 py-2.5 inline-flex items-center gap-2 text-sm font-semibold disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {pdfProcessing
                        ? 'Merging PDFs...'
                        : `Merge & Download (${pdfItems.length} files)`}
                    </span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={pdfSplitRange}
                      onChange={(e) => setPdfSplitRange(e.target.value)}
                      placeholder="e.g. 1-3, 5"
                      aria-label="Page range"
                      className="glass-input px-3.5 py-2 text-sm font-mono w-44"
                    />
                    <button
                      type="button"
                      disabled={pdfProcessing}
                      onClick={handleSplitPdf}
                      className="fk-btn-primary px-5 py-2 inline-flex items-center gap-2 text-sm font-semibold disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>{pdfProcessing ? 'Extracting...' : 'Extract Pages'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default CanvasPdfEngine;
