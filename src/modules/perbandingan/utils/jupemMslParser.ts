import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import {
  StationMslData,
  MonthData,
  MONTH_CODES,
  MONTH_NAMES_MY,
} from '../data/defaultJupemMslData';
import { TidePoint } from '../types';
import { parseJupemVerticalFile } from './tideParser';

/**
 * Converts hourly TidePoint[] (in cm) into official JUPEM Monthly & Annual MSL StationMslData (in meters).
 * Follows JUPEM / NHC standard:
 * - Missing days >= 10 -> unobtainable ('-', value = null, broken line)
 * - Missing days 1..9  -> partial ('isMissingLessThan10' = true, open white circle marker)
 * - Missing days == 0  -> complete (solid black circle marker)
 * - Annual Mean is computed if < 3 months are unobtainable and >= 6 valid months exist.
 */
export function convertHourlyPointsToStationMsl(
  points: TidePoint[],
  stationName: string,
  targetYear?: number
): StationMslData {
  // Determine year from points if not provided
  const yearCounts: Record<number, number> = {};
  points.forEach((p) => {
    if (p.val !== null) {
      yearCounts[p.y] = (yearCounts[p.y] || 0) + 1;
    }
  });
  const detectedYears = Object.keys(yearCounts).map(Number);
  const year =
    targetYear ||
    (detectedYears.length > 0
      ? detectedYears.sort((a, b) => yearCounts[b] - yearCounts[a])[0]
      : points[0]?.y || 2026);

  const yearPoints = points.filter((p) => p.y === year);
  const sourcePoints = yearPoints.length > 0 ? yearPoints : points;

  const months: MonthData[] = MONTH_CODES.map((code, mIdx) => {
    const mNum = mIdx + 1;
    const totalDays = new Date(year, mNum, 0).getDate();
    const mPoints = sourcePoints.filter((p) => p.m === mNum);

    // Group readings by day
    const dayMap = new Map<number, number[]>();
    mPoints.forEach((p) => {
      if (p.val !== null && !isNaN(p.val) && p.val < 999 && p.val > -999) {
        if (!dayMap.has(p.d)) dayMap.set(p.d, []);
        dayMap.get(p.d)!.push(p.val);
      }
    });

    let validDaysCount = 0;
    const validHourlyValues: number[] = [];

    for (let d = 1; d <= totalDays; d++) {
      const hrs = dayMap.get(d) || [];
      // Check if the day has real readings (not empty and not 0 placeholder)
      const nonZeroHrs = hrs.filter((v) => v !== 0);
      if (nonZeroHrs.length >= 12) {
        validDaysCount++;
        validHourlyValues.push(...nonZeroHrs);
      }
    }

    const missingDays = Math.max(0, totalDays - validDaysCount);
    const rawMeanMeter =
      validHourlyValues.length > 0
        ? Number(
            (
              validHourlyValues.reduce((acc, v) => acc + v, 0) /
              validHourlyValues.length /
              100
            ).toFixed(3)
          )
        : 0;

    const isUnobtainable = missingDays >= 10 || validDaysCount === 0;
    const isMissingLessThan10 = !isUnobtainable && missingDays > 0 && missingDays < 10;

    return {
      monthIndex: mIdx,
      monthCode: code,
      monthName: MONTH_NAMES_MY[mIdx],
      value: isUnobtainable ? null : rawMeanMeter,
      rawMeanMeter,
      totalDays,
      validDays: validDaysCount,
      missingDays,
      isMissingLessThan10,
      isUnobtainable,
    };
  });

  const validMonthValues = months
    .filter((m) => !m.isUnobtainable && m.value !== null)
    .map((m) => m.value as number);
  const unobtainableCount = months.filter((m) => m.isUnobtainable).length;

  const yearlyMean =
    unobtainableCount === 0 && validMonthValues.length === 12
      ? Number(
          (
            validMonthValues.reduce((a, b) => a + b, 0) / validMonthValues.length
          ).toFixed(3)
        )
      : unobtainableCount <= 2 && validMonthValues.length >= 10
      ? Number(
          (
            validMonthValues.reduce((a, b) => a + b, 0) / validMonthValues.length
          ).toFixed(3)
        )
      : null;

  // Auto-calculate clean Y-axis scale
  let yMin = 2.0;
  let yMax = 2.6;
  const yStep = 0.2;
  if (validMonthValues.length > 0) {
    const minV = Math.min(...validMonthValues);
    const maxV = Math.max(...validMonthValues);
    yMin = Number((Math.floor(minV / yStep) * yStep - yStep).toFixed(2));
    yMax = Number((Math.ceil(maxV / yStep) * yStep + yStep).toFixed(2));
    if (yMax - yMin < 0.4) {
      yMax = Number((yMin + 0.6).toFixed(2));
    }
  }

  return {
    id: `stn-${stationName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${year}`,
    name: stationName.toUpperCase(),
    year,
    yearlyMean,
    yMin,
    yMax,
    yStep,
    months,
  };
}

