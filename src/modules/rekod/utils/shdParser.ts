import type { DayTideRecord, MonthTideRecord, StationYearData, FrequencyBin, TidalLevelsData } from '../types/tide.ts';

export const JUPEM_STATION_NAMES: Record<string, string> = {
  '74061': 'PULAU LANGKAWI',
  '74066': 'PULAU PINANG',
  '74063': 'LUMUT',
  '74006': 'PELABUHAN KELANG',
  '74065': 'TANJUNG KELING',
  '74068': 'TANJUNG SEDILI',
  '74004': 'KOTA KINABALU',
  '74003': 'SANDAKAN',
  '74009': 'LAHAD DATU',
  '74010': 'LABUAN',
  '74011': 'PELABUHAN KLANG',
  '74021': 'PULAU TIOMAN',
  '74031': 'KUKUP',
  '74041': 'JOHOR BAHRU',
  '74051': 'CENDERING',
  '74071': 'LUMUT',
  '74081': 'TANJUNG KELING',
  '74091': 'TANJUNG SEDILI',
  '74101': 'PULAU PINANG',
  '74111': 'GETING',
  '74121': 'KERTEH',
  '75011': 'KOTA KINABALU',
  '75021': 'TAWAU',
  '75031': 'LABUAN',
  '75041': 'SANDAKAN',
  '75051': 'LAHAD DATU',
  '75061': 'KUDAT',
  '76011': 'BINTULU',
  '76021': 'MIRI',
  '76031': 'PENDING / KUCHING',
  '76041': 'SEJINGKAT',
};

export const MONTH_NAMES_MALAY = [
  'JANUARI',
  'FEBRUARI',
  'MAC',
  'APRIL',
  'MEI',
  'JUN',
  'JULAI',
  'OGOS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DISEMBER',
];

export const MONTH_NAMES_ENGLISH = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

/** Singkatan bulan dalam bahasa Inggeris untuk jadual & PDF (sebelum ini 'MAC' dan 'JULY'). */
export const MONTH_ABBR_PDF = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export interface RawDayParse {
  stationId: string;
  year: number;
  month: number;
  day: number;
  hours: number[];
  sum?: number;
  mean?: number;
}

/**
 * Parses raw SHD formatted text for multiple stations and years.
 * Can handle single station or multiple concatenated stations.
 */
