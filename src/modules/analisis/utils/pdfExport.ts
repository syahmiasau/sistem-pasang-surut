import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { YearDataset } from '../types/tide';
import { embedBookFonts, drawPageNumber } from '../../../lib/bookPdf';

/**
 * Converts oklch(...) color string to standard rgb(...) or rgba(...)
 * for compatibility with html2canvas and other canvas parsers.
 */
function oklchToRgb(str: string): string {
  if (!str || typeof str !== 'string' || !str.includes('oklch')) return str;

  return str.replace(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)/g, (_, lStr, cStr, hStr, aStr) => {
    const L = parseFloat(lStr);
    const C = parseFloat(cStr);
    const H = parseFloat(hStr) * (Math.PI / 180);
    const a = C * Math.cos(H);
    const b = C * Math.sin(H);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m1 = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    let r = +4.0767416621 * l - 3.3077115913 * m1 + 0.2309699292 * s;
    let g = -1.2684380046 * l + 2.6097574011 * m1 - 0.3413193965 * s;
    let bl = -0.0041960863 * l - 0.7034186147 * m1 + 1.7076147010 * s;

    const toSrgb = (c: number) => {
      c = Math.max(0, Math.min(1, c));
      return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    };

    const R = Math.round(toSrgb(r) * 255);
    const G = Math.round(toSrgb(g) * 255);
    const B = Math.round(toSrgb(bl) * 255);
    const alpha = aStr ? parseFloat(aStr) : 1;

    return alpha < 1 ? `rgba(${R}, ${G}, ${B}, ${alpha})` : `rgb(${R}, ${G}, ${B})`;
  });
}

export async function exportDocumentToPdf(
  elementId: string,
  filename: string = 'Pembukuan_Tides_Level.pdf',
  pageNumber: number | null = null
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with id ${elementId} not found.`);
  }

  // Sentiasa tangkap pada lebar reka bentuk 900 px (= 210 mm) supaya margin jilidan
  // dan nisbah A4 tepat walaupun tetingkap pelayar sempit.
  const prevWidth = element.style.width;
  const prevMaxWidth = element.style.maxWidth;
  element.style.width = '900px';
  element.style.maxWidth = 'none';

  let canvas: HTMLCanvasElement;
  try {
  // Capture with onclone to sanitize any CSS color functions
  canvas = await html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: Math.max(window.innerWidth, 1280),
    onclone: (clonedDoc) => {
      clonedDoc.documentElement.style.backgroundColor = '#ffffff';
      clonedDoc.documentElement.style.color = '#000000';
      clonedDoc.body.style.backgroundColor = '#ffffff';
      clonedDoc.body.style.color = '#000000';

      // 1. Sanitize style tags
      const styleTags = clonedDoc.querySelectorAll('style');
      styleTags.forEach((style) => {
        if (style.innerHTML && style.innerHTML.includes('oklch')) {
          style.innerHTML = oklchToRgb(style.innerHTML);
        }
      });

      // 2. Sanitize all elements in the cloned document
      const allElements = clonedDoc.querySelectorAll('*');
      const colorProps = [
        'color',
        'backgroundColor',
        'borderColor',
        'borderTopColor',
        'borderBottomColor',
        'borderLeftColor',
        'borderRightColor',
        'outlineColor',
        'fill',
        'stroke'
      ] as const;

      allElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        try {
          const computed = window.getComputedStyle(htmlEl);
          for (const prop of colorProps) {
            const val = (computed as any)[prop];
            if (val && typeof val === 'string' && val.includes('oklch')) {
              (htmlEl.style as any)[prop] = oklchToRgb(val);
            }
          }
        } catch {
          // ignore any unstyled nodes
        }
      });
    }
  });

  } finally {
    element.style.width = prevWidth;
    element.style.maxWidth = prevMaxWidth;
  }

  const imgData = canvas.toDataURL('image/png');

  // Standard A4 dimensions in mm: 210 x 297
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pdfWidth = pdf.internal.pageSize.getWidth(); // 210 mm

  const imgWidth = canvas.width;
  const imgHeight = canvas.height;
  const ratio = imgHeight / imgWidth;

  const pdfHeight = pdf.internal.pageSize.getHeight(); // 297 mm
  let renderWidth = pdfWidth;
  let renderHeight = renderWidth * ratio;
  if (renderHeight > pdfHeight) {
    // Jaga-jaga: kecilkan supaya muat satu halaman, kekal rapat ke kanan
    // supaya ruang jilidan kiri tidak berkurang.
    renderHeight = pdfHeight;
    renderWidth = renderHeight / ratio;
  }

  // Align top (document already has official A4 top/side margins)
  pdf.addImage(imgData, 'PNG', pdfWidth - renderWidth, 0, renderWidth, renderHeight, undefined, 'FAST');
  if (pageNumber !== null) {
    await embedBookFonts(pdf);
    drawPageNumber(pdf, pageNumber);
  }
  pdf.save(filename);
}

export function exportSummaryToCsv(yearData: YearDataset, stationName: string): void {
  const months = yearData.monthlySummaries;
  const headers = ['BULAN', 'TERTINGGI (m)', 'TERENDAH (m)', 'MIN BULANAN (m)', 'BIL HARI SAH', 'STATUS'];

  const rows = months.map(m => [
    m.monthNameMs,
    m.highestM !== null ? m.highestM.toFixed(2) : '-',
    m.lowestM !== null ? m.lowestM.toFixed(2) : '-',
    m.meanM !== null ? m.meanM.toFixed(3) : '-',
    m.validDays.toString(),
    m.isIncomplete ? 'Data Tidak Lengkap' : 'Lengkap'
  ]);

  rows.push([
    'PURATA TAHUNAN (MIN)',
    yearData.annualHighestM !== null ? yearData.annualHighestM.toFixed(2) : '-',
    yearData.annualLowestM !== null ? yearData.annualLowestM.toFixed(2) : '-',
    yearData.annualMeanM !== null ? yearData.annualMeanM.toFixed(3) : '-',
    yearData.totalValidDays.toString(),
    '-'
  ]);

  const csvContent = [
    `STESEN: ${stationName.toUpperCase()}`,
    `TAHUN: ${yearData.year}`,
    '',
    headers.join(','),
    ...rows.map(r => r.map(c => `"${c}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Ringkasan_Tides_${stationName.replace(/\s+/g, '_')}_${yearData.year}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
