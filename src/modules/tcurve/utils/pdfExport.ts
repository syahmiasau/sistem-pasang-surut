import { jsPDF } from 'jspdf';
import { MonthlyTideDataset, ChartConfig } from '../types';
import { embedBookFonts, fontFor, drawBookPageTitle, drawPageNumber } from '../../../lib/bookPdf';
import type { PageNumbering } from '../../../lib/pageNumbering.tsx';

function hexToRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b];
  } else if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b];
  }
  return fallback;
}

/**
 * Draws an exact filled semicircle (left or right half of a circle) using cubic Bezier curves.
 */
function drawHalfCircleOnPdf(
  doc: jsPDF,
  cx: number,
  cy: number,
  r: number,
  side: 'left' | 'right',
  fillRgb: [number, number, number]
) {
  const k = 0.5522847498 * r;
  doc.setFillColor(fillRgb[0], fillRgb[1], fillRgb[2]);
  doc.moveTo(cx, cy - r);
  if (side === 'right') {
    doc.curveTo(cx + k, cy - r, cx + r, cy - k, cx + r, cy);
    doc.curveTo(cx + r, cy + k, cx + k, cy + r, cx, cy + r);
  } else {
    doc.curveTo(cx - k, cy - r, cx - r, cy - k, cx - r, cy);
    doc.curveTo(cx - r, cy + k, cx - k, cy + r, cx, cy + r);
  }
  doc.close();
  doc.fill();
}