export function parseShdMultiStation(
  rawText: string,
  overrideStationName?: string,
  overrideYear?: number
): StationYearData[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let currentStationId = '74061';
  let lineIdx = 0;

  const parsedDays: RawDayParse[] = [];

  while (lineIdx < lines.length) {
    const line = lines[lineIdx];

    // Check if line is a station ID header (e.g. 74061, 74011)
    if (/^\d{4,6}$/.test(line)) {
      currentStationId = line;
      lineIdx++;
      continue;
    }

    // Check if line is a date: YYYY,M,D or YYYY,MM,DD or YYYY-MM-DD
    const dateMatch = line.match(/^(\d{4})[,/-](\d{1,2})[,/-](\d{1,2})$/);
    if (dateMatch) {
      const year = parseInt(dateMatch[1], 10);
      const month = parseInt(dateMatch[2], 10);
      const day = parseInt(dateMatch[3], 10);

      lineIdx++;
      const hours: number[] = [];

      // Read 24 hourly values
      while (lineIdx < lines.length && hours.length < 24) {
        const hLine = lines[lineIdx].trim();

        // If next line is a station header or date header, stop reading hours
        if (/^\d{4,6}$/.test(hLine) || /^(\d{4})[,/-](\d{1,2})[,/-](\d{1,2})$/.test(hLine)) {
          break;
        }

        // Summary line check SUM,MEAN (e.g. "5558,231.583" or "0,0")
        if (hLine.includes(',') && hours.length >= 20) {
          const [sStr, mStr] = hLine.split(',');
          if (!isNaN(parseFloat(sStr)) && !isNaN(parseFloat(mStr))) {
            lineIdx++;
            break;
          }
        }

        const parts = hLine.split(/[\s,]+/).filter((p) => p.length > 0);
        for (const p of parts) {
          const val = parseFloat(p);
          if (!isNaN(val) && val >= 0 && val < 900) {
            hours.push(Math.round(val));
            if (hours.length === 24) break;
          }
        }

        lineIdx++;
      }

      // If next line is summary line, consume it
      if (lineIdx < lines.length) {
        const nextLine = lines[lineIdx];
        if (nextLine.includes(',') && !/^(\d{4})[,/-]/.test(nextLine)) {
          const [sStr, mStr] = nextLine.split(',');
          if (!isNaN(parseFloat(sStr)) && !isNaN(parseFloat(mStr))) {
            lineIdx++;
          }
        }
      }

      // Pad to 24 if incomplete
      while (hours.length < 24) {
        hours.push(0);
      }

      parsedDays.push({
        stationId: currentStationId,
        year,
        month,
        day,
        hours,
      });
    } else {
      lineIdx++;
    }
  }

  if (parsedDays.length === 0) {
    const fallbackId = currentStationId || '74061';
    const fallbackYear = overrideYear || 2022;
    return [createEmptyStation(fallbackId, overrideStationName || JUPEM_STATION_NAMES[fallbackId] || 'STESEN PASANG SURUT', fallbackYear)];
  }

  // Group parsed days by (stationId, year)
  const groupMap = new Map<string, RawDayParse[]>();
  for (const d of parsedDays) {
    const key = `${d.stationId}_${d.year}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, []);
    }
    groupMap.get(key)!.push(d);
  }

  const results: StationYearData[] = [];

  // Index all parsed days across years per station so consecutive days across year boundaries (e.g. Dec 31 -> Jan 1) are available
  const dayLookupByStation = new Map<string, Map<string, number[]>>();
  for (const d of parsedDays) {
    if (!dayLookupByStation.has(d.stationId)) {
      dayLookupByStation.set(d.stationId, new Map());
    }
    const utcDay = Math.floor(Date.UTC(d.year, d.month - 1, d.day) / 86400000);
    dayLookupByStation.get(d.stationId)!.set(String(utcDay), d.hours);
  }

  for (const [key, daysInGroup] of groupMap.entries()) {
    const [stnId, yearStr] = key.split('_');
    const targetYear = parseInt(yearStr, 10);
    const stnDayMap = dayLookupByStation.get(stnId);

    daysInGroup.sort((a, b) => {
      if (a.month !== b.month) return a.month - b.month;
      return a.day - b.day;
    });

    // Generate Extrema Detection across all hours using adjacent consecutive calendar days
    const processedDayRecords: DayTideRecord[] = [];
    for (let i = 0; i < daysInGroup.length; i++) {
      const cur = daysInGroup[i];
      const utcDay = Math.floor(Date.UTC(cur.year, cur.month - 1, cur.day) / 86400000);
      const prevHours = stnDayMap?.get(String(utcDay - 1));
      const nextHours = stnDayMap?.get(String(utcDay + 1));

      const { isHW, isLW } = detectExtremaForDay(cur.hours, prevHours, nextHours);

      const sum = cur.hours.reduce((acc, v) => acc + v, 0);
      const nonZeroCount = cur.hours.filter((v) => v > 0).length;
      const isValid = nonZeroCount >= 12;
      const mean = isValid ? Number((sum / 24).toFixed(1)) : null;

      processedDayRecords.push({
        year: cur.year,
        month: cur.month,
        day: cur.day,
        hours: cur.hours,
        isHW,
        isLW,
        sum,
        mean,
        isValid,
      });
    }

    // Group by month
    const months: Record<number, MonthTideRecord> = {};
    let validDaysTotal = 0;
    let allDaysTotal = 0;
    let minHeight: { value: number; date: string; hour: number } | null = null;
    let maxHeight: { value: number; date: string; hour: number } | null = null;

    for (let m = 1; m <= 12; m++) {
      const daysInMonth = new Date(targetYear, m, 0).getDate();
      const monthDays: DayTideRecord[] = [];

      for (let d = 1; d <= daysInMonth; d++) {
        allDaysTotal++;
        const match = processedDayRecords.find((rec) => rec.month === m && rec.day === d);

        if (match) {
          monthDays.push(match);
          if (match.isValid && match.mean !== null) {
            validDaysTotal++;
          }

          match.hours.forEach((val, h) => {
            if (val > 0) {
              const dateStr = `${targetYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              if (!minHeight || val < minHeight.value) {
                minHeight = { value: val, date: dateStr, hour: h };
              }
              if (!maxHeight || val > maxHeight.value) {
                maxHeight = { value: val, date: dateStr, hour: h };
              }
            }
          });
        } else {
          monthDays.push({
            year: targetYear,
            month: m,
            day: d,
            hours: new Array(24).fill(0),
            isHW: new Array(24).fill(false),
            isLW: new Array(24).fill(false),
            sum: 0,
            mean: null,
            isValid: false,
          });
        }
      }

      const validDays = monthDays.filter((d) => d.isValid && d.mean !== null);
      let mmsl: number | null = null;
      if (validDays.length > 0) {
        const totalHourlySum = validDays.reduce((acc, d) => acc + d.sum, 0);
        const totalHours = validDays.length * 24;
        mmsl = Number((totalHourlySum / totalHours).toFixed(2));
      }

      months[m] = {
        year: targetYear,
        month: m,
        days: monthDays,
        mmsl,
        validDaysCount: validDays.length,
        pageNumber: 20 + m,
      };
    }

    const validMonths = Object.values(months).filter((m) => m.mmsl !== null);
    let ymsl: number | null = null;
    if (validMonths.length > 0) {
      const sumMmsl = validMonths.reduce((acc, m) => acc + (m.mmsl || 0), 0);
      ymsl = Number((sumMmsl / validMonths.length).toFixed(1));
    }

    const stationName =
      overrideStationName ||
      JUPEM_STATION_NAMES[stnId] ||
      `STESEN PASANG SURUT ${stnId}`;

    results.push({
      stationKey: key,
      stationId: stnId,
      stationName,
      year: targetYear,
      months,
      ymsl,
      totalDays: allDaysTotal,
      validDays: validDaysTotal,
      minHeight,
      maxHeight,
    });
  }

  return results;
}

