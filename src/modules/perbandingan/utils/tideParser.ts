import type { TidePoint, AnomalyInfo, DataHealthReport, ShdFormatReport, ShdValidationIssue, ShdDayBlockReport } from '../types.ts';

/**
 * Robust date header parser for JUPEM / SHD format supporting any year (1900-2999+ and 2-digit years)
 */
export function parseDateHeader(line: string): { y: number; m: number; d: number } | null {
  if (!line || !line.trim()) return null;
  const trimmed = line.trim();

  // If line contains a decimal point and two numbers (e.g. "3624,151.000"), it's a sum/avg summary line
  if (trimmed.includes('.') && trimmed.split(/[,\s]+/).length <= 3) {
    return null;
  }

  // Match 4-digit year at start (e.g. 1995,7,1 or 1995-07-01 or 1995/7/1 or 1995 7 1)
  const matchYMD = trimmed.match(/^(\d{4})[,\s\/\-]+(\d{1,2})[,\s\/\-]+(\d{1,2})$/);
  if (matchYMD) {
    const y = parseInt(matchYMD[1]);
    const m = parseInt(matchYMD[2]);
    const d = parseInt(matchYMD[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { y, m, d };
    }
  }

  // Match 4-digit year at end (e.g. 1,7,1995 or 01-07-1995 or 1/7/1995 or 1 7 1995)
  const matchDMY = trimmed.match(/^(\d{1,2})[,\s\/\-]+(\d{1,2})[,\s\/\-]+(\d{4})$/);
  if (matchDMY) {
    const d = parseInt(matchDMY[1]);
    const m = parseInt(matchDMY[2]);
    const y = parseInt(matchDMY[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { y, m, d };
    }
  }

  // Split by comma, slash, dash, or whitespace
  const parts = trimmed.split(/[,\s\/\-]+/).filter(p => p.length > 0).map(Number);

  // If exactly 3 parts
  if (parts.length === 3 && parts.every(p => !isNaN(p) && Number.isInteger(p))) {
    const [p0, p1, p2] = parts;
    // 4-digit year at beginning (1900 - 2999)
    if (p0 >= 1000 && p0 <= 2999 && p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) {
      return { y: p0, m: p1, d: p2 };
    }
    // 4-digit year at end
    if (p2 >= 1000 && p2 <= 2999 && p1 >= 1 && p1 <= 12 && p0 >= 1 && p0 <= 31) {
      return { y: p2, m: p1, d: p0 };
    }
    // 2-digit year at start (e.g. 95, 7, 1)
    if (p0 > 31 && p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) {
      const fullYear = p0 >= 70 ? 1900 + p0 : 2000 + p0;
      return { y: fullYear, m: p1, d: p2 };
    }
    // 2-digit year at end (e.g. 1, 7, 95 or 1, 7, 24)
    if (p2 > 0 && p1 >= 1 && p1 <= 12 && p0 >= 1 && p0 <= 31) {
      const fullYear = p2 >= 70 && p2 <= 99 ? 1900 + p2 : (p2 < 70 ? 2000 + p2 : p2);
      return { y: fullYear, m: p1, d: p0 };
    }
  }

  // 4 parts where first part is station number or code (e.g. 01, 1995, 7, 1)
  if (parts.length === 4 && parts.every(p => !isNaN(p) && Number.isInteger(p))) {
    const [, p1, p2, p3] = parts;
    if (p1 >= 1000 && p1 <= 2999 && p2 >= 1 && p2 <= 12 && p3 >= 1 && p3 <= 31) {
      return { y: p1, m: p2, d: p3 };
    }
    if (p3 >= 1000 && p3 <= 2999 && p2 >= 1 && p2 <= 12 && p1 >= 1 && p1 <= 31) {
      return { y: p3, m: p2, d: p1 };
    }
  }

  // Fallback regex anywhere in line
  const anywhereYMD = trimmed.match(/(\d{4})[,\s\/\-]+(\d{1,2})[,\s\/\-]+(\d{1,2})/);
  if (anywhereYMD) {
    const y = parseInt(anywhereYMD[1]);
    const m = parseInt(anywhereYMD[2]);
    const d = parseInt(anywhereYMD[3]);
    if (y >= 1900 && y <= 2999 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { y, m, d };
    }
  }

  const anywhereDMY = trimmed.match(/(\d{1,2})[,\s\/\-]+(\d{1,2})[,\s\/\-]+(\d{4})/);
  if (anywhereDMY) {
    const d = parseInt(anywhereDMY[1]);
    const m = parseInt(anywhereDMY[2]);
    const y = parseInt(anywhereDMY[3]);
    if (y >= 1900 && y <= 2999 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { y, m, d };
    }
  }

  return null;
}

/**
 * Parses JUPEM / SHD vertical format tide data into TidePoint array for ANY year.
 * Each block has:
 * - y,m,d (e.g. 2026,7,1 or 1995,5,12)
 * - 24 integer hourly readings (0 to 23)
 * - Sum,Average (e.g. 3624,151.000)
 */
/**
 * Robust date block parser that handles both single-line headers (e.g. "1992,1,16" or "1992 1 16")
 * and canonical 3-line SHD headers:
 * Line 1: Year (e.g. 1992)
 * Line 2: Month (e.g. 1)
 * Line 3: Day (e.g. 16)
 */
export function tryParseDateBlock(
  lines: string[],
  idx: number,
  options: { strictYear?: boolean } = {}
): { y: number; m: number; d: number; linesConsumed: number } | null {
  if (idx >= lines.length) return null;
  const line = lines[idx]?.trim();
  if (!line) return null;

  // 1. Single-line full date check (e.g. "1992,1,16", "1992 1 16", "16-01-1992", etc.)
  const single = parseDateHeader(line);
  if (single) {
    return { ...single, linesConsumed: 1 };
  }

  // 2. Three consecutive lines check (Standard SHD vertical format):
  // Line idx: Year (1800-3000)
  // Line idx+1: Month (1-12)
  // Line idx+2: Day (1-31)
  if (idx + 2 < lines.length) {
    const l0 = lines[idx].trim();
    const l1 = lines[idx + 1].trim();
    const l2 = lines[idx + 2].trim();

    // strictYear: digunakan semasa membaca 24 bacaan jam — hanya tahun 4 digit (1900-2100) diterima,
    // supaya 3 bacaan rendah berturut-turut (cth. 65, 8, 10) tidak disalah anggap tarikh "2065-8-10"
    // yang memotong hari dan menganjakkan data cerapan.
    const yearPattern = options.strictYear ? /^\d{4}$/ : /^\d{2,4}$/;
    if (yearPattern.test(l0) && /^\d{1,2}$/.test(l1) && /^\d{1,2}$/.test(l2)) {
      let y = parseInt(l0, 10);
      if (options.strictYear && (y < 1900 || y > 2100)) return null;
      const m = parseInt(l1, 10);
      const d = parseInt(l2, 10);
      if (y < 100) {
        y = y >= 70 ? 1900 + y : 2000 + y;
      }
      if (y >= 1800 && y <= 3000 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return { y, m, d, linesConsumed: 3 };
      }
    }
  }

  return null;
}

export interface ParsedShdDayRaw {
  year: number;
  month: number;
  day: number;
  readings: (number | null)[];
  statedSum: number | null;
  statedMean: number | null;
  startLine: number;
  rawTokens: string[];
}

/**
 * Parses raw SHD or JUPEM text into raw daily blocks, capturing:
 * - Date header (1-line or 3-line)
 * - 24 hourly readings (or fewer if incomplete)
 * - Daily Sum (stated)
 * - Daily Mean (stated)
 */
export function extractShdDayBlocks(text: string): ParsedShdDayRaw[] {
  if (!text || !text.trim()) return [];

  const rawLines = text.split(/\r?\n/);
  const blocks: ParsedShdDayRaw[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i].trim();
    if (line === "") {
      i++;
      continue;
    }

    // A. Check for Tabular SHD Row (e.g. "1992 1 16 val0 ... val23 [sum] [avg]")
    const tokens = line.split(/[,\s\t]+/).filter(t => t.length > 0);
    if (tokens.length >= 27) {
      const yr = parseInt(tokens[0], 10);
      const mo = parseInt(tokens[1], 10);
      const dy = parseInt(tokens[2], 10);
      if (yr >= 1800 && yr <= 3000 && mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
        const readings: (number | null)[] = [];
        for (let h = 0; h < 24; h++) {
          const rawV = parseFloat(tokens[3 + h]);
          // 0 ialah penanda "tiada bacaan" dalam fail SHD/JUPEM (lihat formatToJupem)
          readings.push(isNaN(rawV) || rawV === 0 ? null : Math.round(rawV));
        }
        let statedSum: number | null = null;
        let statedMean: number | null = null;
        if (tokens.length >= 28) {
          const s = parseFloat(tokens[27]);
          if (!isNaN(s)) statedSum = Math.round(s);
        }
        if (tokens.length >= 29) {
          const m = parseFloat(tokens[28]);
          if (!isNaN(m)) statedMean = m;
        }

        blocks.push({
          year: yr,
          month: mo,
          day: dy,
          readings,
          statedSum,
          statedMean,
          startLine: i + 1,
          rawTokens: tokens
        });
        i++;
        continue;
      }
    }

    // B. Check for Date Block Header (1-line or 3-line)
    const dateBlock = tryParseDateBlock(rawLines, i);
    if (dateBlock) {
      const yr = dateBlock.y;
      const mo = dateBlock.m;
      const dy = dateBlock.d;
      const blockStartLine = i + 1;
      i += dateBlock.linesConsumed;

      const readings: (number | null)[] = [];
      let statedSum: number | null = null;
      let statedMean: number | null = null;
      const rawTokens: string[] = [];

      // Read up to 24 hourly values
      while (i < rawLines.length && readings.length < 24) {
        const curLine = rawLines[i].trim();
        if (curLine === "") {
          // Empty line inside a day block indicates a missing reading
          readings.push(null);
          i++;
          continue;
        }

        // Check if next day block starts early (i.e. incomplete day)
        if (tryParseDateBlock(rawLines, i, { strictYear: true })) {
          break;
        }

        // Check if current line is already a summary (sum,avg) line
        if (curLine.includes(',') && (curLine.includes('.') || curLine.split(',').length === 2)) {
          const parts = curLine.split(',').map(p => parseFloat(p.trim()));
          if (!isNaN(parts[0])) statedSum = Math.round(parts[0]);
          if (!isNaN(parts[1])) statedMean = parts[1];
          i++;
          break;
        }

        const lineToks = curLine.split(/[,\s\t]+/).filter(t => t.length > 0);
        for (const tok of lineToks) {
          if (readings.length < 24) {
            rawTokens.push(tok);
            const num = parseFloat(tok);
            // #N/A, '-', NA, null dan 0 semuanya bermaksud jam tiada bacaan.
            // 0 ialah penanda kosong yang ditulis oleh formatToJupem & fail "0,0",
            // jadi ia tidak boleh dilukis sebagai aras air 0 cm.
            if (isNaN(num) || num === 0 || tok === '-' || tok === 'NA' || tok === 'null') {
              readings.push(null);
            } else {
              readings.push(Math.round(num));
            }
          }
        }
        i++;
      }

      // Check if subsequent lines are Stated Sum and Stated Mean
      // (as in the canonical 29-line SHD format: Line 28 = Sum, Line 29 = Mean)
      while (i < rawLines.length && (statedSum === null || statedMean === null)) {
        const nextLine = rawLines[i].trim();
        if (nextLine === "") {
          i++;
          continue;
        }

        // If next date block begins, stop
        if (tryParseDateBlock(rawLines, i)) {
          break;
        }

        // If summary is combined "9731,405.458" or "9731 405.458"
        const sumMeanToks = nextLine.split(/[,\s\t]+/).filter(t => t.length > 0);
        if (sumMeanToks.length === 2) {
          const s = parseFloat(sumMeanToks[0]);
          const m = parseFloat(sumMeanToks[1]);
          if (!isNaN(s) && !isNaN(m)) {
            statedSum = Math.round(s);
            statedMean = m;
            i++;
            break;
          }
        } else if (sumMeanToks.length === 1) {
          const val = parseFloat(sumMeanToks[0]);
          if (!isNaN(val)) {
            if (statedSum === null && !sumMeanToks[0].includes('.')) {
              statedSum = Math.round(val);
              i++;
              continue;
            } else if (statedMean === null) {
              statedMean = val;
              i++;
              break;
            }
          }
        }
        break;
      }

      // Hari bertanda "0,0" (jumlah & purata sifar) bermaksud hari tak lengkap: bacaan 0
      // dalam hari itu ialah "tiada bacaan", bukan aras air 0 cm. Jadikan null supaya graf
      // tidak jatuh ke paras sifar dan peratus kelengkapan dikira betul.
      if (statedSum === 0 && (statedMean === null || statedMean === 0)) {
        for (let h = 0; h < readings.length; h++) {
          if (readings[h] === 0) readings[h] = null;
        }
      }

      blocks.push({
        year: yr,
        month: mo,
        day: dy,
        readings,
        statedSum,
        statedMean,
        startLine: blockStartLine,
        rawTokens
      });
      continue;
    }

    // Skip unrecognised header or noise lines
    i++;
  }

  return blocks;
}

/**
 * Parses JUPEM / SHD vertical format tide data into TidePoint array for ANY year.
 * Fully supports canonical single-column 29-line SHD format (Year, Month, Day, 24 hourly readings, Sum, Mean),
 * 1-line date headers, and matrix SHD rows.
 */
export function parseJupemFormat(text: string, defaultPreds: Map<string, number | null> = new Map()): TidePoint[] {
  if (!text || !text.trim()) return [];

  const dayBlocks = extractShdDayBlocks(text);
  const results: TidePoint[] = [];

  for (const block of dayBlocks) {
    const yr = block.year;
    const mo = block.month;
    const dy = block.day;

    for (let h = 0; h < 24; h++) {
      const val = h < block.readings.length ? block.readings[h] : null;
      const key = `${yr}-${mo}-${dy}-${h}`;
      const rawPred = defaultPreds.get(key);
      const predVal = rawPred !== undefined && rawPred !== null ? Math.round(rawPred) : null;

      results.push({
        y: yr,
        m: mo,
        d: dy,
        h,
        val,
        predVal,
        label: `${String(dy).padStart(2, '0')}/${String(mo).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`
      });
    }
  }

  return results;
}

import { generateAstronomicalPrediction } from '../data/samples.ts';

export type FullYearMode = 'zero_pad' | 'linear_interpolate' | 'tidal_interpolate';

export interface FullYearInterpolationResult {
  points: TidePoint[];
  year: number;
  totalDaysInYear: number;
  existingDatesCount: number;
  addedDatesCount: number;
  existingPointsKeptCount: number;
  missingHoursFilledZeroCount: number;
  linearInterpolatedCount: number;
  tidalInterpolatedCount: number;
}

/**
 * Lengkapkan data bagi fail SHD yang tak cukup tarikh atau tak cukup jam untuk genap setahun (1 Jan - 31 Dis).
 * PRINSIP MUTLAK: JANGAN UBAH DATA ASAL. HANYA INTERPOLASIKAN TARIKH / JAM SHD YANG TIADA (TAKDE).
 * - 'zero_pad': Tarikh & jam SHD yang tiada diisi nilai 0 (Disyorkan JUPEM). Data asal 100% kekal asal.
 * - 'tidal_interpolate': Tarikh & jam SHD yang tiada diinterpolasikan menggunakan ramalan gelombang pasang surut astronomi stesen. Data asal 100% kekal asal.
 * - 'linear_interpolate': Tarikh & jam SHD yang tiada diinterpolasikan secara linear di antara titik cerapan yang wujud. Data asal 100% kekal asal.
 */
export function completeFullYearWithZeroAndDates(
  inputPoints: TidePoint[],
  targetYear?: number,
  mode: FullYearMode = 'zero_pad',
  stationId?: string
): FullYearInterpolationResult {
  // 1. Determine target year
  const yearFreq: Record<number, number> = {};
  inputPoints.forEach((p) => {
    if (p.y >= 1800 && p.y <= 3000) {
      yearFreq[p.y] = (yearFreq[p.y] || 0) + 1;
    }
  });
  const detectedYears = Object.keys(yearFreq).map(Number);
  const year =
    targetYear && targetYear >= 1800 && targetYear <= 3000
      ? targetYear
      : detectedYears.length > 0
      ? detectedYears.sort((a, b) => yearFreq[b] - yearFreq[a])[0]
      : 2026;

  // 2. Map existing points by Y-M-D-H and fallback M-D-H
  const mapYMDH = new Map<string, TidePoint>();
  const mapMDH = new Map<string, TidePoint>();
  const existingDateKeysYear = new Set<string>();
  const existingDateKeysAny = new Set<string>();

  inputPoints.forEach((p) => {
    mapYMDH.set(`${p.y}-${p.m}-${p.d}-${p.h}`, p);
    if (!mapMDH.has(`${p.m}-${p.d}-${p.h}`) || p.val !== null) {
      mapMDH.set(`${p.m}-${p.d}-${p.h}`, p);
    }
    if (p.val !== null && p.val !== undefined && !isNaN(p.val)) {
      if (p.y === year) existingDateKeysYear.add(`${p.m}-${p.d}`);
      existingDateKeysAny.add(`${p.m}-${p.d}`);
    }
  });

  const hasDirectYearMatch = mapYMDH.size > 0 && inputPoints.some((p) => p.y === year);
  const existingDatesCount =
    existingDateKeysYear.size > 0 ? existingDateKeysYear.size : existingDateKeysAny.size;

  // 3. Generate full 12-month calendar for target year (1 Jan - 31 Dec)
  const fullYearPoints: TidePoint[] = [];
  let totalDaysInYear = 0;
  let missingHoursFilledZeroCount = 0;
  let existingPointsKeptCount = 0;
  let tidalInterpolatedCount = 0;
  let linearInterpolatedCount = 0;

  // Track which indices are strictly original vs missing
  const isOriginalFlag: boolean[] = [];

  for (let m = 1; m <= 12; m++) {
    const daysInMonth = new Date(year, m, 0).getDate();
    totalDaysInYear += daysInMonth;

    for (let d = 1; d <= daysInMonth; d++) {
      for (let h = 0; h < 24; h++) {
        // JANGAN CAMPUR DATA TAHUN LAIN: Jika tahun sasaran wujud, ambil hanya dari tahun tersebut!
        const match = hasDirectYearMatch
          ? mapYMDH.get(`${year}-${m}-${d}-${h}`)
          : mapMDH.get(`${m}-${d}-${h}`);

        const rawVal = match ? match.val : null;
        const predVal = match ? match.predVal : null;
        const hasExistingVal = rawVal !== null && rawVal !== undefined && !isNaN(rawVal);

        if (hasExistingVal) {
          // JANGAN UBAH DATA ASAL: Kekalkan bacaan cerapan tepat 100% tanpa ubahan/interpolasi
          existingPointsKeptCount++;
          isOriginalFlag.push(true);
          fullYearPoints.push({
            ...match,
            y: year,
            m,
            d,
            h,
            val: rawVal, // Nilai data asal SHD kekal tepat
            predVal: match?.predVal ?? predVal,
            label: match?.label || `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`,
          });
        } else {
          // TARIKH & JAM SHD YANG TIADA (TAKDE):
          isOriginalFlag.push(false);
          let assignedVal: number | null = null;

          if (mode === 'tidal_interpolate') {
            // Interpolasikan tarikh takde menggunakan ramalan pasang surut astronomi
            const calcTide = generateAstronomicalPrediction(stationId || 'pelabuhan_klang', year, m, d, h);
            assignedVal = calcTide;
            tidalInterpolatedCount++;
          } else {
            // zero_pad / linear_interpolate: biarkan kosong (null) dalam ruang kerja.
            // formatToJupem tetap menulis 0 bagi jam kosong semasa eksport (piawai JUPEM),
            // tetapi graf & semakan anomali tidak melihat 0 cm palsu (tiada spike / luar had).
            assignedVal = null;
            missingHoursFilledZeroCount++;
          }

          fullYearPoints.push({
            y: year,
            m,
            d,
            h,
            val: assignedVal,
            // Jangan cipta ramalan sintetik: jika tiada ramalan sebenar, biarkan null
            predVal,
            label: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`,
          });
        }
      }
    }
  }

  // 4. Linear interpolation for missing gaps if mode === 'linear_interpolate'
  if (mode === 'linear_interpolate' && fullYearPoints.length > 0) {
    const validIndices: number[] = [];
    for (let i = 0; i < fullYearPoints.length; i++) {
      if (isOriginalFlag[i] && fullYearPoints[i].val !== null && !isNaN(fullYearPoints[i].val as number)) {
        validIndices.push(i);
      }
    }

    if (validIndices.length >= 1) {
      // Interpolate between pairs of original valid points
      for (let k = 0; k < validIndices.length - 1; k++) {
        const startIdx = validIndices[k];
        const endIdx = validIndices[k + 1];
        if (endIdx - startIdx > 1) {
          const startVal = fullYearPoints[startIdx].val as number;
          const endVal = fullYearPoints[endIdx].val as number;
          const steps = endIdx - startIdx;
          for (let idx = startIdx + 1; idx < endIdx; idx++) {
            const fraction = (idx - startIdx) / steps;
            // ONLY modify missing points (startVal & endVal are strictly preserved)
            fullYearPoints[idx].val = Math.round(startVal + fraction * (endVal - startVal));
            linearInterpolatedCount++;
          }
          missingHoursFilledZeroCount = Math.max(
            0,
            missingHoursFilledZeroCount - (endIdx - startIdx - 1)
          );
        }
      }

      // If dates before first valid reading are missing, extend using first valid point or tide
      const firstValidIdx = validIndices[0];
      if (firstValidIdx > 0) {
        const firstVal = fullYearPoints[firstValidIdx].val as number;
        for (let idx = 0; idx < firstValidIdx; idx++) {
          fullYearPoints[idx].val = firstVal;
          linearInterpolatedCount++;
          missingHoursFilledZeroCount = Math.max(0, missingHoursFilledZeroCount - 1);
        }
      }

      // If dates after last valid reading are missing, extend using last valid point
      const lastValidIdx = validIndices[validIndices.length - 1];
      if (lastValidIdx < fullYearPoints.length - 1) {
        const lastVal = fullYearPoints[lastValidIdx].val as number;
        for (let idx = lastValidIdx + 1; idx < fullYearPoints.length; idx++) {
          fullYearPoints[idx].val = lastVal;
          linearInterpolatedCount++;
          missingHoursFilledZeroCount = Math.max(0, missingHoursFilledZeroCount - 1);
        }
      }
    }
  }

  const addedDatesCount = Math.max(0, totalDaysInYear - existingDatesCount);

  return {
    points: fullYearPoints,
    year,
    totalDaysInYear,
    existingDatesCount,
    addedDatesCount,
    existingPointsKeptCount,
    missingHoursFilledZeroCount,
    linearInterpolatedCount,
    tidalInterpolatedCount,
  };
}

/**
 * Formats TidePoint array back into JUPEM's official vertical format.
 * Includes day headers, 24 hourly readings, and daily sum & average calculations.
 */
export function formatToJupem(
  points: TidePoint[],
  headerFormat: 'Y,M,D' | 'D,M,Y' | 'SHD_VERTICAL' = 'SHD_VERTICAL'
): string {
  if (points.length === 0) return "";

  // Group by date
  const groups: { [key: string]: TidePoint[] } = {};
  points.forEach(p => {
    const key = `${p.y},${p.m},${p.d}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });

  let output = "";
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    const [y1, m1, d1] = a.split(',').map(Number);
    const [y2, m2, d2] = b.split(',').map(Number);
    if (y1 !== y2) return y1 - y2;
    if (m1 !== m2) return m1 - m2;
    return d1 - d2;
  });

  sortedKeys.forEach((key, idx) => {
    const dayPoints = groups[key].sort((a, b) => a.h - b.h);
    const [y, m, d] = key.split(',').map(Number);
    
    // Ensure we have exactly 24 hours, if not fill up
    const readings = Array(24).fill(null);
    dayPoints.forEach(p => {
      if (p.h >= 0 && p.h < 24) {
        readings[p.h] = p.val;
      }
    });

    if (headerFormat === 'SHD_VERTICAL') {
      // Canonical 29-line SHD format:
      // Line 1: Year (e.g. 1992)
      // Line 2: Month (e.g. 1)
      // Line 3: Day (e.g. 16)
      // Lines 4-27: 24 hourly readings (00:00 to 23:00)
      // Line 28: Daily Sum (e.g. 9731)
      // Line 29: Daily Mean (e.g. 405.458)
      output += `${y}\n${m}\n${d}\n`;
      let sum = 0;
      readings.forEach(val => {
        const v = val === null ? 0 : Math.round(val);
        sum += v;
        output += `${v}\n`;
      });
      const avg = sum / 24;
      output += `${sum}\n${avg.toFixed(3)}`;
    } else {
      // Write in 1-line date header format
      if (headerFormat === 'Y,M,D') {
        output += `${y},${m},${d}\n`;
      } else {
        output += `${d},${m},${y}\n`;
      }
      let hasNullOrZero = false;
      readings.forEach(val => {
        if (val === null || val === 0) {
          hasNullOrZero = true;
          output += `0\n`;
        } else {
          output += `${Math.round(val)}\n`;
        }
      });

      if (hasNullOrZero) {
        output += `0,0`;
      } else {
        const sum = readings.reduce((a, b) => a + (b ?? 0), 0);
        const avg = sum / 24;
        output += `${sum},${avg.toFixed(3)}`;
      }
    }
    
    if (idx < sortedKeys.length - 1) {
      output += "\n";
    }
  });

  return output;
}

/**
 * Detects suspect anomalies in tide data using rule-based thresholds.
 */
export function detectAnomalies(points: TidePoint[]): import('../types').AnomalyInfo[] {
  const anomalies: import('../types').AnomalyInfo[] = [];

  // Group points by date to inspect flatlines
  const dateGroups: { [key: string]: TidePoint[] } = {};
  points.forEach(p => {
    const key = `${p.y}-${p.m}-${p.d}`;
    if (!dateGroups[key]) dateGroups[key] = [];
    dateGroups[key].push(p);
  });

  // 1. Check flatlines (stuck values)
  // Let's sort all points chronologically for time-series analyses
  const sortedPoints = [...points].sort((a, b) => {
    if (a.y !== b.y) return a.y - b.y;
    if (a.m !== b.m) return a.m - b.m;
    if (a.d !== b.d) return a.d - b.d;
    return a.h - b.h;
  });

  // Sliding window for flatline detection (4 consecutive identical readings)
  let flatlineStreak = 1;
  let streakValue = -9999;
  let streakStartIndex = -1;

  for (let i = 0; i < sortedPoints.length; i++) {
    const p = sortedPoints[i];
    if (p.val === null) {
      // Encountered null, break streak
      if (flatlineStreak >= 4) {
        // Log flatline anomaly for the sequence
        for (let s = streakStartIndex; s < i; s++) {
          sortedPoints[s].anomaly = 'flatline';
          if (s === streakStartIndex) {
            anomalies.push({
              index: points.indexOf(sortedPoints[s]),
              point: sortedPoints[s],
              type: 'flatline',
              message: `Sensor Pegun (Flatline) dikesan mula jam ${String(sortedPoints[s].h).padStart(2, '0')}:00 selama ${flatlineStreak} jam berturut-turut (${streakValue} cm).`,
              severity: 'high'
            });
          }
        }
      }
      flatlineStreak = 1;
      streakValue = -9999;
      streakStartIndex = -1;
      continue;
    }

    if (p.val === streakValue && p.val !== 0) { // skip zero if it's considered blank but usually not identical
      flatlineStreak++;
    } else {
      if (flatlineStreak >= 4) {
        // Log flatline anomaly for the sequence
        for (let s = streakStartIndex; s < i; s++) {
          sortedPoints[s].anomaly = 'flatline';
          // Only push anomaly info for the start or peak of streak to prevent cluttering
          if (s === streakStartIndex) {
            anomalies.push({
              index: points.indexOf(sortedPoints[s]),
              point: sortedPoints[s],
              type: 'flatline',
              message: `Sensor Pegun (Flatline) dikesan mula jam ${String(sortedPoints[s].h).padStart(2, '0')}:00 selama ${flatlineStreak} jam berturut-turut (${streakValue} cm).`,
              severity: 'high'
            });
          }
        }
      }
      flatlineStreak = 1;
      streakValue = p.val;
      streakStartIndex = i;
    }
  }
  // final check at loop end
  if (flatlineStreak >= 4 && streakStartIndex !== -1) {
    for (let s = streakStartIndex; s < sortedPoints.length; s++) {
      if (sortedPoints[s].val === null) continue;
      sortedPoints[s].anomaly = 'flatline';
      if (s === streakStartIndex) {
        anomalies.push({
          index: points.indexOf(sortedPoints[s]),
          point: sortedPoints[s],
          type: 'flatline',
          message: `Sensor Pegun (Flatline) dikesan mula jam ${String(sortedPoints[s].h).padStart(2, '0')}:00 selama ${flatlineStreak} jam berturut-turut (${streakValue} cm).`,
          severity: 'high'
        });
      }
    }
  }

  // 2. Check Spikes and deviations
  for (let i = 0; i < sortedPoints.length; i++) {
    const p = sortedPoints[i];
    if (p.val === null) {
      continue;
    }

    // A. Out of safe bounds check (e.g. less than 0 or greater than 500 cm)
    if (p.val < 10 || p.val > 480) {
      p.anomaly = 'outOfBounds';
      anomalies.push({
        index: points.indexOf(p),
        point: p,
        type: 'outOfBounds',
        message: `Aras Air Luar Had Selamat (${p.val} cm) pada ${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')} ${String(p.h).padStart(2, '0')}:00. Had: 10cm - 480cm.`,
        severity: 'high'
      });
      continue;
    }

    // B. Hourly spike check (sudden jump between this hour and previous hour > 50 cm)
    if (i > 0) {
      const prev = sortedPoints[i - 1];
      if (prev.val !== null) {
        const timeDiff = (p.h - prev.h + 24) % 24;
        // Only compare adjacent hours on same or consecutive day
        if (timeDiff === 1) {
          const rateOfChange = Math.abs(p.val - prev.val);
          // Air pasang besar boleh naik/turun > 50 cm/jam secara sah (cth. Sandakan ~53 cm/jam),
          // tetapi lengkungnya licin. Spike sebenar terkeluar dari purata jam sebelum & selepas.
          const next = sortedPoints[i + 1];
          const hasNext = next && next.val !== null && (next.h - p.h + 24) % 24 === 1;
          const offCurve = hasNext
            ? Math.abs(p.val - (prev.val + (next.val as number)) / 2) > 25
            : rateOfChange > 100;
          // Jam selepas spike (kembali ke paras biasa) bukan spike baharu
          if (rateOfChange > 50 && offCurve && prev.anomaly !== 'spike') {
            p.anomaly = 'spike';
            anomalies.push({
              index: points.indexOf(p),
              point: p,
              type: 'spike',
              message: `Lonjakan Mendadak (Spike) dikesan pada ${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')} ${String(p.h).padStart(2, '0')}:00. Perubahan aras: ${rateOfChange} cm/jam!`,
              severity: 'high'
            });
            continue;
          }
        }
      }
    }

    // C. Large deviation from prediction (deviation > 80 cm) - only check if prediction data exists
    if (p.predVal !== null && p.predVal !== undefined) {
      const deviation = Math.abs(p.val - p.predVal);
      if (deviation > 85) {
        p.anomaly = 'deviation';
        anomalies.push({
          index: points.indexOf(p),
          point: p,
          type: 'deviation',
          message: `Sisihan Ramalan Besar (${deviation} cm) dikesan pada ${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')} ${String(p.h).padStart(2, '0')}:00. Cerapan: ${p.val}cm, Ramalan: ${p.predVal}cm.`,
          severity: 'medium'
        });
      }
    }
  }

  // 3. Check Missing Data (val === null) - Group continuous missing sequences
  let missingStreak = 0;
  let missingStartPoint: TidePoint | null = null;

  for (let i = 0; i < sortedPoints.length; i++) {
    const p = sortedPoints[i];
    if (p.val === null) {
      p.anomaly = 'missing';
      missingStreak++;
      if (missingStartPoint === null) {
        missingStartPoint = p;
      }
    } else {
      if (missingStreak > 0 && missingStartPoint !== null) {
        anomalies.push({
          index: points.indexOf(missingStartPoint),
          point: missingStartPoint,
          type: 'missing',
          message: `Data Cerapan Tiada (Tak Cukup): Bermula Hari ${missingStartPoint.d} jam ${String(missingStartPoint.h).padStart(2, '0')}:00 selama ${missingStreak} jam berturut-turut.`,
          severity: 'high'
        });
      }
      missingStreak = 0;
      missingStartPoint = null;
    }
  }

  if (missingStreak > 0 && missingStartPoint !== null) {
    anomalies.push({
      index: points.indexOf(missingStartPoint),
      point: missingStartPoint,
      type: 'missing',
      message: `Data Cerapan Tiada (Tak Cukup): Bermula Hari ${missingStartPoint.d} jam ${String(missingStartPoint.h).padStart(2, '0')}:00 selama ${missingStreak} jam berturut-turut.`,
      severity: 'high'
    });
  }

  return anomalies;
}

/**
 * Assesses data health, completeness, missing data points, and anomalies.
 */
/**
 * Assesses data health, completeness, missing data points, anomalies, and SHD format compliance.
 */
export function assessDataHealth(
  points: TidePoint[],
  selectedMonth?: number,
  selectedYear?: number | 'ALL'
): DataHealthReport {
  const relevantPoints = selectedMonth !== undefined
    ? points.filter(p => p.m === selectedMonth && (selectedYear === undefined || selectedYear === 'ALL' || p.y === selectedYear))
    : points;

  const totalPoints = relevantPoints.length;
  let validCount = 0;
  let missingCount = 0;
  let zeroCount = 0;

  const dayMap = new Map<number, { valid: number; total: number }>();

  relevantPoints.forEach(p => {
    if (p.val === null) {
      missingCount++;
    } else {
      validCount++;
      if (p.val === 0) zeroCount++;
    }

    const currentDay = dayMap.get(p.d) || { valid: 0, total: 0 };
    currentDay.total++;
    if (p.val !== null) currentDay.valid++;
    dayMap.set(p.d, currentDay);
  });

  const incompleteDays: number[] = [];
  dayMap.forEach((stats, d) => {
    if (stats.valid < stats.total || stats.total < 24) {
      incompleteDays.push(d);
    }
  });
  incompleteDays.sort((a, b) => a - b);

  const anomalies = detectAnomalies(relevantPoints);
  const spikeCount = anomalies.filter(a => a.type === 'spike').length;
  const flatlineCount = anomalies.filter(a => a.type === 'flatline').length;
  const oobCount = anomalies.filter(a => a.type === 'outOfBounds').length;
  const devCount = anomalies.filter(a => a.type === 'deviation').length;

  const totalErrors = spikeCount + flatlineCount + oobCount + devCount;
  const completionPercent = totalPoints > 0 ? Math.round((validCount / totalPoints) * 1000) / 10 : 0;

  const hasMissing = missingCount > 0;
  const hasErrors = totalErrors > 0;

  let firstIssuePoint: { day: number; hour: number; message: string; type: import('../types').AnomalyType } | null = null;
  if (anomalies.length > 0) {
    const first = anomalies[0];
    firstIssuePoint = {
      day: first.point.d,
      hour: first.point.h,
      message: first.message,
      type: first.type
    };
  } else if (hasMissing) {
    const firstNull = relevantPoints.find(p => p.val === null);
    if (firstNull) {
      firstIssuePoint = {
        day: firstNull.d,
        hour: firstNull.h,
        message: `Data cerapan tiada pada Hari ${firstNull.d} Jam ${String(firstNull.h).padStart(2, '0')}:00`,
        type: 'missing'
      };
    }
  }

  // Generate SHD format compliance report for the selected range
  const shdReport = validateShdDataset(points, selectedMonth, selectedYear);

  return {
    totalExpected: totalPoints,
    validCount,
    missingCount,
    zeroCount,
    spikeCount,
    flatlineCount,
    oobCount,
    devCount,
    totalErrors,
    completionPercent,
    incompleteDays,
    firstIssuePoint,
    hasErrors,
    hasMissing,
    shdReport
  };
}

export interface JupemParsedDay {
  year: number;
  month: number;
  day: number;
  readings: (number | null)[];
  statedSum?: number | null;
  statedMean?: number | null;
  startLine?: number;
}

/**
 * Parses JUPEM / SHD vertical format text into JupemParsedDay objects for ANY year.
 * Fully supports 3-line date headers, 1-line date headers, 24 hourly readings,
 * and separate or combined sum/mean lines.
 */
export function parseJupemVerticalFile(text: string): JupemParsedDay[] {
  if (!text || !text.trim()) return [];
  const blocks = extractShdDayBlocks(text);
  
  if (blocks.length > 0) {
    return blocks.map(b => {
      const readings: (number | null)[] = [...b.readings];
      while (readings.length < 24) {
        readings.push(0);
      }
      return {
        year: b.year,
        month: b.month,
        day: b.day,
        readings,
        statedSum: b.statedSum,
        statedMean: b.statedMean,
        startLine: b.startLine
      };
    });
  }

  return [];
}

/**
 * Gabungkan hari-hari cerapan (OBS) dan ramalan (PRE) kepada satu tahun penuh (1 Jan - 31 Dis).
 * - Jam / tarikh tanpa bacaan dibiarkan null (eksport SHD tetap menulis 0).
 * - Data tahun lain tidak mengisi jam kosong tahun sasaran (kecuali fail langsung tiada tahun sasaran).
 * - Fail bertindih dengan nilai berbeza dilaporkan dalam conflictPairs; bacaan pertama dikekalkan.
 */
export function buildYearFromObsAndPre(
  preDays: JupemParsedDay[],
  obsDays: (JupemParsedDay & { srcName?: string })[],
  targetYear: number,
  autoFillPredictions = false
) {
  const preYears = Array.from(new Set(preDays.map(d => d.year)));
  const obsYears = Array.from(new Set(obsDays.map(d => d.year)));

  // Build maps (support both exact Y-M-D-H and fallback M-D-H for incomplete dates)
  // Padanan ikut bulan-hari-jam (tanpa tahun) HANYA jika fail itu langsung tiada data tahun sasaran.
  // Jika ada, data tahun lain tidak boleh mengisi jam kosong (cth. Dis 2024 mengisi Dis 2025).
  const allowPreMDH = !preYears.includes(targetYear);
  const allowObsMDH = !obsYears.includes(targetYear);

  const preMap = new Map<string, number>();
  const preMapMDH = new Map<string, number>();
  preDays.forEach(d => {
    d.readings.forEach((val, h) => {
      if (val !== null) {
        preMap.set(`${d.year}-${d.month}-${d.day}-${h}`, val);
        preMapMDH.set(`${d.month}-${d.day}-${h}`, val);
      }
    });
  });
  
  const obsMap = new Map<string, number>();
  const obsSrc = new Map<string, string>();
  const obsMapMDH = new Map<string, number>();
  const existingObsDates = new Set<string>();
  const conflictPairs = new Map<string, number>();
  const otherYearDays = new Map<number, number>();
  obsDays.forEach(d => {
    if (d.year !== targetYear && d.readings.some(r => r !== null && r !== 0)) {
      otherYearDays.set(d.year, (otherYearDays.get(d.year) || 0) + 1);
    }
    if (d.readings.some(r => r !== null && r !== 0) && (d.year === targetYear || allowObsMDH)) {
      existingObsDates.add(`${d.month}-${d.day}`);
    }
    d.readings.forEach((val, h) => {
      // null & 0 = tiada bacaan: jangan sekali-kali timpa bacaan sah daripada fail lain
      if (val === null || val === 0) return;
      const key = `${d.year}-${d.month}-${d.day}-${h}`;
      const prev = obsMap.get(key);
      if (prev !== undefined && prev !== val) {
        const pair = `${obsSrc.get(key)} ↔ ${d.srcName ?? 'fail'}`;
        conflictPairs.set(pair, (conflictPairs.get(pair) || 0) + 1);
        return; // kekalkan bacaan pertama; pengguna diberi amaran
      }
      obsMap.set(key, val);
      obsSrc.set(key, d.srcName ?? 'fail');
      obsMapMDH.set(`${d.month}-${d.day}-${h}`, val);
    });
  });
  
  // Generate merged points for target year (12 months, 1 Jan - 31 Dec)
  const mergedPoints: TidePoint[] = [];
  let obsFilledCount = 0;
  let preFilledCount = 0;
  let zeroFilledCount = 0;
  let totalDaysInYear = 0;
  
  for (let m = 1; m <= 12; m++) {
    const numDays = new Date(targetYear, m, 0).getDate();
    totalDaysInYear += numDays;
    for (let d = 1; d <= numDays; d++) {
      for (let h = 0; h < 24; h++) {
        const key = `${targetYear}-${m}-${d}-${h}`;
        const mdhKey = `${m}-${d}-${h}`;
        
        // Get prediction (null if no prediction file was uploaded)
        let predVal: number | null = null;
        const mappedPred = preMap.get(key) ?? (allowPreMDH ? preMapMDH.get(mdhKey) : undefined);
        if (mappedPred !== undefined) {
          predVal = mappedPred;
          preFilledCount++;
        }
        
        // Get observation; jam/tarikh yang tiada dibiarkan kosong (null).
        // Eksport SHD tetap menulis 0 bagi jam kosong, tetapi graf & semakan tidak
        // melihat 0 cm palsu (punca "spike" dan "100% lengkap" yang salah).
        const rawObs = obsMap.get(key) ?? (allowObsMDH ? obsMapMDH.get(mdhKey) : undefined) ?? null;
        let val: number | null = rawObs;
        if (val === null || val === undefined || isNaN(val) || val === 0) {
          if (autoFillPredictions && predVal !== null) {
            val = predVal;
          } else {
            val = null;
            zeroFilledCount++;
          }
        } else {
          obsFilledCount++;
        }
        
        mergedPoints.push({
          y: targetYear,
          m: m,
          d: d,
          h: h,
          val: val,
          predVal: predVal,
          label: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`
        });
      }
    }
  }

  return {
    points: mergedPoints,
    obsFilledCount,
    preFilledCount,
    zeroFilledCount,
    totalDaysInYear,
    existingObsDatesCount: existingObsDates.size,
    conflictPairs,
    otherYearDays,
    allowObsMDH,
  };
}

/**
 * Validates raw SHD text against strict JUPEM / Hydrographic SHD specifications:
 * - 3-line or 1-line date header with valid Year (1800-3000), Month (1-12), Day (1-31)
 * - Exactly 24 hourly readings (00:00 to 23:00)
 * - Valid numeric readings without corruption
 * - Stated Daily Sum equals the sum of the 24 hourly readings
 * - Stated Daily Mean equals Stated Sum / 24
 */
export function validateShdFormat(text: string, existingPoints?: TidePoint[]): ShdFormatReport {
  const blocks = extractShdDayBlocks(text);

  const issues: ShdValidationIssue[] = [];
  const dayReports: ShdDayBlockReport[] = [];

  let compliantDaysCount = 0;
  let nonCompliantDaysCount = 0;
  let incompleteDaysCount = 0;
  let excessHoursDaysCount = 0;
  let sumMismatchDaysCount = 0;
  let meanMismatchDaysCount = 0;
  let missingHoursCount = 0;
  let totalHours = 0;

  if (blocks.length === 0) {
    if (existingPoints && existingPoints.length > 0) {
      return validateShdDataset(existingPoints);
    }

    return {
      isShdCompliant: false,
      totalDays: 0,
      totalHours: 0,
      compliantDaysCount: 0,
      nonCompliantDaysCount: 0,
      incompleteDaysCount: 0,
      excessHoursDaysCount: 0,
      sumMismatchDaysCount: 0,
      meanMismatchDaysCount: 0,
      missingHoursCount: 0,
      issues: [
        {
          id: 'no_shd_blocks',
          type: 'invalid_date',
          severity: 'error',
          dateString: 'N/A',
          year: 0,
          month: 0,
          day: 0,
          message: 'Fail/teks tidak mengikut struktur format SHD standard! Tiada blok data tarikh dan bacaan jam dikesan.',
          suggestedFix: 'Sila pastikan format SHD mengandungi Tahun, Bulan, Hari, 24 bacaan jam, Jumlah (Sum), dan Purata (Mean).'
        }
      ],
      dayReports: [],
      summaryMessage: 'Ralat: Format teks tidak mematuhi struktur fail SHD.'
    };
  }

  blocks.forEach((b, blockIdx) => {
    const dayIssues: ShdValidationIssue[] = [];
    const dateStr = `${String(b.day).padStart(2, '0')}/${String(b.month).padStart(2, '0')}/${b.year}`;

    // 1. Check Date validity
    const daysInMonth = new Date(b.year, b.month, 0).getDate();
    if (b.day > daysInMonth || b.day < 1) {
      const issue: ShdValidationIssue = {
        id: `inv_date_${blockIdx}`,
        type: 'invalid_date',
        severity: 'error',
        dateString: dateStr,
        year: b.year,
        month: b.month,
        day: b.day,
        lineIndex: b.startLine,
        message: `Tarikh tidak wujud: Hari ${b.day} dalam Bulan ${b.month}/${b.year} (Bulan ini hanya ada ${daysInMonth} hari).`,
        expected: `1 - ${daysInMonth}`,
        actual: b.day,
        suggestedFix: `Betulkan hari kepada julat 1 hingga ${daysInMonth}.`
      };
      dayIssues.push(issue);
      issues.push(issue);
    }

    // 2. Check 24 hours completeness
    const hoursFound = b.readings.length;
    totalHours += hoursFound;
    let missingInDay = 0;

    b.readings.forEach((v) => {
      if (v === null) {
        missingInDay++;
        missingHoursCount++;
      }
    });

    if (hoursFound < 24) {
      incompleteDaysCount++;
      missingHoursCount += (24 - hoursFound);
      const issue: ShdValidationIssue = {
        id: `incomp_hrs_${blockIdx}`,
        type: 'incomplete_hours',
        severity: 'error',
        dateString: dateStr,
        year: b.year,
        month: b.month,
        day: b.day,
        lineIndex: b.startLine,
        message: `Data Tak Cukup: Hari ${dateStr} hanya mempunyai ${hoursFound} jam bacaan berbanding 24 jam yang wajib dalam format SHD.`,
        expected: 24,
        actual: hoursFound,
        suggestedFix: 'Cukupkan baki jam kepada 24 jam dengan nilai 0 atau nilai interpolasi.'
      };
      dayIssues.push(issue);
      issues.push(issue);
    } else if (hoursFound > 24) {
      excessHoursDaysCount++;
      const issue: ShdValidationIssue = {
        id: `excess_hrs_${blockIdx}`,
        type: 'excess_hours',
        severity: 'error',
        dateString: dateStr,
        year: b.year,
        month: b.month,
        day: b.day,
        lineIndex: b.startLine,
        message: `Terlebih bacaan: Hari ${dateStr} mempunyai ${hoursFound} jam bacaan (format SHD menetapkan 24 jam sehari).`,
        expected: 24,
        actual: hoursFound
      };
      dayIssues.push(issue);
      issues.push(issue);
    }

    // 3. Stated Sum check
    const actualSum = b.readings.reduce<number>((acc, v) => acc + (v ?? 0), 0);
    // "0,0" pada hari yang ada jam kosong ialah penanda hari tak lengkap, bukan jumlah salah.
    const isIncompleteDayMarker = b.statedSum === 0 && missingInDay > 0;
    if (b.statedSum !== null) {
      if (b.statedSum !== actualSum && !isIncompleteDayMarker) {
        sumMismatchDaysCount++;
        const issue: ShdValidationIssue = {
          id: `sum_mismatch_${blockIdx}`,
          type: 'sum_mismatch',
          severity: 'error',
          dateString: dateStr,
          year: b.year,
          month: b.month,
          day: b.day,
          lineIndex: b.startLine + hoursFound,
          message: `Jumlah (Sum) tidak sepadan pada ${dateStr}! Fail: ${b.statedSum}, Nilai Sebenar (Hasil Tambah 24 Jam): ${actualSum}.`,
          expected: actualSum,
          actual: b.statedSum,
          suggestedFix: `Kemaskini nilai Sum kepada ${actualSum}.`
        };
        dayIssues.push(issue);
        issues.push(issue);
      }
    } else {
      const issue: ShdValidationIssue = {
        id: `sum_missing_${blockIdx}`,
        type: 'sum_mismatch',
        severity: 'warning',
        dateString: dateStr,
        year: b.year,
        month: b.month,
        day: b.day,
        message: `Baris Jumlah (Sum) harian tiada bagi ${dateStr}.`,
        expected: actualSum,
        suggestedFix: `Tambah baris Sum dengan nilai ${actualSum}.`
      };
      dayIssues.push(issue);
      issues.push(issue);
    }

    // 4. Stated Mean check
    const actualMean = Math.round((actualSum / 24) * 1000) / 1000;
    if (b.statedMean !== null) {
      const diff = Math.abs(b.statedMean - actualMean);
      if (diff > 0.05 && !isIncompleteDayMarker) {
        meanMismatchDaysCount++;
        const issue: ShdValidationIssue = {
          id: `mean_mismatch_${blockIdx}`,
          type: 'mean_mismatch',
          severity: 'error',
          dateString: dateStr,
          year: b.year,
          month: b.month,
          day: b.day,
          lineIndex: b.startLine + hoursFound + 1,
          message: `Purata (Mean) tidak sepadan pada ${dateStr}! Fail: ${b.statedMean.toFixed(3)}, Purata Sebenar (Sum/24): ${actualMean.toFixed(3)}.`,
          expected: actualMean,
          actual: b.statedMean,
          suggestedFix: `Kemaskini nilai Mean kepada ${actualMean.toFixed(3)}.`
        };
        dayIssues.push(issue);
        issues.push(issue);
      }
    } else {
      const issue: ShdValidationIssue = {
        id: `mean_missing_${blockIdx}`,
        type: 'mean_mismatch',
        severity: 'warning',
        dateString: dateStr,
        year: b.year,
        month: b.month,
        day: b.day,
        message: `Baris Purata (Mean) harian tiada bagi ${dateStr}.`,
        expected: actualMean,
        suggestedFix: `Tambah baris Mean dengan nilai ${actualMean.toFixed(3)}.`
      };
      dayIssues.push(issue);
      issues.push(issue);
    }

    const isDayCompliant = dayIssues.filter(iss => iss.severity === 'error').length === 0;
    if (isDayCompliant) {
      compliantDaysCount++;
    } else {
      nonCompliantDaysCount++;
    }

    dayReports.push({
      year: b.year,
      month: b.month,
      day: b.day,
      hoursFound,
      missingHours: missingInDay,
      actualSum,
      statedSum: b.statedSum,
      actualMean,
      statedMean: b.statedMean,
      isCompliant: isDayCompliant,
      issues: dayIssues
    });
  });

  const isShdCompliant = nonCompliantDaysCount === 0 && issues.filter(i => i.severity === 'error').length === 0;

  const summaryMessage = isShdCompliant
    ? `Semua ${blocks.length} hari menepati format SHD standard JUPEM sepenuhnya (24 jam, Sum, Mean tepat).`
    : `Dikesan ${issues.length} isu format SHD (${nonCompliantDaysCount} hari bermasalah / tak cukup).`;

  return {
    isShdCompliant,
    totalDays: blocks.length,
    totalHours,
    compliantDaysCount,
    nonCompliantDaysCount,
    incompleteDaysCount,
    excessHoursDaysCount,
    sumMismatchDaysCount,
    meanMismatchDaysCount,
    missingHoursCount,
    issues,
    dayReports,
    summaryMessage
  };
}

/**
 * Validates in-memory TidePoint dataset against SHD rules for a specific month and year.
 */
export function validateShdDataset(
  points: TidePoint[],
  selectedMonth?: number,
  selectedYear?: number | 'ALL'
): ShdFormatReport {
  const filtered = points.filter(p => {
    if (selectedMonth !== undefined && p.m !== selectedMonth) return false;
    if (selectedYear !== undefined && selectedYear !== 'ALL' && p.y !== selectedYear) return false;
    return true;
  });

  const dayMap = new Map<string, TidePoint[]>();
  filtered.forEach(p => {
    const key = `${p.y}-${p.m}-${p.d}`;
    if (!dayMap.has(key)) dayMap.set(key, []);
    dayMap.get(key)!.push(p);
  });

  const issues: ShdValidationIssue[] = [];
  const dayReports: ShdDayBlockReport[] = [];

  let compliantDaysCount = 0;
  let nonCompliantDaysCount = 0;
  let incompleteDaysCount = 0;
  let missingHoursCount = 0;
  let totalHours = 0;

  dayMap.forEach((dayPts, key) => {
    const [y, m, d] = key.split('-').map(Number);
    const dateStr = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    const dayIssues: ShdValidationIssue[] = [];

    const validReadings = dayPts.filter(p => p.val !== null);
    const missingInDay = dayPts.filter(p => p.val === null).length + Math.max(0, 24 - dayPts.length);
    totalHours += dayPts.length;
    missingHoursCount += missingInDay;

    if (dayPts.length < 24 || validReadings.length < 24) {
      incompleteDaysCount++;
      const issue: ShdValidationIssue = {
        id: `incomp_ds_${key}`,
        type: 'incomplete_hours',
        severity: 'error',
        dateString: dateStr,
        year: y,
        month: m,
        day: d,
        message: `Data Tak Cukup: Hari ${dateStr} hanya mempunyai ${validReadings.length} jam bacaan cerapan sah berbanding 24 jam format SHD.`,
        expected: 24,
        actual: validReadings.length,
        suggestedFix: 'Gunakan fungsi Cukupkan Data 24 Jam dengan Nilai 0 atau Interpolasi Pasang Surut.'
      };
      dayIssues.push(issue);
      issues.push(issue);
    }

    const actualSum = validReadings.reduce((acc, p) => acc + (p.val ?? 0), 0);
    const actualMean = Math.round((actualSum / 24) * 1000) / 1000;

    const isDayCompliant = dayIssues.filter(i => i.severity === 'error').length === 0;
    if (isDayCompliant) compliantDaysCount++;
    else nonCompliantDaysCount++;

    dayReports.push({
      year: y,
      month: m,
      day: d,
      hoursFound: validReadings.length,
      missingHours: missingInDay,
      actualSum,
      statedSum: actualSum,
      actualMean,
      statedMean: actualMean,
      isCompliant: isDayCompliant,
      issues: dayIssues
    });
  });

  const isShdCompliant = nonCompliantDaysCount === 0 && issues.filter(i => i.severity === 'error').length === 0;

  return {
    isShdCompliant,
    totalDays: dayMap.size,
    totalHours,
    compliantDaysCount,
    nonCompliantDaysCount,
    incompleteDaysCount,
    excessHoursDaysCount: 0,
    sumMismatchDaysCount: 0,
    meanMismatchDaysCount: 0,
    missingHoursCount,
    issues,
    dayReports,
    summaryMessage: isShdCompliant
      ? `Data ruang kerja mematuhi format SHD (24 jam lengkap bagi setiap hari).`
      : `Dikesan ${issues.length} isu data tak cukup bagi format SHD.`
  };
}