export async function exportTideDataToPdf(
  stationName: string,
  year: number,
  monthlyDatasets: MonthlyTideDataset[],
  config: ChartConfig,
  numbering: PageNumbering = { enabled: false, start: 1 }
) {
  // A4 Portrait dimensions: 210mm x 297mm
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const months = monthlyDatasets.filter(m => m.year === year);
  if (months.length === 0) return;
  await embedBookFonts(doc);

  // 4 months per page -> 3 chart pages for 12 months
  const monthsPerPage = 4;
  const chartPages = Math.ceil(months.length / monthsPerPage);

  const tideRgb = hexToRgb(config.lineColor, [220, 38, 38]);
  const mslRgb = hexToRgb(config.mslLineColor, [2, 132, 199]);

  // Generate Chart Sheets (Pages 1 - 3)
  for (let p = 0; p < chartPages; p++) {
    if (p > 0) {
      doc.addPage('a4', 'portrait');
    }

    // Tajuk halaman gaya HARMONIC ANALYSIS (sama kedudukan dengan output buku lain)
    drawBookPageTitle(doc, stationName.toUpperCase());
    if (numbering.enabled) drawPageNumber(doc, numbering.start + p);

    const pageMonths = months.slice(p * monthsPerPage, (p + 1) * monthsPerPage);

    // Plot 4 months cleanly on page
    pageMonths.forEach((mDataset, idx) => {
      const startY = 31 + idx * 60;
      drawMonthChartOnPdf(doc, mDataset, startY, config);
    });

    // Page Petunjuk / Legend at BOTTOM below the 4 charts
    const legY = 273; // ruang bawah (~289 mm) dikhaskan untuk nombor halaman
    doc.setFontSize(5.8);
    doc.setFont(fontFor(doc), 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text('PETUNJUK:', 37, legY);

    // Solid tide line
    doc.setDrawColor(tideRgb[0], tideRgb[1], tideRgb[2]);
    doc.setLineWidth(0.4);
    doc.line(51, legY - 0.5, 56, legY - 0.5);
    doc.setFont(fontFor(doc), 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text('Observation Data Tide', 57.5, legY);

    // Blue dashed line for MSL
    if (config.showMslLine !== false) {
      doc.setDrawColor(mslRgb[0], mslRgb[1], mslRgb[2]);
      doc.setLineWidth(0.55);
      doc.line(82.5, legY - 0.5, 84.7, legY - 0.5);
      doc.line(85.8, legY - 0.5, 88, legY - 0.5);
      doc.setTextColor(mslRgb[0], mslRgb[1], mslRgb[2]);
      doc.text('MSL', 89.5, legY);
    }

    // Moon Phase Vector Legend (Clean circular & semicircular glyphs matching chart orientation)
    if (config.showMoonPhases) {
      doc.setFont(fontFor(doc), 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text('Moon Phase:', 101.5, legY);

      const rLeg = 0.95;
      const legCy = legY - 0.6;
      doc.setLineWidth(0.2);
      doc.setFont(fontFor(doc), 'normal');
      doc.setTextColor(30, 41, 59);

      // New Moon (solid dark circle)
      doc.setFillColor(15, 23, 42);
      doc.setDrawColor(15, 23, 42);
      doc.circle(118.5, legCy, rLeg, 'F');
      doc.text('New Moon', 120.4, legY);

      // Phase 2 (left half dark, right half white — First Quarter lit on right)
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(15, 23, 42);
      doc.circle(134.5, legCy, rLeg, 'FD');
      drawHalfCircleOnPdf(doc, 134.5, legCy, rLeg, 'left', [15, 23, 42]);
      doc.circle(134.5, legCy, rLeg, 'D');
      doc.text('Phase 2', 136.4, legY);

      // Full Moon (open white ring)
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(15, 23, 42);
      doc.circle(148.5, legCy, rLeg, 'FD');
      doc.text('Full Moon', 150.4, legY);

      // Phase 4 (left half white, right half dark — Last Quarter lit on left)
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(15, 23, 42);
      doc.circle(164, legCy, rLeg, 'FD');
      drawHalfCircleOnPdf(doc, 164, legCy, rLeg, 'right', [15, 23, 42]);
      doc.circle(164, legCy, rLeg, 'D');
      doc.text('Phase 4', 165.9, legY);
    }
  }

  doc.save(`Graf_Pasang_Surut_${stationName.replace(/\s+/g, '_')}_${year}.pdf`);
}

function drawMonthChartOnPdf(
  doc: jsPDF,
  data: MonthlyTideDataset,
  startY: number,
  config: ChartConfig
) {
  const leftX = 32;
  const rightX = 188;
  const plotWidth = rightX - leftX;
  const plotHeight = 36;
  const topY = startY + 14;

  const configuredYMin = config.yMin ?? 0;
  const configuredYMax = config.yMax ?? 4;
  const hasNegativeData = data.allHourlyPoints.some(p => p.isValid && p.heightM < configuredYMin);
  const yMin = hasNegativeData ? Math.min(configuredYMin, Math.floor(data.minM)) : configuredYMin;
  const yMax = configuredYMax;
  const yRange = yMax - yMin > 0 ? yMax - yMin : 4;

  const daysInMonth = data.daysCount;
  const totalHours = daysInMonth * 24;

  const getX = (hourIdx: number) => leftX + (hourIdx / totalHours) * plotWidth;
  const getY = (heightM: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, heightM));
    return topY + plotHeight - ((clamped - yMin) / yRange) * plotHeight;
  };

  // Month & Year Label cleanly above moon phase icons
  doc.setFont(fontFor(doc), 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(data.monthName, leftX + 6, topY - 10.5);

  doc.setFont(fontFor(doc), 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(String(data.year), leftX + 24, topY - 10.5);

  // Top X-Axis line (at yMax)
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.32);
  doc.line(leftX, topY, rightX, topY);

  // Day Ticks & Day Numbers on TOP Axis
  doc.setFont(fontFor(doc), 'normal');
  doc.setFontSize(5.6);
  doc.setTextColor(15, 23, 42);
  for (let d = 1; d <= daysInMonth; d++) {
    const startHour = (d - 1) * 24;
    const midHour = (d - 0.5) * 24;
    const xStart = getX(startHour);
    const xMid = getX(midHour);

    // Boundary tick above top line
    doc.line(xStart, topY, xStart, topY - 1.3);
    if (d === daysInMonth) {
      const xEnd = getX(d * 24);
      doc.line(xEnd, topY, xEnd, topY - 1.3);
    }

    // Day Number centered above each day
    doc.text(String(d), xMid, topY - 1.8, { align: 'center' });
  }

  // Lunar and Declination Annotations
  const moonStyle = config.moonPhaseStyle || 'colored';
  data.lunarEvents.forEach(evt => {
    const hourOffset = evt.exactHourOffset !== undefined ? evt.exactHourOffset : (evt.day - 0.5) * 24;
    const xPos = getX(hourOffset);

    if (evt.phase && config.showMoonPhases) {
      const r = Math.max(0.9, ((config.moonPhaseSize ?? 5.5) / 5.5) * 1.45);
      const moonY = topY - (r + 4.3);

      if (moonStyle === 'colored') {
        doc.setLineWidth(0.18);
        if (evt.phase === 'full') {
          doc.setFillColor(250, 204, 21);
          doc.setDrawColor(234, 179, 8);
          doc.circle(xPos, moonY, r, 'FD');
        } else if (evt.phase === 'new') {
          doc.setFillColor(30, 41, 59);
          doc.setDrawColor(15, 23, 42);
          doc.circle(xPos, moonY, r, 'FD');
        } else if (evt.phase === 'first_quarter') {
          doc.setFillColor(30, 41, 59);
          doc.circle(xPos, moonY, r, 'F');
          drawHalfCircleOnPdf(doc, xPos, moonY, r, 'right', [250, 204, 21]);
          doc.setDrawColor(71, 85, 105);
          doc.circle(xPos, moonY, r, 'D');
        } else if (evt.phase === 'last_quarter') {
          doc.setFillColor(30, 41, 59);
          doc.circle(xPos, moonY, r, 'F');
          drawHalfCircleOnPdf(doc, xPos, moonY, r, 'left', [250, 204, 21]);
          doc.setDrawColor(71, 85, 105);
          doc.circle(xPos, moonY, r, 'D');
        }
      } else {
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.2);

        if (evt.phase === 'full') {
          doc.setFillColor(moonStyle === 'realistic' ? 241 : 255, moonStyle === 'realistic' ? 245 : 255, moonStyle === 'realistic' ? 249 : 255);
          doc.circle(xPos, moonY, r, 'FD');
        } else if (evt.phase === 'new') {
          doc.setFillColor(15, 23, 42);
          doc.circle(xPos, moonY, r, 'F');
        } else if (evt.phase === 'first_quarter') {
          doc.setFillColor(255, 255, 255);
          doc.circle(xPos, moonY, r, 'FD');
          drawHalfCircleOnPdf(doc, xPos, moonY, r, 'right', [15, 23, 42]);
          doc.circle(xPos, moonY, r, 'D');
        } else if (evt.phase === 'last_quarter') {
          doc.setFillColor(255, 255, 255);
          doc.circle(xPos, moonY, r, 'FD');
          drawHalfCircleOnPdf(doc, xPos, moonY, r, 'left', [15, 23, 42]);
          doc.circle(xPos, moonY, r, 'D');
        }
      }
    }

    if (evt.declination && config.showDeclination) {
      doc.setFont(fontFor(doc), 'bold');
      doc.setFontSize(6);
      doc.setTextColor(15, 23, 42);
      doc.text(evt.declination, xPos, topY + 2.8, { align: 'center' });
    }
  });

  // Left Y-Axis extending to day tick height above topY
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.32);
  doc.line(leftX, topY - 1.3, leftX, topY + plotHeight);

  // 'M' label aligned with Y-axis numbers and day numbers baseline
  doc.setFont(fontFor(doc), 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text('M', leftX - 2, topY - 1.8, { align: 'right' });

  // Dynamic Y-Axis Ticks based on yStep
  const yStep = config.yStep && config.yStep > 0 ? config.yStep : 1;
  const tickCount = Math.round((yMax - yMin) / yStep);
  doc.setFont(fontFor(doc), 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(15, 23, 42);

  for (let i = 0; i <= tickCount; i++) {
    const val = Number((yMin + i * yStep).toFixed(2));
    if (val <= yMax + 0.001) {
      const yValPos = getY(val);
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.28);
      doc.line(leftX - 1.3, yValPos, leftX, yValPos);
      doc.text(Number.isInteger(val) ? String(val) : val.toFixed(1), leftX - 2, yValPos + 0.9, { align: 'right' });

      // Solid Datum 0.00m horizontal baseline
      if (Math.abs(val) < 0.001) {
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.32);
        doc.line(leftX, yValPos, rightX, yValPos);
      }
    }
  }

  // Draw Center MSL Line across full chart width
  let mslValue: number | null = null;
  if (config.mslMode === 'custom' && config.customMslValue !== undefined) {
    mslValue = config.customMslValue;
  } else if (data.meanM && data.meanM > 0) {
    mslValue = data.meanM;
  } else {
    const validPts = data.allHourlyPoints.filter(p => p.isValid && p.heightCm > 0);
    if (validPts.length > 0) {
      mslValue = validPts.reduce((sum, p) => sum + p.heightM, 0) / validPts.length;
    }
  }

  // Smooth Continuous Tidal Curve using Catmull-Rom cubic Bezier segments
  const tideRgb = hexToRgb(config.lineColor, [220, 38, 38]);
  doc.setDrawColor(tideRgb[0], tideRgb[1], tideRgb[2]);
  doc.setLineWidth(Math.max(0.25, (config.lineWidth || 1.3) * 0.25));

  const segments: { x: number; y: number }[][] = [];
  let currentSeg: { x: number; y: number }[] = [];
  const ignoreZero = config.ignoreZeroValues !== false;

  data.allHourlyPoints.forEach(pt => {
    const isVal = pt.isValid && (!ignoreZero || pt.heightCm > 0);
    const x = getX(pt.totalHourIndex);

    if (isVal) {
      currentSeg.push({ x, y: getY(pt.heightM) });
    } else if (config.zeroHandling === 'flat' && !ignoreZero) {
      currentSeg.push({ x, y: getY(0) });
    } else {
      if (currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
    }
  });
  if (currentSeg.length > 0) {
    segments.push(currentSeg);
  }

  segments.forEach(pts => {
    if (pts.length === 0) return;
    if (pts.length === 1) {
      doc.circle(pts[0].x, pts[0].y, 0.15, 'F');
      return;
    }
    if (pts.length === 2) {
      doc.line(pts[0].x, pts[0].y, pts[1].x, pts[1].y);
      return;
    }

    doc.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      doc.curveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
    doc.stroke();
  });

  // Garisan MSL dilukis selepas lengkung supaya tidak terlindung oleh garisan merah
  if (config.showMslLine !== false && mslValue !== null && mslValue >= yMin && mslValue <= yMax) {
    const mslYPos = getY(mslValue);
    const mslRgb = hexToRgb(config.mslLineColor, [2, 132, 199]);
    doc.setDrawColor(mslRgb[0], mslRgb[1], mslRgb[2]);
    doc.setLineWidth(0.5);
    const dashLength = 1.6;
    const gapLength = 1.0;
    let currX = leftX;
    while (currX < rightX) {
      const nextX = Math.min(currX + dashLength, rightX);
      doc.line(currX, mslYPos, nextX, mslYPos);
      currX = nextX + gapLength;
    }
  }
}