/**
 * Standard single-station wrapper for backward compatibility
 */
export function parseShdContent(
  rawText: string,
  overrideStationName?: string,
  overrideYear?: number
): StationYearData {
  const multi = parseShdMultiStation(rawText, overrideStationName, overrideYear);
  if (overrideYear) {
    const match = multi.find((s) => s.year === overrideYear);
    if (match) return match;
  }
  if (multi.length > 0) {
    return multi.reduce((prev, curr) => (curr.validDays > prev.validDays ? curr : prev), multi[0]);
  }
  return createEmptyStation('74061', overrideStationName || 'PULAU LANGKAWI', overrideYear || 2022);
}

export function createEmptyStation(stationId: string, stationName: string, year: number): StationYearData {
  const months: Record<number, MonthTideRecord> = {};
  for (let m = 1; m <= 12; m++) {
    const daysInMonth = new Date(year, m, 0).getDate();
    const days: DayTideRecord[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      days.push({
        year,
        month: m,
        day: d,
        hours: new Array(24).fill(0),
        isHW: new Array(24).fill(false),
        isLW: new Array(24).fill(false),
        sum: 0,
        mean: null,
        isValid: false,
      });
    }
    months[m] = {
      year,
      month: m,
      days,
      mmsl: null,
      validDaysCount: 0,
      pageNumber: 20 + m,
    };
  }

  return {
    stationKey: `${stationId}_${year}`,
    stationId,
    stationName,
    year,
    months,
    ymsl: null,
    totalDays: 365,
    validDays: 0,
    minHeight: null,
    maxHeight: null,
  };
}

/**
 * Detects local High Water (HW) and Low Water (LW) in a 24-hour sequence,
 * using adjacent hours from prevDay and nextDay for continuous boundary detection.
 */
export function detectExtremaForDay(
  hours: number[],
  prevHours?: number[],
  nextHours?: number[]
): { isHW: boolean[]; isLW: boolean[] } {
  const isHW = new Array(24).fill(false);
  const isLW = new Array(24).fill(false);

  // Build extended array: prevDay last 6 hours, current 24 hours, nextDay first 6 hours
  const extended: { val: number; origHour: number }[] = [];

  if (prevHours && prevHours.length === 24 && prevHours.some((v) => v > 0)) {
    for (let h = 18; h < 24; h++) {
      extended.push({ val: prevHours[h], origHour: -1 });
    }
  }

  const offsetInExtended = extended.length;
  for (let h = 0; h < 24; h++) {
    extended.push({ val: hours[h], origHour: h });
  }

  if (nextHours && nextHours.length === 24 && nextHours.some((v) => v > 0)) {
    for (let h = 0; h < 6; h++) {
      extended.push({ val: nextHours[h], origHour: -1 });
    }
  }

  // For each hour in current day
  for (let h = 0; h < 24; h++) {
    const idx = offsetInExtended + h;
    const curVal = extended[idx].val;

    if (curVal <= 0) continue; // missing / zero value

    // Look backward for first value != curVal
    let leftVal: number | null = null;
    for (let left = idx - 1; left >= 0; left--) {
      if (extended[left].val > 0 && extended[left].val !== curVal) {
        leftVal = extended[left].val;
        break;
      }
    }

    // Look forward for first value != curVal
    let rightVal: number | null = null;
    for (let right = idx + 1; right < extended.length; right++) {
      if (extended[right].val > 0 && extended[right].val !== curVal) {
        rightVal = extended[right].val;
        break;
      }
    }

    if (leftVal !== null && rightVal !== null) {
      if (curVal > leftVal && curVal > rightVal) {
        isHW[h] = true;
      } else if (curVal < leftVal && curVal < rightVal) {
        isLW[h] = true;
      }
    }
  }

  return { isHW, isLW };
}

