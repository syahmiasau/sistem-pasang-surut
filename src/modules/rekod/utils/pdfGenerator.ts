import { jsPDF } from 'jspdf';
import { StationYearData, BookSettings, PdfExportMode } from '../types/tide.ts';
import { MONTH_ABBR_PDF, MONTH_NAMES_ENGLISH } from './shdParser.ts';
// Calibri (Carlito, metrik sama) untuk tajuk halaman gaya "HARMONIC ANALYSIS"
import calibriBoldUrl from '../../../assets/fonts/Carlito-Bold.ttf?url';

const TITLE_FONT = 'BookCalibri';

async function embedTitleFont(doc: jsPDF): Promise<boolean> {
  try {
    const buf = await (await fetch(calibriBoldUrl)).arrayBuffer();
    let bin = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    doc.addFileToVFS('BookCalibri-Bold.ttf', btoa(bin));
    doc.addFont('BookCalibri-Bold.ttf', TITLE_FONT, 'bold');
    return true;
  } catch {
    return false;
  }
}

let titleFontReady = false;

/**
 * Tajuk halaman seragam (gaya "HARMONIC ANALYSIS"): tajuk tebal di kiri pada garis dasar
 * 21 mm, garis tebal 0.8 mm pada 27 mm dan garis nipis 0.2 mm pada 28.2 mm,
 * merentasi lebar kandungan (kiri 30 mm hingga kanan 198 mm).
 */
export function drawBookPageTitle(doc: jsPDF, title: string, x0 = 30, x1 = 198) {
  doc.setFont(titleFontReady ? TITLE_FONT : 'helvetica', 'bold');
  doc.setFontSize(20.16);
  doc.setTextColor(0, 0, 0);
  doc.text(title, x0, 21);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.8);
  doc.line(x0, 27, x1, 27);
  doc.setLineWidth(0.2);
  doc.line(x0, 28.2, x1, 28.2);
}

export interface PdfExportProgress {
  currentPage: number;
  totalPages: number;
  status: string;
}

/**
 * Generates Portrait A4 PDF strictly containing the official boxed tables:
 * - mode 'tables-only' (default): 13 pages per station (12x Table of Hourly Heights + 1x Daily & Monthly Mean Sea Levels)
 * - mode 'all-stations-tables': 13 table pages for every loaded station
 */
export async function generateBookPdf(
  stationOrStations: StationYearData | StationYearData[],
  settings: BookSettings,
  onProgress?: (progress: PdfExportProgress) => void,
  mode: PdfExportMode = 'tables-only'
): Promise<Blob> {
  const stationsList = Array.isArray(stationOrStations)
    ? stationOrStations
    : [stationOrStations];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  titleFontReady = await embedTitleFont(doc);

  const targetStations = mode === 'all-stations-tables' ? stationsList : [stationsList[0]];
  const pagesPerStation = 13;
  const totalPages = targetStations.length * pagesPerStation;
  let currentPage = 0;

  for (let sIdx = 0; sIdx < targetStations.length; sIdx++) {
    const stn = targetStations[sIdx];
    const stnSettings: BookSettings = {
      ...settings,
      stationId: stn.stationId,
      stationName: stn.stationName,
      year: stn.year,
    };

    for (let m = 1; m <= 12; m++) {
      currentPage++;
      if (currentPage > 1) doc.addPage('a4', 'portrait');
      onProgress?.({
        currentPage,
        totalPages,
        status:
          targetStations.length > 1
            ? `[${sIdx + 1}/${targetStations.length}] ${stn.stationName} — ${MONTH_NAMES_ENGLISH[m - 1]}`
            : `Menjana Jadual Ketinggian Setiap Jam (${MONTH_NAMES_ENGLISH[m - 1]})...`,
      });
      renderMonthlyHourlyPdfPage(doc, stn, m, stnSettings);
    }

    currentPage++;
    doc.addPage('a4', 'portrait');
    onProgress?.({
      currentPage,
      totalPages,
      status:
        targetStations.length > 1
          ? `[${sIdx + 1}/${targetStations.length}] ${stn.stationName} — Aras Laut Min`
          : 'Menjana Jadual Aras Laut Min Harian & Bulanan...',
    });
    renderDailyMonthlyMeanPdfPage(doc, stn, stnSettings);
  }

  return doc.output('blob');
}