/**
 * Parses JUPEM CSV, vertical 12-month text, 1-row summary, or raw JUPEM vertical hourly file into StationMslData[].
 */
export function parseJupemCsvOrText(
  rawText: string,
  fallbackYear: number = 2023
): { stations: StationMslData[]; detectedYear: number } {
  const text = rawText.trim();
  if (!text) return { stations: [], detectedYear: fallbackYear };

  // 0. Check if this is a raw JUPEM vertical hourly file (.OBS / .SH / .txt with 24 hourly values per day)
  const verticalDays = parseJupemVerticalFile(text);
  if (verticalDays.length > 0) {
    const points: TidePoint[] = [];
    verticalDays.forEach((d) => {
      d.readings.forEach((val, h) => {
        points.push({
          y: d.year,
          m: d.month,
          d: d.day,
          h,
          val,
          predVal: null,
          label: `${String(d.day).padStart(2, '0')}/${String(d.month).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`,
        });
      });
    });
    const stn = convertHourlyPointsToStationMsl(points, 'STESEN CERAPAN', verticalDays[0].year);
    return { stations: [stn], detectedYear: stn.year };
  }

  let detectedYear = fallbackYear;
  const yearMatch = text.match(/(?:TAHUN|YEAR)\s*[:=/]?\s*(\d{4})/i);
  if (yearMatch) {
    detectedYear = parseInt(yearMatch[1], 10);
  }

  let headerStationName = 'STESEN JUPEM';
  const stnMatch = text.match(/(?:STESEN|STATION)\s*(?:\/\s*STATION)?\s*[:=]?\s*"?([^"\n\r]+)"?/i);
  if (stnMatch && !stnMatch[1].toUpperCase().includes('JAN')) {
    headerStationName = stnMatch[1].trim().toUpperCase();
  }

  // 1. Check if text contains "# PERINCIAN STATISTIK BULANAN" breakdown section
  const breakdownMap = new Map<
    number,
    { totalDays: number; validDays: number; missingDays: number; rawMean: number; status: string }
  >();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    // Match breakdown rows like: 1,"JAN","Januari / January",31,31,0,2.248,"2.248","complete"
    const m = line.match(
      /^(\d{1,2})\s*,\s*"?[A-Z]+"?\s*,\s*"?[^,"]+"?\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([-\d.]+)\s*,\s*"?([^,"]+)"?\s*,\s*"?([a-zA-Z_]+)"?/
    );
    if (m) {
      const mNum = parseInt(m[1], 10);
      if (mNum >= 1 && mNum <= 12) {
        breakdownMap.set(mNum - 1, {
          totalDays: parseInt(m[2], 10),
          validDays: parseInt(m[3], 10),
          missingDays: parseInt(m[4], 10),
          rawMean: parseFloat(m[5]) || 0,
          status: m[7].toLowerCase(),
        });
      }
    }
  }

  // 2. Check for 12-Month Vertical Key-Value format (e.g. JAN: 2.248)
  const monthKvRegex = /^(JAN|FEB|MAC|MAR|APR|MEI|MAY|JUN|JUL|OGOS|OGO|AUG|SEP|OKT|OCT|NOV|DIS|DEC)\s*[:=,\t]\s*([-\d.]+|\(\d+\.\d+\))/i;
  const kvMatches: Record<number, string> = {};
  let kvCount = 0;

  const monthAliasMap: Record<string, number> = {
    JAN: 0,
    FEB: 1,
    MAC: 2,
    MAR: 2,
    APR: 3,
    MEI: 4,
    MAY: 4,
    JUN: 5,
    JUL: 6,
    OGOS: 7,
    OGO: 7,
    AUG: 7,
    SEP: 8,
    OKT: 9,
    OCT: 9,
    NOV: 10,
    DIS: 11,
    DEC: 11,
  };

  for (const line of lines) {
    const match = line.match(monthKvRegex);
    if (match) {
      const mIdx = monthAliasMap[match[1].toUpperCase()];
      if (mIdx !== undefined) {
        kvMatches[mIdx] = match[2].trim();
        kvCount++;
      }
    }
  }

  if (kvCount >= 6 && breakdownMap.size === 0) {
    const months: MonthData[] = MONTH_CODES.map((code, idx) => {
      const rawToken = kvMatches[idx] ?? '-';
      const isBracketed = rawToken.startsWith('(') && rawToken.endsWith(')');
      const cleaned = rawToken.replace(/[()]/g, '').trim();
      const numVal = cleaned === '-' || cleaned === '' ? null : parseFloat(cleaned);
      const isUnobtainable = numVal === null || isNaN(numVal);

      return {
        monthIndex: idx,
        monthCode: code,
        monthName: MONTH_NAMES_MY[idx],
        value: isUnobtainable ? null : numVal,
        rawMeanMeter: isUnobtainable ? 0 : numVal,
        totalDays: 30,
        validDays: isUnobtainable ? 0 : isBracketed ? 25 : 30,
        missingDays: isUnobtainable ? 15 : isBracketed ? 5 : 0,
        isMissingLessThan10: isBracketed,
        isUnobtainable,
      };
    });

    const validVals = months.filter((m) => !m.isUnobtainable && m.value !== null).map((m) => m.value as number);
    const unobtainableCount = months.filter((m) => m.isUnobtainable).length;
    const yearlyMean =
      unobtainableCount <= 2 && validVals.length >= 10
        ? Number((validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(3))
        : null;

    let yMin = 2.0;
    let yMax = 2.6;
    if (validVals.length > 0) {
      yMin = Number((Math.floor(Math.min(...validVals) / 0.2) * 0.2 - 0.2).toFixed(2));
      yMax = Number((Math.ceil(Math.max(...validVals) / 0.2) * 0.2 + 0.2).toFixed(2));
    }

    return {
      stations: [
        {
          id: `stn-kv-${Date.now()}`,
          name: headerStationName,
          year: detectedYear,
          yearlyMean,
          yMin,
          yMax,
          yStep: 0.2,
          months,
        },
      ],
      detectedYear,
    };
  }

  // 3. Parse CSV / row-based stations
  const stations: StationMslData[] = [];
  const parsedCsv = Papa.parse<string[]>(text, { skipEmptyLines: true });

  for (const row of parsedCsv.data) {
    const cells = row.map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cells.length < 12) continue;

    // Skip comment lines or header lines
    if (cells[0].startsWith('#')) continue;
    const upperFirst = cells[0].toUpperCase();
    if (
      upperFirst.includes('STESEN') ||
      upperFirst.includes('STATION') ||
      upperFirst === 'BULAN' ||
      upperFirst === 'MONTH'
    ) {
      continue;
    }

    // Check if row is a breakdown row (starts with 1..12 and second cell is month code)
    if (/^\d{1,2}$/.test(cells[0]) && MONTH_CODES.includes(cells[1]?.toUpperCase())) {
      continue;
    }

    // Determine if cells[0] is station name or first month value
    let stnName = headerStationName;
    let startIdx = 0;

    const firstAsNum = parseFloat(cells[0].replace(/[()]/g, ''));
    if (isNaN(firstAsNum) && cells[0] !== '-') {
      stnName = cells[0].toUpperCase();
      startIdx = 1;
    }

    if (cells.length - startIdx < 12) continue;

    const monthTokens = cells.slice(startIdx, startIdx + 12);
    const meanToken = cells[startIdx + 12];

    const months: MonthData[] = MONTH_CODES.map((code, idx) => {
      const token = (monthTokens[idx] ?? '-').trim();
      const isBracketed = token.startsWith('(') && token.endsWith(')');
      const cleanToken = token.replace(/[()*]/g, '').trim();
      const parsedVal = cleanToken === '-' || cleanToken === '' ? null : parseFloat(cleanToken);
      const isUnobtainable = parsedVal === null || isNaN(parsedVal);

      const bd = breakdownMap.get(idx);
      const missingDays = bd
        ? bd.missingDays
        : isUnobtainable
        ? 15
        : isBracketed
        ? 5
        : 0;
      const isPartial = bd
        ? !isUnobtainable && bd.missingDays > 0 && bd.missingDays < 10
        : isBracketed;

      return {
        monthIndex: idx,
        monthCode: code,
        monthName: MONTH_NAMES_MY[idx],
        value: isUnobtainable ? null : parsedVal,
        rawMeanMeter: bd ? bd.rawMean : parsedVal ?? 0,
        totalDays: bd ? bd.totalDays : 30,
        validDays: bd ? bd.validDays : isUnobtainable ? 0 : 30 - missingDays,
        missingDays,
        isMissingLessThan10: isPartial,
        isUnobtainable,
      };
    });

    const validVals = months.filter((m) => !m.isUnobtainable && m.value !== null).map((m) => m.value as number);
    let yearlyMean: number | null = null;
    if (meanToken !== undefined && meanToken.trim() !== '-' && meanToken.trim() !== '') {
      const parsedMean = parseFloat(meanToken.replace(/[()]/g, ''));
      if (!isNaN(parsedMean)) yearlyMean = parsedMean;
    } else {
      const missingMonths = months.filter((m) => m.isUnobtainable).length;
      if (missingMonths <= 2 && validVals.length >= 10) {
        yearlyMean = Number((validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(3));
      }
    }

    let yMin = 2.0;
    let yMax = 2.6;
    if (validVals.length > 0) {
      yMin = Number((Math.floor(Math.min(...validVals) / 0.2) * 0.2 - 0.2).toFixed(2));
      yMax = Number((Math.ceil(Math.max(...validVals) / 0.2) * 0.2 + 0.2).toFixed(2));
      if (yMax - yMin < 0.4) yMax = Number((yMin + 0.6).toFixed(2));
    }

    stations.push({
      id: `stn-${stations.length}-${Date.now()}`,
      name: stnName,
      year: detectedYear,
      yearlyMean,
      yMin,
      yMax,
      yStep: 0.2,
      months,
    });
  }

  return { stations, detectedYear };
}

