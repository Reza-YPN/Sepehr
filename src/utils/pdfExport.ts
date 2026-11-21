import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

const imageDataUrlCache = new Map<string, string>();

/**
 * Loads an image URL (e.g. /assets/aistudio/image_7c50f73a.png) and returns an inline base64 data URL.
 * Guarantees the Faraja logo and all local images always render inside exported PDFs and print sheets.
 */
export async function loadImageAsDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  const cached = imageDataUrlCache.get(url);
  if (cached) return cached;

  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return url;
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || url));
      reader.onerror = () => reject(new Error('Failed to read image blob'));
      reader.readAsDataURL(blob);
    });
    imageDataUrlCache.set(url, dataUrl);
    return dataUrl;
  } catch {
    return url;
  }
}

async function ensureImagesReady(container: HTMLElement): Promise<() => void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  const restores: Array<() => void> = [];

  await Promise.all(
    imgs.map(async (img) => {
      const originalSrc = img.getAttribute('src') || '';
      if (originalSrc && !originalSrc.startsWith('data:')) {
        const absoluteUrl = originalSrc.startsWith('http')
          ? originalSrc
          : `${window.location.origin}${originalSrc.startsWith('/') ? '' : '/'}${originalSrc}`;
        const inlined = await loadImageAsDataUrl(absoluteUrl);
        if (inlined.startsWith('data:')) {
          img.setAttribute('src', inlined);
          restores.push(() => img.setAttribute('src', originalSrc));
        }
      }

      if (!img.complete) {
        await new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
          setTimeout(resolve, 2500);
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }
    })
  );

  return () => {
    restores.forEach((fn) => fn());
  };
}

/**
 * Triggers browser print while ensuring the A4 sheet scales smoothly to fit strictly on a single A4 page.
 */
export function printSinglePageA4(element: HTMLElement | null): void {
  if (!element) {
    window.print();
    return;
  }

  // Standard printable A4 inner height at 96dpi with 6mm margins (~1074px)
  const targetMaxHeightPx = 1055;
  const naturalHeight = element.scrollHeight;
  const scale = naturalHeight > targetMaxHeightPx ? Math.max(0.68, targetMaxHeightPx / naturalHeight) : 1;

  document.documentElement.style.setProperty('--sepehr-print-scale', scale.toFixed(4));

  const cleanup = () => {
    document.documentElement.style.removeProperty('--sepehr-print-scale');
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);
  setTimeout(() => {
    window.print();
    // Safety cleanup for browsers where afterprint doesn't fire reliably
    setTimeout(cleanup, 4000);
  }, 50);
}

/**
 * Captures an official Persian RTL A4 administrative sheet (including Faraja logo,
 * 1D case barcode, QR verification code, and digital/handwritten signatures) at high resolution
 * and guarantees the entire form fits crisply onto a SINGLE A4 portrait PDF page.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const restoreImages = await ensureImagesReady(element);
  element.setAttribute('data-exporting-pdf', 'true');

  // Allow browser layout to settle with A4 capture dimensions
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  try {
    const baseOptions = {
      pixelRatio: 2.5,
      backgroundColor: '#ffffff',
      cacheBust: false,
      preferredFontFormat: 'woff2' as const,
      filter: (node: HTMLElement) => {
        if (node instanceof HTMLElement && node.classList.contains('no-print')) {
          return false;
        }
        return true;
      },
    };

    let canvas: HTMLCanvasElement;
    try {
      canvas = await toCanvas(element, baseOptions);
    } catch {
      canvas = await toCanvas(element, { ...baseOptions, skipFonts: true });
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const marginX = 6;
    const marginY = 6;
    const usableWidth = pageWidth - marginX * 2; // 198mm
    const usableHeight = pageHeight - marginY * 2; // 285mm

    // Strictly fit the entire document onto ONE single A4 page without distortion
    const widthRatio = usableWidth / canvas.width;
    const heightRatio = usableHeight / canvas.height;
    const fitScale = Math.min(widthRatio, heightRatio);

    const renderWidth = canvas.width * fitScale;
    const renderHeight = canvas.height * fitScale;
    const offsetX = marginX + (usableWidth - renderWidth) / 2;
    const offsetY = marginY + Math.max(0, (usableHeight - renderHeight) / 2);

    const imgData = canvas.toDataURL('image/png', 1.0);
    pdf.addImage(
      imgData,
      'PNG',
      offsetX,
      offsetY,
      renderWidth,
      renderHeight,
      undefined,
      'FAST'
    );

    const safeName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    pdf.save(safeName);
  } finally {
    element.removeAttribute('data-exporting-pdf');
    restoreImages();
  }
}
