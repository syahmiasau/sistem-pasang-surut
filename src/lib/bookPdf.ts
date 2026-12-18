import { jsPDF } from 'jspdf';
// Calibri (Carlito, metrik sama dengan Calibri) untuk tajuk & nombor halaman PDF buku
import calibriRegularUrl from '../assets/fonts/Carlito-Regular.ttf?url';
import calibriBoldUrl from '../assets/fonts/Carlito-Bold.ttf?url';

export const BOOK_FONT = 'BookCalibri';

/** Kedudukan nombor halaman (A4 mm): tengah ruang teks (30–198 mm), garis dasar 289 mm. */
export const PAGE_NUMBER_X = (30 + 198) / 2;
export const PAGE_NUMBER_Y = 289;
/** Kandungan halaman perlu berakhir sebelum paras ini supaya ada ruang untuk nombor halaman. */
export const CONTENT_BOTTOM_MM = 279;

const cache: Record<string, string> = {};
async function loadB64(url: string): Promise<string> {
  if (cache[url]) return cache[url];
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  cache[url] = btoa(bin);
  return cache[url];
}

const ready = new WeakSet<jsPDF>();

/** Benamkan Calibri (biasa & tebal) ke dalam dokumen. Pulangkan false jika gagal (guna Helvetica). */
export async function embedBookFonts(doc: jsPDF): Promise<boolean> {
  try {
    doc.addFileToVFS('BookCalibri-Regular.ttf', await loadB64(calibriRegularUrl));
    doc.addFont('BookCalibri-Regular.ttf', BOOK_FONT, 'normal');
    doc.addFileToVFS('BookCalibri-Bold.ttf', await loadB64(calibriBoldUrl));
    doc.addFont('BookCalibri-Bold.ttf', BOOK_FONT, 'bold');
    ready.add(doc);
    return true;
  } catch {
    return false;
  }
}

/** Fon untuk semua teks PDF: Calibri (Carlito) jika berjaya dibenamkan, jika tidak Helvetica. */
export const fontFor = (doc: jsPDF) => (ready.has(doc) ? BOOK_FONT : 'helvetica');

/**
 * Tajuk halaman seragam (gaya "HARMONIC ANALYSIS"): tajuk tebal di tengah pada garis dasar
 * 21 mm (di tengah), garis tebal 0.8 mm pada 27 mm dan garis nipis 0.2 mm pada 28.2 mm.
 */
/** Tajuk halaman buku. `yOffset` (mm) mengalihkan tajuk & garisan ke bawah (lalai 0 = kedudukan standard). */
export function drawBookPageTitle(doc: jsPDF, title: string, x0 = 30, x1 = 198, yOffset = 0) {
  doc.setFont(fontFor(doc), 'bold');
  doc.setFontSize(20.16);
  doc.setTextColor(0, 0, 0);
  doc.text(title, (x0 + x1) / 2, 21 + yOffset, { align: 'center' });
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.8);
  doc.line(x0, 27 + yOffset, x1, 27 + yOffset);
  doc.setLineWidth(0.2);
  doc.line(x0, 28.2 + yOffset, x1, 28.2 + yOffset);
}

/** Nombor halaman di bawah tengah ruang teks. */
export function drawPageNumber(doc: jsPDF, n: number) {
  doc.setFont(fontFor(doc), 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(String(n), PAGE_NUMBER_X, PAGE_NUMBER_Y, { align: 'center' });
}