/**
 * Parses an Excel (.xlsx / .xls) file buffer into StationMslData[].
 */
export function parseExcelFile(
  buffer: ArrayBuffer,
  fallbackYear: number = 2023
): { stations: StationMslData[]; detectedYear: number } {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const csvText = XLSX.utils.sheet_to_csv(worksheet);
  return parseJupemCsvOrText(csvText, fallbackYear);
}

/**
 * Exports StationMslData[] into the official JUPEM MSL CSV format with detailed monthly breakdown.
 */
export function exportStationsToJupemCsv(stations: StationMslData[], year: number): string {
  const lines: string[] = [];
  const primaryStation = stations[0];

  lines.push(`# ARAS LAUT MIN BULANAN DAN TAHUNAN (MONTHLY AND ANNUAL MEAN SEA LEVELS)`);
  if (stations.length === 1 && primaryStation) {
    lines.push(`# STESEN / STATION: "${primaryStation.name}"`);
  }
  lines.push(`# TAHUN / YEAR: ${year}`);
  lines.push(`# UNIT: METER (METRES)`);
  lines.push(`# PIAWAIAN / STANDARD: JUPEM / PUSAT HIDROGRAFI NEGARA (NHC)`);
  lines.push('');
  lines.push(`Stesen / Station,JAN,FEB,MAC,APR,MEI,JUN,JUL,OGOS,SEP,OKT,NOV,DIS,MIN TAHUNAN`);

  stations.forEach((stn) => {
    const mTokens = stn.months.map((m) => {
      if (m.isUnobtainable || m.value === null) return `"-"`;
      const formatted = m.value.toFixed(3);
      return m.isMissingLessThan10 ? `"(${formatted})"` : `"${formatted}"`;
    });
    const yrMeanStr = stn.yearlyMean !== null ? `"${stn.yearlyMean.toFixed(3)}"` : `"-"`;
    lines.push(`"${stn.name}",${mTokens.join(',')},${yrMeanStr}`);
  });

  if (primaryStation) {
    lines.push('');
    lines.push(`# PERINCIAN STATISTIK BULANAN / DETAILED MONTHLY BREAKDOWN (${primaryStation.name})`);
    lines.push(
      `Bulan,Kod_Bulan,Nama_Bulan,Jumlah_Hari,Hari_Cerapan_Sah,Hari_Hilang,Purata_MSL_Meter,Nilai_Format_JUPEM,Status_Piawaian`
    );

    const daysInMonths = [31, year % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    primaryStation.months.forEach((m, idx) => {
      const totalD = m.totalDays ?? daysInMonths[idx];
      const missingD = m.missingDays ?? (m.isUnobtainable ? totalD : 0);
      const validD = m.validDays ?? Math.max(0, totalD - missingD);
      const rawMean = m.rawMeanMeter !== undefined ? m.rawMeanMeter : m.value ?? 0;
      const jupemVal = m.isUnobtainable || m.value === null ? '-' : m.value.toFixed(3);
      const status = m.isUnobtainable
        ? 'unobtainable'
        : m.isMissingLessThan10
        ? 'partial_lt10'
        : 'complete';

      lines.push(
        `${idx + 1},"${m.monthCode}","${m.monthName}",${totalD},${validD},${missingD},${rawMean.toFixed(3)},"${jupemVal}","${status}"`
      );
    });
  }

  return lines.join('\n');
}

/**
 * Formats a StationMslData into 12-Month Vertical Text format.
 */
export function formatStationToVerticalMslText(stn: StationMslData): string {
  const lines = [
    `STESEN: ${stn.name}`,
    `TAHUN: ${stn.year}`,
    ...stn.months.map(
      (m) => `${m.monthCode}: ${m.isUnobtainable || m.value === null ? '-' : m.value.toFixed(3)}`
    ),
    `MIN TAHUNAN: ${stn.yearlyMean !== null ? stn.yearlyMean.toFixed(3) : '-'}`,
  ];
  return lines.join('\n');
}

/**
 * Formats hourly TidePoint[] into a 24-Hour Horizontal Matrix CSV (Date + Hour 00:00..23:00).
 */
export function convertPointsToHorizontal24hCsv(
  points: TidePoint[],
  stationName: string,
  unit: 'cm' | 'm' = 'cm'
): string {
  const dayGroups = new Map<string, { y: number; m: number; d: number; hrs: (number | null)[] }>();
  points.forEach((p) => {
    const key = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
    if (!dayGroups.has(key)) {
      dayGroups.set(key, { y: p.y, m: p.m, d: p.d, hrs: Array(24).fill(null) });
    }
    if (p.h >= 0 && p.h < 24) {
      dayGroups.get(key)!.hrs[p.h] = p.val;
    }
  });

  const hoursHeader = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`).join(',');
  const lines: string[] = [
    `# JADUAL CERAPAN PASANG SURUT 24-JAM MELINTANG - STESEN: ${stationName.toUpperCase()} (UNIT: ${unit.toUpperCase()})`,
    `Tarikh,Tahun,Bulan,Hari,${hoursHeader},Purata_Harian_${unit}`,
  ];

  Array.from(dayGroups.values()).forEach((row) => {
    const dateStr = `${row.y}-${String(row.m).padStart(2, '0')}-${String(row.d).padStart(2, '0')}`;
    const validVals: number[] = [];
    const hrCells = row.hrs.map((v) => {
      if (v === null || isNaN(v)) return '-';
      validVals.push(v);
      return unit === 'm' ? (v / 100).toFixed(3) : String(Math.round(v));
    });
    const dailyMean =
      validVals.length > 0
        ? unit === 'm'
          ? (validVals.reduce((a, b) => a + b, 0) / validVals.length / 100).toFixed(3)
          : (validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(1)
        : '-';
    lines.push(`${dateStr},${row.y},${row.m},${row.d},${hrCells.join(',')},${dailyMean}`);
  });

  return lines.join('\n');
}

/**
 * Formats hourly TidePoint[] into a Time-Series CSV.
 */
export function convertPointsToTimeSeriesCsv(
  points: TidePoint[],
  stationName: string
): string {
  const lines: string[] = [
    `# SIRI MASA HIDROGRAFI PASANG SURUT - STESEN: ${stationName.toUpperCase()}`,
    `Timestamp,Tahun,Bulan,Hari,Jam,Cerapan_cm,Cerapan_m,Ramalan_cm,Ramalan_m,Sisihan_cm`,
  ];

  points.forEach((p) => {
    const ts = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')} ${String(p.h).padStart(2, '0')}:00`;
    const obsCm = p.val !== null ? String(p.val) : '';
    const obsM = p.val !== null ? (p.val / 100).toFixed(3) : '';
    const predCm = p.predVal !== null ? String(p.predVal) : '';
    const predM = p.predVal !== null ? (p.predVal / 100).toFixed(3) : '';
    const diffCm = p.val !== null && p.predVal !== null ? String(p.val - p.predVal) : '';
    lines.push(`${ts},${p.y},${p.m},${p.d},${p.h},${obsCm},${obsM},${predCm},${predM},${diffCm}`);
  });

  return lines.join('\n');
}

/**
 * Downloads converted data as an Excel (.xlsx) workbook.
 */
export function downloadConvertedExcel(
  points: TidePoint[],
  stationMsl: StationMslData,
  filename: string
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: JUPEM MSL Summary & Breakdown
  const mslRows: any[][] = [
    ['LAPORAN ARAS LAUT MIN BULANAN DAN TAHUNAN (JUPEM / NHC)'],
    ['Stesen', stationMsl.name, 'Tahun', stationMsl.year, 'Unit', 'Meter (m)'],
    [],
    ['Bulan', 'Kod Bulan', 'Nama Bulan', 'Jumlah Hari', 'Hari Cerapan Sah', 'Hari Hilang', 'Purata MSL (m)', 'Nilai Format JUPEM', 'Status Piawaian'],
  ];

  stationMsl.months.forEach((m, idx) => {
    mslRows.push([
      idx + 1,
      m.monthCode,
      m.monthName,
      m.totalDays ?? 30,
      m.validDays ?? 30,
      m.missingDays,
      m.rawMeanMeter !== undefined ? Number(m.rawMeanMeter.toFixed(3)) : m.value ?? 0,
      m.isUnobtainable || m.value === null ? '-' : m.value.toFixed(3),
      m.isUnobtainable ? 'unobtainable' : m.isMissingLessThan10 ? 'partial (<10 days missing)' : 'complete',
    ]);
  });

  mslRows.push([]);
  mslRows.push(['MIN TAHUNAN (m)', stationMsl.yearlyMean !== null ? stationMsl.yearlyMean.toFixed(3) : '-']);

  const wsMsl = XLSX.utils.aoa_to_sheet(mslRows);
  XLSX.utils.book_append_sheet(wb, wsMsl, 'JUPEM_MSL_Bulanan');

  // Sheet 2: 24-Hour Horizontal Matrix (cm & m)
  const dayGroups = new Map<string, { y: number; m: number; d: number; hrs: (number | null)[] }>();
  points.forEach((p) => {
    const key = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
    if (!dayGroups.has(key)) {
      dayGroups.set(key, { y: p.y, m: p.m, d: p.d, hrs: Array(24).fill(null) });
    }
    if (p.h >= 0 && p.h < 24) {
      dayGroups.get(key)!.hrs[p.h] = p.val;
    }
  });

  const matrixHeader = [
    'Tarikh',
    'Tahun',
    'Bulan',
    'Hari',
    ...Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`),
    'Purata (cm)',
    'Purata (m)',
  ];
  const matrixRows: any[][] = [matrixHeader];

  Array.from(dayGroups.values()).forEach((row) => {
    const dateStr = `${row.y}-${String(row.m).padStart(2, '0')}-${String(row.d).padStart(2, '0')}`;
    const validVals = row.hrs.filter((v): v is number => v !== null && !isNaN(v));
    const avgCm = validVals.length > 0 ? Number((validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(1)) : '-';
    const avgM = validVals.length > 0 ? Number((validVals.reduce((a, b) => a + b, 0) / validVals.length / 100).toFixed(3)) : '-';
    matrixRows.push([
      dateStr,
      row.y,
      row.m,
      row.d,
      ...row.hrs.map((v) => (v !== null ? v : '-')),
      avgCm,
      avgM,
    ]);
  });

  const wsMatrix = XLSX.utils.aoa_to_sheet(matrixRows);
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'Jadual_24Jam_Cerapan');

  XLSX.writeFile(wb, filename);
}