/**
 * Computes 10 cm class frequency distribution of hourly tidal heights
 * matching JUPEM Section II "Taburan Frekuensi Ketinggian Pasang Surut Setiap Jam".
 */
export function computeFrequencyDistribution(station: StationYearData): FrequencyBin[] {
  const counts = new Map<number, number>();
  let total = 0;

  for (let m = 1; m <= 12; m++) {
    const mRec = station.months[m];
    if (!mRec) continue;
    for (const d of mRec.days) {
      for (const v of d.hours) {
        if (v > 0) {
          const bin = Math.floor(v / 10) * 10;
          counts.set(bin, (counts.get(bin) || 0) + 1);
          total++;
        }
      }
    }
  }

  if (total === 0) return [];

  const sortedBins = Array.from(counts.keys()).sort((a, b) => b - a);
  const result: FrequencyBin[] = [];
  let cumulative = 0;

  for (const binCm of sortedBins) {
    const count = counts.get(binCm) || 0;
    const percent = (count * 100) / total;
    cumulative += percent;
    const asterisks = Math.max(1, Math.round(percent / 0.25));
    result.push({
      binCm,
      count,
      percent: Number(percent.toFixed(1)),
      cumulativePercent: Number(Math.min(100, cumulative).toFixed(1)),
      asterisks,
    });
  }

  return result;
}

/**
 * Resolves or computes standard hydrographic tidal levels (in meters above Zero of Tide Gauge)
 * from JUPEM metadata, harmonic constants, and observed extrema.
 */
export function computeTidalLevels(station: StationYearData): TidalLevelsData {
  if (station.metadata?.tidalLevels) {
    return station.metadata.tidalLevels;
  }

  const mslM = station.ymsl !== null ? Number((station.ymsl / 100).toFixed(3)) : 2.5;
  const ehwM = station.maxHeight ? Number((station.maxHeight.value / 100).toFixed(3)) : undefined;
  const elwM = station.minHeight ? Number((station.minHeight.value / 100).toFixed(3)) : undefined;
  const ehwNote = station.maxHeight ? station.maxHeight.date.slice(0, 7) : undefined;
  const elwNote = station.minHeight ? station.minHeight.date.slice(0, 7) : undefined;

  const consts = station.metadata?.harmonicConstants || [];
  const getH = (sym: string) => (consts.find((c) => c.symbol === sym)?.h || 0) / 100;
  const m2 = getH('M2');
  const s2 = getH('S2');
  const k1 = getH('K1');
  const o1 = getH('O1');

  const formFactor = m2 + s2 > 0 ? (k1 + o1) / (m2 + s2) : 0;
  const isDiurnalOrMixed = formFactor >= 0.35;

  const lev = station.metadata?.levelling;
  const benchMarkNo = lev?.benchMarkLabel;
  const benchMarkHeightM = lev?.benchMarkHeightM;

  if (m2 > 0) {
    const mhwsM = Number((mslM + m2 + s2).toFixed(3));
    const mhwnM = Number((mslM + Math.abs(m2 - s2)).toFixed(3));
    const mlwnM = Number((mslM - Math.abs(m2 - s2)).toFixed(3));
    const mlwsM = Number((mslM - m2 - s2).toFixed(3));
    const mhhwM = Number((mslM + m2 + s2 + k1 + o1).toFixed(3));
    const mhwM = Number((mslM + m2 + k1).toFixed(3));
    const mlwM = Number((mslM - m2 - k1).toFixed(3));
    const mllwM = Number((mslM - m2 - s2 - k1 - o1).toFixed(3));
    const chartDatumM = Number(Math.max(0, (isDiurnalOrMixed ? mllwM : mlwsM) - 0.5).toFixed(3));

    return {
      benchMarkNo,
      benchMarkHeightM,
      ehwM,
      ehwNote,
      mhwsM,
      mhwnM,
      mhhwM,
      mhwM,
      mslM,
      datumCode: station.metadata?.region === 'Sabah' || station.metadata?.region === 'WP Labuan' ? 'DTGSM' : 'LSD',
      mlwnM,
      mlwsM,
      mlwM,
      mllwM,
      elwM,
      elwNote,
      chartDatumM,
      isDiurnalOrMixed,
    };
  }

  return {
    benchMarkNo,
    benchMarkHeightM,
    ehwM,
    ehwNote,
    mslM,
    elwM,
    elwNote,
    isDiurnalOrMixed: false,
  };
}