function renderMonthlyHourlyPdfPage(
  doc: jsPDF,
  station: StationYearData,
  month: number,
  settings: BookSettings
) {
  const monthEng = MONTH_NAMES_ENGLISH[month - 1];
  const monthRec = station.months[month];

  doc.setLineCap('square');
  doc.setLineJoin('miter');

  // Asymmetric book-binding margins: 26mm left gutter, 12mm right margin
  // Margin jilidan buku: kiri 30 mm, kanan 12 mm (lebar 168 mm)
  const colX0 = 30;
  const dayColW = 8.6;
  const hourColW = 6.15; // 24 * 6.15 = 147.6mm
  const meanColW = 11.8;
  const totalW = dayColW + 24 * hourColW + meanColW; // 168.0mm
  const centerX = colX0 + totalW / 2; // 114.0mm

  // Tajuk halaman gaya "HARMONIC ANALYSIS" (kedudukan sama pada setiap halaman)
  drawBookPageTitle(doc, 'TABLE OF HOURLY HEIGHTS', colX0, colX0 + totalW);

  // Sub-header row: Left station name, Right month & year (Monospace bold)
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(settings.stationName.toUpperCase(), colX0, 34.5);
  doc.text(`${monthEng} ${settings.year}`, colX0 + totalW, 34.5, { align: 'right' });

  const startY = 38.0;
  const headerH = 6.5;
  const daysInMonth = new Date(settings.year, month, 0).getDate();
  // Isi halaman A4: nota terakhir berakhir ~285 mm (margin bawah 12 mm), tiada ruang kosong
  const footerExtent = 3.5 + 11.5 + 11.5;
  const rowH = (285 - footerExtent - startY - headerH) / daysInMonth;
  const totalTableH = headerH + daysInMonth * rowH;

  // Pure white table background
  doc.setFillColor(255, 255, 255);
  doc.rect(colX0, startY, totalW, totalTableH, 'F');

  // Header texts
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text('DAY', colX0 + dayColW / 2, startY + 4.45, { align: 'center' });

  for (let h = 0; h < 24; h++) {
    const x = colX0 + dayColW + h * hourColW + hourColW / 2;
    doc.text(String(h), x, startY + 4.45, { align: 'center' });
  }
  doc.text('MEAN', colX0 + dayColW + 24 * hourColW + meanColW / 2, startY + 4.45, {
    align: 'center',
  });

  // Rows 1..daysInMonth
  for (let d = 1; d <= daysInMonth; d++) {
    const rowTopY = startY + headerH + (d - 1) * rowH;
    const textY = rowTopY + rowH / 2 + 1.2; // tengah baris
    const dRec = monthRec?.days.find((rec) => rec.day === d);

    // DAY column (bold)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0, 0, 0);
    doc.text(String(d), colX0 + dayColW / 2, textY, { align: 'center' });

    if (dRec) {
      for (let h = 0; h < 24; h++) {
        const val = dRec.hours[h];
        const isExtrema = dRec.isHW[h] || dRec.isLW[h];
        const cellCenterX = colX0 + dayColW + h * hourColW + hourColW / 2;

        if (val === 0) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.6);
          doc.setTextColor(180, 188, 198);
          doc.text('0', cellCenterX, textY, { align: 'center' });
        } else {
          doc.setFont('helvetica', isExtrema ? 'bold' : 'normal');
          doc.setFontSize(7.0);
          doc.setTextColor(0, 0, 0);
          doc.text(String(val), cellCenterX, textY, { align: 'center' });

          if (isExtrema) {
            const tw = doc.getTextWidth(String(val));
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.22);
            doc.line(cellCenterX - tw / 2, textY + 0.78, cellCenterX + tw / 2, textY + 0.78);
          }
        }
      }

      // MEAN column (bold)
      if (dRec.mean !== null) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(0, 0, 0);
        const meanX = colX0 + dayColW + 24 * hourColW + meanColW / 2;
        doc.text(dRec.mean.toFixed(1), meanX, textY, { align: 'center' });
      }
    }

    // Horizontal inner grid line
    if (d < daysInMonth) {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.22);
      doc.line(colX0, rowTopY + rowH, colX0 + totalW, rowTopY + rowH);
    }
  }

  // Header bottom line (thicker black)
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(colX0, startY + headerH, colX0 + totalW, startY + headerH);

  // Vertical inner grid lines
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.22);
  doc.line(colX0 + dayColW, startY, colX0 + dayColW, startY + totalTableH);
  for (let h = 1; h < 24; h++) {
    const vx = colX0 + dayColW + h * hourColW;
    doc.line(vx, startY, vx, startY + totalTableH);
  }
  doc.line(
    colX0 + dayColW + 24 * hourColW,
    startY,
    colX0 + dayColW + 24 * hourColW,
    startY + totalTableH
  );

  // Outer strong black table border
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.55);
  doc.rect(colX0, startY, totalW, totalTableH);

  // Centered MMSL light-gray box
  const footerY = startY + totalTableH + 3.5;
  const mmslBoxH = 11.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(colX0, footerY, totalW, mmslBoxH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(
    `Monthly Mean Sea Level = ${monthRec?.mmsl !== null ? `${monthRec.mmsl.toFixed(2)} ${settings.unit}` : '---'}`,
    colX0 + totalW / 2,
    footerY + 7.0,
    { align: 'center' }
  );

  // Clean monospace footnotes below box
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('NOTE: All values are in centimeters above Zero of Tide Gauge', colX0, footerY + mmslBoxH + 7.0);
  doc.text('Underlined values denote High water or Low water', colX0, footerY + mmslBoxH + 11.5);
}

