import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Crop,
  Download,
  FileText,
  FileUp,
  FlipHorizontal,
  FlipVertical,
  Image as ImageIcon,
  Lock,
  QrCode,
  RotateCcw,
  RotateCw,
  ScanText,
  ShieldAlert,
  Sparkles,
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
import {
  buildMultiSizeIco,
  optimizeSvgString,
  parseJpegExif,
  type ExifParseResult
} from './logic/mediaExtra';

export type CanvasPdfMode =
  | 'image-compress-convert'
  | 'image-resize'
  | 'image-to-base64'
  | 'qr-generator'
  | 'pdf-merge'
  | 'pdf-split'
  | 'image-to-pdf'
  | 'pdf-compress'
  | 'pdf-to-jpg'
  | 'pdf-page-manager'
  | 'image-crop'
  | 'image-rotate-flip'
  | 'image-ocr'
  | 'exif-viewer-stripper'
  | 'svg-optimizer'
  | 'favicon-pack';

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

  // Extra Image & PDF states
  const [multiImages, setMultiImages] = useState<LoadedImageInfo[]>([]);
  const [pdfPageSize, setPdfPageSize] = useState<'fit' | 'a4'>('a4');
  const [pdfCompressMode, setPdfCompressMode] = useState<'lossless' | 'raster'>('lossless');
  const [pdfCompressResultSize, setPdfCompressResultSize] = useState<number | null>(null);
  const [pdfRenderedPages, setPdfRenderedPages] = useState<Array<{ page: number; dataUrl: string }>>([]);
  const [pdfPageList, setPdfPageList] = useState<Array<{ origIndex: number; rotation: number; deleted: boolean }>>([]);
  const [pdfWatermark, setPdfWatermark] = useState<string>('');
  const [pdfAddPageNumbers, setPdfAddPageNumbers] = useState<boolean>(false);

  // Crop / Rotate / EXIF / OCR / SVG / Favicon states
  const [cropX, setCropX] = useState<number>(0);
  const [cropY, setCropY] = useState<number>(0);
  const [cropW, setCropW] = useState<number>(400);
  const [cropH, setCropH] = useState<number>(400);
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [ocrText, setOcrText] = useState<string>('');
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [ocrRunning, setOcrRunning] = useState<boolean>(false);
  const [exifInfo, setExifInfo] = useState<ExifParseResult | null>(null);
  const [svgInput, setSvgInput] = useState<string>(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><!-- Sample SVG -->\n  <circle cx="60" cy="60" r="48" fill="#38bdf8" />\n</svg>'
  );
  const [svgRemoveComments, setSvgRemoveComments] = useState<boolean>(true);
  const [svgRemoveMetadata, setSvgRemoveMetadata] = useState<boolean>(true);
  const [faviconIcoUrl, setFaviconIcoUrl] = useState<string | null>(null);
  const [faviconPreviews, setFaviconPreviews] = useState<Array<{ size: number; url: string }>>([]);

  const [copied, setCopied] = useState<boolean>(false);

  // Reset tool-specific transient state on tool switch
  useEffect(() => {
    setSourceImage(null);
    setMultiImages([]);
    setConvertedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setConvertedSize(0);
    setPdfItems([]);
    setPdfCompressResultSize(null);
    setPdfRenderedPages([]);
    setPdfPageList([]);
    setPdfWatermark('');
    setPdfAddPageNumbers(false);
    setRotateDeg(0);
    setFlipH(false);
    setFlipV(false);
    setOcrText('');
    setOcrProgress(0);
    setOcrRunning(false);
    setExifInfo(null);
    setFaviconIcoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFaviconPreviews([]);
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

  // Process Canvas image compress/convert, resize, crop, or rotate/flip
  useEffect(() => {
    if (
      !sourceImage ||
      (mode !== 'image-compress-convert' &&
        mode !== 'image-resize' &&
        mode !== 'image-crop' &&
        mode !== 'image-rotate-flip')
    ) {
      return;
    }

    let cancelled = false;

    const runCanvas = async () => {
      const img = await loadImageElement(sourceImage.dataUrl);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'image-crop') {
        const sx = Math.max(0, Math.min(img.naturalWidth - 1, cropX));
        const sy = Math.max(0, Math.min(img.naturalHeight - 1, cropY));
        const sw = Math.max(1, Math.min(img.naturalWidth - sx, cropW));
        const sh = Math.max(1, Math.min(img.naturalHeight - sy, cropH));
        canvas.width = sw;
        canvas.height = sh;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      } else if (mode === 'image-rotate-flip') {
        const swapDims = rotateDeg === 90 || rotateDeg === 270;
        canvas.width = swapDims ? img.naturalHeight : img.naturalWidth;
        canvas.height = swapDims ? img.naturalWidth : img.naturalHeight;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotateDeg * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      } else {
        const w = mode === 'image-resize' ? Math.max(1, targetWidth) : img.naturalWidth;
        const h = mode === 'image-resize' ? Math.max(1, targetHeight) : img.naturalHeight;
        canvas.width = w;
        canvas.height = h;
        if (outputFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
      }

      const mime =
        mode === 'image-crop' || mode === 'image-rotate-flip' ? 'image/png' : outputFormat;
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
        mime,
        mime === 'image/png' ? undefined : quality
      );
    };

    runCanvas().catch(() => {
      if (!cancelled) showToast('Unable to process image on canvas', 'info');
    });

    return () => {
      cancelled = true;
    };
  }, [
    sourceImage,
    mode,
    outputFormat,
    quality,
    targetWidth,
    targetHeight,
    cropX,
    cropY,
    cropW,
    cropH,
    rotateDeg,
    flipH,
    flipV,
    showToast
  ]);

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
    const fileArr = Array.from(files);
    if (mode === 'svg-optimizer') {
      const svgFile = fileArr[0];
      if (!svgFile) return;
      const txt = await svgFile.text();
      setSvgInput(txt);
      showToast(`Loaded ${svgFile.name}`, 'success');
      return;
    }

    if (mode === 'image-to-pdf') {
      const validImgs = fileArr.filter((f) => f.type.startsWith('image/'));
      if (validImgs.length === 0) {
        showToast('Select PNG, JPG, or WebP images', 'info');
        return;
      }
      const loaded: LoadedImageInfo[] = [];
      for (const f of validImgs) {
        const dataUrl = await readFileAsDataUrl(f);
        const img = await loadImageElement(dataUrl);
        loaded.push({
          name: f.name,
          size: f.size,
          type: f.type,
          width: img.naturalWidth,
          height: img.naturalHeight,
          dataUrl
        });
      }
      setMultiImages((prev) => [...prev, ...loaded]);
      showToast(`Added ${loaded.length} image(s)`, 'success');
      return;
    }

    const file = fileArr[0];
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP, SVG)', 'info');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      const info: LoadedImageInfo = {
        name: file.name,
        size: file.size,
        type: file.type,
        width: img.naturalWidth,
        height: img.naturalHeight,
        dataUrl
      };
      setSourceImage(info);
      setTargetWidth(config.defaultWidth ?? img.naturalWidth);
      setTargetHeight(config.defaultHeight ?? img.naturalHeight);
      setCropX(0);
      setCropY(0);
      setCropW(Math.max(50, Math.round(img.naturalWidth * 0.75)));
      setCropH(Math.max(50, Math.round(img.naturalHeight * 0.75)));

      if (mode === 'exif-viewer-stripper') {
        const buf = await file.arrayBuffer();
        setExifInfo(parseJpegExif(buf));
      }

      if (mode === 'favicon-pack') {
        const sizes = [16, 32, 48, 180];
        const frames: Array<{ size: number; pngBytes: Uint8Array }> = [];
        const previews: Array<{ size: number; url: string }> = [];
        for (const sz of sizes) {
          const c = document.createElement('canvas');
          c.width = sz;
          c.height = sz;
          const cx = c.getContext('2d');
          if (!cx) continue;
          cx.drawImage(img, 0, 0, sz, sz);
          const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
          if (!blob) continue;
          const url = URL.createObjectURL(blob);
          previews.push({ size: sz, url });
          if (sz <= 48) {
            frames.push({ size: sz, pngBytes: new Uint8Array(await blob.arrayBuffer()) });
          }
        }
        setFaviconPreviews(previews);
        if (frames.length > 0) {
          const icoBytes = buildMultiSizeIco(frames);
          const icoBlob = new Blob([icoBytes.buffer as ArrayBuffer], { type: 'image/x-icon' });
          setFaviconIcoUrl(URL.createObjectURL(icoBlob));
        }
      }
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
          id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount()
        });
      }
      const singleModes = mode === 'pdf-split' || mode === 'pdf-compress' || mode === 'pdf-to-jpg' || mode === 'pdf-page-manager';
      setPdfItems((prev) => (singleModes ? loaded.slice(0, 1) : [...prev, ...loaded]));
      if (mode === 'pdf-page-manager' && loaded[0]) {
        setPdfPageList(
          Array.from({ length: loaded[0].pageCount }, (_, i) => ({
            origIndex: i,
            rotation: 0,
            deleted: false
          }))
        );
      }
      setPdfRenderedPages([]);
      setPdfCompressResultSize(null);
      showToast(`Loaded ${loaded.length} PDF file(s)`, 'success');
    } catch {
      showToast('Could not parse one of the PDF files', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (
      mode === 'pdf-merge' ||
      mode === 'pdf-split' ||
      mode === 'pdf-compress' ||
      mode === 'pdf-to-jpg' ||
      mode === 'pdf-page-manager'
    ) {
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

  const handleImagesToPdf = async () => {
    if (multiImages.length === 0) return;
    setPdfProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      for (const item of multiImages) {
        const imgEl = await loadImageElement(item.dataUrl);
        const c = document.createElement('canvas');
        c.width = imgEl.naturalWidth;
        c.height = imgEl.naturalHeight;
        const cx = c.getContext('2d');
        if (!cx) continue;
        cx.fillStyle = '#ffffff';
        cx.fillRect(0, 0, c.width, c.height);
        cx.drawImage(imgEl, 0, 0);
        const jpgBlob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.9));
        if (!jpgBlob) continue;
        const embedded = await doc.embedJpg(await jpgBlob.arrayBuffer());
        if (pdfPageSize === 'fit') {
          const page = doc.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        } else {
          const a4W = 595.28;
          const a4H = 841.89;
          const page = doc.addPage([a4W, a4H]);
          const scale = Math.min((a4W - 40) / embedded.width, (a4H - 40) / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          page.drawImage(embedded, {
            x: (a4W - drawW) / 2,
            y: (a4H - drawH) / 2,
            width: drawW,
            height: drawH
          });
        }
      }
      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, 'forgekit-images.pdf');
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('PDF created from images', 'success');
    } catch {
      showToast('Failed to build PDF from images', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleCompressPdf = async () => {
    const item = pdfItems[0];
    if (!item) return;
    setPdfProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const srcBytes = await item.file.arrayBuffer();
      let outBytes: Uint8Array;
      if (pdfCompressMode === 'lossless') {
        const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
        outBytes = await src.save({ useObjectStreams: true });
      } else {
        const pdfjs = await import('pdfjs-dist');
        const workerUrlMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
        const loadedPdf = await pdfjs.getDocument({ data: new Uint8Array(srcBytes) }).promise;
        const outDoc = await PDFDocument.create();
        for (let p = 1; p <= loadedPdf.numPages; p += 1) {
          const page = await loadedPdf.getPage(p);
          const viewport = page.getViewport({ scale: 1.4 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const jpgBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, 'image/jpeg', quality)
          );
          if (!jpgBlob) continue;
          const embedded = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
          const pdfPage = outDoc.addPage([viewport.width, viewport.height]);
          pdfPage.drawImage(embedded, { x: 0, y: 0, width: viewport.width, height: viewport.height });
        }
        outBytes = await outDoc.save({ useObjectStreams: true });
      }
      setPdfCompressResultSize(outBytes.byteLength);
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${item.name.replace(/\.pdf$/i, '')}-compressed.pdf`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Compressed PDF downloaded', 'success');
    } catch {
      showToast('Failed to compress PDF', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleRenderPdfToImages = async () => {
    const item = pdfItems[0];
    if (!item) return;
    setPdfProcessing(true);
    try {
      const pdfjs = await import('pdfjs-dist');
      const workerUrlMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
      const bytes = new Uint8Array(await item.file.arrayBuffer());
      const doc = await pdfjs.getDocument({ data: bytes }).promise;
      const out: Array<{ page: number; dataUrl: string }> = [];
      for (let i = 1; i <= doc.numPages; i += 1) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        out.push({ page: i, dataUrl: canvas.toDataURL('image/jpeg', 0.92) });
      }
      setPdfRenderedPages(out);
      showToast(`Converted ${out.length} page(s) to JPG`, 'success');
    } catch {
      showToast('Unable to render PDF pages to images', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleApplyPdfPageManager = async () => {
    const item = pdfItems[0];
    if (!item) return;
    const active = pdfPageList.filter((p) => !p.deleted);
    if (active.length === 0) {
      showToast('Keep at least one page', 'info');
      return;
    }
    setPdfProcessing(true);
    try {
      const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
      const src = await PDFDocument.load(await item.file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const font = await out.embedFont(StandardFonts.Helvetica);
      const copied = await out.copyPages(
        src,
        active.map((p) => p.origIndex)
      );
      copied.forEach((page, i) => {
        const cfg = active[i];
        if (cfg.rotation !== 0) {
          const cur = page.getRotation().angle;
          page.setRotation(degrees((cur + cfg.rotation) % 360));
        }
        const { width, height } = page.getSize();
        if (pdfWatermark.trim()) {
          page.drawText(pdfWatermark.trim(), {
            x: width * 0.2,
            y: height * 0.5,
            size: 32,
            font,
            color: rgb(0.55, 0.55, 0.6),
            opacity: 0.35,
            rotate: degrees(35)
          });
        }
        if (pdfAddPageNumbers) {
          page.drawText(`${i + 1} / ${copied.length}`, {
            x: width / 2 - 18,
            y: 20,
            size: 10,
            font,
            color: rgb(0.35, 0.35, 0.4)
          });
        }
        out.addPage(page);
      });
      const bytes = await out.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${item.name.replace(/\.pdf$/i, '')}-managed.pdf`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Updated PDF downloaded', 'success');
    } catch {
      showToast('Failed to update PDF pages', 'info');
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleRunOcr = async () => {
    if (!sourceImage) return;
    setOcrRunning(true);
    setOcrProgress(5);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setOcrProgress(Math.round(m.progress * 100));
          }
        }
      });
      const res = await worker.recognize(sourceImage.dataUrl);
      await worker.terminate();
      setOcrText(res.data.text ?? '');
      setOcrProgress(100);
      showToast('OCR text extraction complete', 'success');
    } catch {
      showToast('OCR failed on this image', 'info');
    } finally {
      setOcrRunning(false);
    }
  };

  const handleStripExifAndDownload = async () => {
    if (!sourceImage) return;
    const img = await loadImageElement(sourceImage.dataUrl);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const baseName = sourceImage.name.replace(/\.[^.]+$/, '') || 'clean';
      triggerDownload(url, `${baseName}-no-exif.jpg`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Metadata stripped & clean image downloaded', 'success');
    }, 'image/jpeg', 0.94);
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
                  <div className="glass p-3 rounded-3xl bg-white/45 backdrop-blur-xl">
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
                  mode === 'pdf-merge' ||
                  mode === 'pdf-split' ||
                  mode === 'pdf-compress' ||
                  mode === 'pdf-to-jpg' ||
                  mode === 'pdf-page-manager'
                    ? 'application/pdf,.pdf'
                    : mode === 'svg-optimizer'
                    ? '.svg,image/svg+xml'
                    : 'image/*'
                }
                multiple={mode === 'pdf-merge' || mode === 'image-to-pdf'}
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
                  : mode === 'image-to-pdf'
                    ? 'Drop one or more images here to combine into a PDF'
                    : mode === 'pdf-split' ||
                        mode === 'pdf-compress' ||
                        mode === 'pdf-to-jpg' ||
                        mode === 'pdf-page-manager'
                      ? 'Drop a PDF file here or click to upload'
                      : mode === 'svg-optimizer'
                        ? 'Drop an .svg file here (or paste SVG code below)'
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
                    {targetWidth === 413 && targetHeight === 531 && (
                      <p className="text-[11px] font-medium fk-text-accent">
                        Verify before submitting or sharing.
                      </p>
                    )}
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

            {/* Image to PDF */}
            {mode === 'image-to-pdf' && multiImages.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="glass-pill p-1 inline-flex gap-1">
                    {([
                      { id: 'a4', label: 'A4 Page' },
                      { id: 'fit', label: 'Fit Image Size' }
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPdfPageSize(opt.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                          pdfPageSize === opt.id ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={pdfProcessing}
                    onClick={handleImagesToPdf}
                    className="fk-btn-primary px-5 py-2 inline-flex items-center gap-2 text-sm font-semibold disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {pdfProcessing ? 'Building PDF...' : `Create PDF (${multiImages.length} images)`}
                    </span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {multiImages.map((img, idx) => (
                    <div key={`${img.name}-${idx}`} className="glass p-2 space-y-1.5">
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        className="h-24 w-full object-cover rounded-xl"
                      />
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="truncate fk-text-muted">{idx + 1}. {img.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setMultiImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-500 px-1"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PDF Compress */}
            {mode === 'pdf-compress' && pdfItems[0] && (
              <div className="glass p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm fk-text-primary">{pdfItems[0].name}</div>
                    <div className="text-xs fk-text-muted">
                      Original size: {formatFileSize(pdfItems[0].size)} · {pdfItems[0].pageCount} pages
                    </div>
                  </div>
                  <div className="glass-pill p-1 inline-flex gap-1">
                    {([
                      { id: 'lossless', label: 'Lossless Stream Pack' },
                      { id: 'raster', label: 'High Compression (JPEG)' }
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPdfCompressMode(m.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          pdfCompressMode === m.id ? 'fk-active-surface' : 'border-transparent fk-text-secondary'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                {pdfCompressMode === 'raster' && (
                  <label className="block space-y-1 max-w-sm">
                    <span className="text-xs font-semibold fk-text-secondary">
                      Image Quality ({Math.round(quality * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.35}
                      max={0.95}
                      step={0.05}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={pdfProcessing}
                    onClick={handleCompressPdf}
                    className="fk-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{pdfProcessing ? 'Compressing PDF...' : 'Compress & Download PDF'}</span>
                  </button>
                  {pdfCompressResultSize !== null && (
                    <span className="glass fk-active-surface px-4 py-2 text-xs font-semibold">
                      New size: {formatFileSize(pdfCompressResultSize)} (
                      {calculateSavingsPercent(pdfItems[0].size, pdfCompressResultSize)}% smaller)
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* PDF to JPG */}
            {mode === 'pdf-to-jpg' && pdfItems[0] && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 glass p-4">
                  <div>
                    <div className="font-semibold text-sm fk-text-primary">{pdfItems[0].name}</div>
                    <div className="text-xs fk-text-muted">{pdfItems[0].pageCount} pages</div>
                  </div>
                  <button
                    type="button"
                    disabled={pdfProcessing}
                    onClick={handleRenderPdfToImages}
                    className="fk-btn-primary px-5 py-2 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>{pdfProcessing ? 'Rendering Pages...' : 'Convert All Pages to JPG'}</span>
                  </button>
                </div>
                {pdfRenderedPages.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pdfRenderedPages.map((pg) => (
                      <div key={pg.page} className="glass p-3 space-y-2">
                        <img
                          src={pg.dataUrl}
                          alt={`Page ${pg.page}`}
                          className="w-full rounded-xl border fk-divider"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold fk-text-secondary">
                            Page {pg.page}
                          </span>
                          <button
                            type="button"
                            onClick={() => triggerDownload(pg.dataUrl, `page-${pg.page}.jpg`)}
                            className="fk-btn-primary px-3 py-1 text-xs inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save JPG</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PDF Page Manager (Rotate, Reorder, Delete, Watermark, Page Numbers) */}
            {mode === 'pdf-page-manager' && pdfItems[0] && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 glass p-4">
                  <input
                    type="text"
                    value={pdfWatermark}
                    onChange={(e) => setPdfWatermark(e.target.value)}
                    placeholder="Optional watermark text (e.g. CONFIDENTIAL)"
                    className="glass-input px-3.5 py-2 text-xs sm:text-sm"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setPdfAddPageNumbers((p) => !p)}
                      className={`glass-pill px-3.5 py-2 text-xs font-semibold ${
                        pdfAddPageNumbers ? 'fk-active-surface' : 'fk-text-secondary'
                      }`}
                    >
                      Page Numbers: {pdfAddPageNumbers ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      disabled={pdfProcessing}
                      onClick={handleApplyPdfPageManager}
                      className="fk-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-4 h-4" />
                      <span>{pdfProcessing ? 'Saving PDF...' : 'Export Managed PDF'}</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {pdfPageList.map((pg, idx) => (
                    <div
                      key={`${pg.origIndex}-${idx}`}
                      className={`glass px-3.5 py-3 flex items-center justify-between gap-2 ${
                        pg.deleted ? 'opacity-45' : ''
                      }`}
                    >
                      <div className="text-xs font-semibold fk-text-primary">
                        Page {pg.origIndex + 1}{' '}
                        {pg.rotation !== 0 && (
                          <span className="fk-text-accent">({pg.rotation}°)</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setPdfPageList((prev) => {
                              const next = [...prev];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              return next;
                            })
                          }
                          aria-label="Move page left"
                          className="glass-pill p-1.5 disabled:opacity-40"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pdfPageList.length - 1}
                          onClick={() =>
                            setPdfPageList((prev) => {
                              const next = [...prev];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              return next;
                            })
                          }
                          aria-label="Move page right"
                          className="glass-pill p-1.5 disabled:opacity-40"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPdfPageList((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, rotation: (item.rotation + 90) % 360 } : item
                              )
                            )
                          }
                          aria-label="Rotate page 90 degrees"
                          className="glass-pill p-1.5 fk-icon-accent"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPdfPageList((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, deleted: !item.deleted } : item
                              )
                            )
                          }
                          aria-label="Toggle delete page"
                          className="glass-pill p-1.5 text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Image Cropper */}
            {mode === 'image-crop' && sourceImage && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 glass p-5 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold fk-text-muted">
                    <Crop className="w-4 h-4 fk-icon-accent" />
                    <span>
                      Source: {sourceImage.width} × {sourceImage.height}px
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'X Offset', val: cropX, set: setCropX },
                      { label: 'Y Offset', val: cropY, set: setCropY },
                      { label: 'Crop Width', val: cropW, set: setCropW },
                      { label: 'Crop Height', val: cropH, set: setCropH }
                    ].map((field) => (
                      <label key={field.label} className="space-y-1">
                        <span className="text-xs font-semibold fk-text-muted">{field.label}</span>
                        <input
                          type="number"
                          min={0}
                          value={field.val}
                          onChange={(e) => field.set(Math.max(0, Number(e.target.value) || 0))}
                          className="glass-input w-full px-3 py-2 text-sm font-bold"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: '1:1 Square', ratio: 1 },
                      { label: '16:9 Wide', ratio: 16 / 9 },
                      { label: '4:3 Classic', ratio: 4 / 3 }
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          const w = Math.min(sourceImage.width, cropW || sourceImage.width);
                          setCropW(w);
                          setCropH(Math.max(1, Math.round(w / p.ratio)));
                        }}
                        className="glass-pill px-3 py-1 text-xs font-semibold fk-text-secondary"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  {convertedUrl && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(convertedUrl, 'forgekit-cropped.png')}
                      className="fk-btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Cropped PNG</span>
                    </button>
                  )}
                </div>
                <div className="lg:col-span-7 glass p-5 flex items-center justify-center min-h-[240px]">
                  {convertedUrl && (
                    <img
                      src={convertedUrl}
                      alt="Cropped preview"
                      className="max-h-80 rounded-2xl object-contain"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Image Rotate & Flip */}
            {mode === 'image-rotate-flip' && sourceImage && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 glass p-5 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRotateDeg((d) => (d + 270) % 360)}
                      className="glass-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Rotate -90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                      className="glass-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Rotate +90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipH((f) => !f)}
                      className={`glass-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${
                        flipH ? 'fk-active-surface' : ''
                      }`}
                    >
                      <FlipHorizontal className="w-3.5 h-3.5" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipV((f) => !f)}
                      className={`glass-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${
                        flipV ? 'fk-active-surface' : ''
                      }`}
                    >
                      <FlipVertical className="w-3.5 h-3.5" />
                      <span>Flip V</span>
                    </button>
                  </div>
                  <div className="text-xs fk-text-muted">
                    Rotation: {rotateDeg}° · Flip H: {flipH ? 'Yes' : 'No'} · Flip V:{' '}
                    {flipV ? 'Yes' : 'No'}
                  </div>
                  {convertedUrl && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(convertedUrl, 'forgekit-rotated.png')}
                      className="fk-btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Transformed PNG</span>
                    </button>
                  )}
                </div>
                <div className="lg:col-span-7 glass p-5 flex items-center justify-center min-h-[240px]">
                  {convertedUrl && (
                    <img
                      src={convertedUrl}
                      alt="Rotated preview"
                      className="max-h-80 rounded-2xl object-contain"
                    />
                  )}
                </div>
              </div>
            )}

            {/* OCR — Image to Text */}
            {mode === 'image-ocr' && sourceImage && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <div className="glass p-4 space-y-3">
                  <img
                    src={sourceImage.dataUrl}
                    alt={sourceImage.name}
                    className="max-h-72 mx-auto rounded-2xl object-contain"
                  />
                  <button
                    type="button"
                    disabled={ocrRunning}
                    onClick={handleRunOcr}
                    className="fk-btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <ScanText className="w-4 h-4" />
                    <span>
                      {ocrRunning ? `Extracting Text (${ocrProgress}%)...` : 'Run Offline OCR'}
                    </span>
                  </button>
                </div>
                <div className="glass p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider fk-text-muted">
                      Recognized Text
                    </span>
                    <button
                      type="button"
                      disabled={!ocrText}
                      onClick={() => copyText(ocrText, 'OCR Text')}
                      className="glass-pill px-3 py-1 text-xs font-semibold fk-text-primary inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <textarea
                    rows={10}
                    value={ocrText}
                    onChange={(e) => setOcrText(e.target.value)}
                    placeholder="Click 'Run Offline OCR' to extract text..."
                    className="glass-input w-full p-3.5 text-sm leading-relaxed resize-y"
                  />
                </div>
              </div>
            )}

            {/* EXIF Viewer & Stripper */}
            {mode === 'exif-viewer-stripper' && sourceImage && (
              <div className="space-y-4">
                <div className="glass p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold">
                    <ShieldAlert className="w-4 h-4 fk-icon-accent" />
                    <span>
                      {exifInfo
                        ? `${exifInfo.format} · ${
                            exifInfo.hasExif
                              ? `Found ${exifInfo.tags.length} EXIF tag(s)`
                              : 'No JPEG EXIF metadata found'
                          }`
                        : 'Image metadata inspected locally'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleStripExifAndDownload}
                    className="fk-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Strip All EXIF &amp; Download Clean JPG</span>
                  </button>
                </div>
                {exifInfo && exifInfo.tags.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {exifInfo.tags.map((t) => (
                      <div key={t.tag} className="glass p-3.5 space-y-0.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                          {t.tag}
                        </div>
                        <div className="font-mono text-xs font-bold fk-text-primary break-words">
                          {t.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SVG Optimizer */}
            {mode === 'svg-optimizer' && (() => {
              const svgOpt = optimizeSvgString(svgInput, {
                removeComments: svgRemoveComments,
                removeMetadata: svgRemoveMetadata
              });
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSvgRemoveComments((p) => !p)}
                        className={`glass-pill px-3 py-1.5 text-xs font-semibold ${
                          svgRemoveComments ? 'fk-active-surface' : 'fk-text-secondary'
                        }`}
                      >
                        Strip Comments: {svgRemoveComments ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSvgRemoveMetadata((p) => !p)}
                        className={`glass-pill px-3 py-1.5 text-xs font-semibold ${
                          svgRemoveMetadata ? 'fk-active-surface' : 'fk-text-secondary'
                        }`}
                      >
                        Strip Metadata: {svgRemoveMetadata ? 'On' : 'Off'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="fk-badge-secondary px-3 py-1 text-xs font-semibold">
                        {svgOpt.originalBytes} B → {svgOpt.optimizedBytes} B ({svgOpt.savingsPct}% saved)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(svgOpt.optimized, 'Optimized SVG')}
                        className="fk-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy SVG</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <textarea
                      rows={9}
                      value={svgInput}
                      onChange={(e) => setSvgInput(e.target.value)}
                      aria-label="Input SVG markup"
                      className="glass-input w-full p-4 font-mono text-xs resize-y"
                    />
                    <textarea
                      rows={9}
                      readOnly
                      value={svgOpt.optimized}
                      aria-label="Optimized SVG output"
                      className="glass-input w-full p-4 font-mono text-xs resize-y"
                    />
                  </div>
                </div>
              );
            })()}

            {/* Favicon / ICO Pack Generator */}
            {mode === 'favicon-pack' && sourceImage && faviconPreviews.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 glass p-4">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold fk-text-primary">
                    <Sparkles className="w-4 h-4 fk-icon-accent" />
                    <span>Generated 16px, 32px, 48px ICO + 180px Apple Touch Icon</span>
                  </div>
                  {faviconIcoUrl && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(faviconIcoUrl, 'favicon.ico')}
                      className="fk-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download favicon.ico</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {faviconPreviews.map((pv) => (
                    <div key={pv.size} className="glass p-4 flex flex-col items-center gap-2">
                      <img src={pv.url} alt={`${pv.size}x${pv.size}`} className="w-12 h-12 object-contain" />
                      <div className="text-xs font-bold fk-text-primary">
                        {pv.size} × {pv.size}
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerDownload(pv.url, `icon-${pv.size}.png`)}
                        className="glass-pill px-3 py-1 text-[11px] font-semibold"
                      >
                        Save PNG
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default CanvasPdfEngine;