function renderDailyMonthlyMeanPdfPage(
  doc: jsPDF,
  station: StationYearData,
  settings: BookSettings
) {
  doc.setLineCap('square');
  doc.setLineJoin('miter');

  // Asymmetric book-binding margins: 26mm left gutter, 12mm right margin
  // Margin jilidan buku: kiri 30 mm, kanan 12 mm (lebar 168 mm)
  const colX0 = 30;
  const dayColW = 12.0;
  const monthColW = 13.0; // 12 * 13.0 = 156.0mm
  const totalW = dayColW + 12 * monthColW; // 168.0mm
  const centerX = colX0 + totalW / 2; // 114.0mm

  // Tajuk halaman gaya "HARMONIC ANALYSIS" (kedudukan sama pada setiap halaman)
  drawBookPageTitle(doc, 'DAILY AND MONTHLY MEAN SEA LEVELS', colX0, colX0 + totalW);

  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(settings.stationName.toUpperCase(), colX0, 34.5);
  doc.text(String(settings.year), colX0 + totalW, 34.5, { align: 'right' });

  // Kedudukan tajuk & jadual sama seperti halaman Jadual Jam (tajuk 21 mm + garis 27/28.2 mm,
  // stesen 34.5 mm, jadual 38 mm); baris diregang supaya kotak YMSL berakhir ~285 mm.
  const startY = 38.0;
  const headerH = 6.9;
  const rowH = (285 - startY - headerH - 6.2 - 18.0) / 31;
  const totalDataH = headerH + 31 * rowH;
  const mmslH = 6.2;
  const fullTableH = totalDataH + mmslH;

  // Pure white background
  doc.setFillColor(255, 255, 255);
  doc.rect(colX0, startY, totalW, fullTableH, 'F');

  // Header labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text('DAY', colX0 + dayColW / 2, startY + 4.65, { align: 'center' });

  MONTH_ABBR_PDF.forEach((m, idx) => {
    const cx = colX0 + dayColW + idx * monthColW + monthColW / 2;
    doc.text(m, cx, startY + 4.65, { align: 'center' });
  });

  // Rows 1..31
  for (let d = 1; d <= 31; d++) {
    const rowTopY = startY + headerH + (d - 1) * rowH;
    const textY = rowTopY + rowH / 2 + 1.25; // tengah baris

    // Bold DAY
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(0, 0, 0);
    doc.text(String(d), colX0 + dayColW / 2, textY, { align: 'center' });

    // Values: blank white cells if non-existent or invalid
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    for (let m = 1; m <= 12; m++) {
      const daysInMonth = new Date(settings.year, m, 0).getDate();
      if (d > daysInMonth) continue;

      const mRec = station.months[m];
      const dRec = mRec?.days.find((rec) => rec.day === d);
      if (!dRec || !dRec.isValid || dRec.mean === null) continue;

      const cellCenterX = colX0 + dayColW + (m - 1) * monthColW + monthColW / 2;
      doc.setTextColor(0, 0, 0);
      doc.text(dRec.mean.toFixed(1), cellCenterX, textY, { align: 'center' });
    }

    // Horizontal inner grid line
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.22);
    doc.line(colX0, rowTopY + rowH, colX0 + totalW, rowTopY + rowH);
  }

  // MMSL Row
  const mmslY = startY + totalDataH;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text('MMSL', colX0 + dayColW / 2, mmslY + 4.35, { align: 'center' });

  for (let m = 1; m <= 12; m++) {
    const mRec = station.months[m];
    if (!mRec || mRec.mmsl === null) continue;
    const cellCenterX = colX0 + dayColW + (m - 1) * monthColW + monthColW / 2;
    const daysInMonth = new Date(settings.year, m, 0).getDate();
    const isPartial = mRec.validDaysCount < daysInMonth;
    const text = isPartial ? `(${mRec.mmsl.toFixed(1)})` : mRec.mmsl.toFixed(1);
    doc.text(text, cellCenterX, mmslY + 4.35, { align: 'center' });
  }

  // Thicker header-bottom and MMSL-top lines
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(colX0, startY + headerH, colX0 + totalW, startY + headerH);
  doc.line(colX0, mmslY, colX0 + totalW, mmslY);

  // Vertical inner grid lines
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.22);
  doc.line(colX0 + dayColW, startY, colX0 + dayColW, startY + fullTableH);
  for (let m = 1; m < 12; m++) {
    const vx = colX0 + dayColW + m * monthColW;
    doc.line(vx, startY, vx, startY + fullTableH);
  }

  // Bottom YMSL light-gray box flush below MMSL with crisp black outer border
  const ymslBoxY = startY + fullTableH;
  const ymslBoxH = 18.0;
  doc.setFillColor(248, 250, 252);
  doc.rect(colX0, ymslBoxY, totalW, ymslBoxH, 'F');

  // Outer strong black border enclosing table + YMSL box
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.line(colX0, mmslY + mmslH, colX0 + totalW, mmslY + mmslH);
  doc.setLineWidth(0.55);
  doc.rect(colX0, startY, totalW, fullTableH + ymslBoxH);

  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const label = 'Yearly Mean Sea Level (YMSL)';
  const labelWidth = doc.getTextWidth(label);
  doc.text(label, colX0 + 8, ymslBoxY + 10.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(0, 0, 0);
  doc.text(
    station.ymsl !== null ? `${station.ymsl.toFixed(1)} ${settings.unit}` : '---',
    colX0 + 8 + labelWidth + 3.5,
    ymslBoxY + 10.8
  );
}
