/**
 * SHD Tide File Parser & Oceanographic Level Computations
 * Standard format used by JUPEM and tidal observation stations in Malaysia.
 */

import type { DayRecord, MonthSummary, ParsedShdResult, YearDataset } from '../types/tide.ts';
import { getStationName, MALAY_MONTH_NAMES, ENGLISH_MONTH_NAMES } from './tideStations.ts';

export interface ParserOptions {
  customStationName?: string;
  missingDayThreshold?: number; // days below which month is marked incomplete (default: 25)
  zeroAsMissing?: boolean; // treat 0 as missing sensor reading (default: true)
}

export function parseShdContent(rawContent: string, options: ParserOptions = {}): ParsedShdResult {
  const missingThreshold = options.missingDayThreshold ?? 25;
  const zeroAsMissing = options.zeroAsMissing ?? true;

  const lines = rawContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Fail SHD kosong atau tiada kandungan yang sah.');
  }

  // First line is station code (e.g., 74061)
  let stationId = '74061';
  let startIndex = 0;

  // Find the first line that looks like station id (doesn't have commas and is digits)
  if (!lines[0].includes(',') && /^\d+$/.test(lines[0])) {
    stationId = lines[0];
    startIndex = 1;
  } else if (!lines[0].includes(',')) {
    stationId = lines[0];
    startIndex = 1;
  }

  const stationName = options.customStationName || getStationName(stationId);

  const days: DayRecord[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    const parts = line.split(',');

    // Check for date line: YYYY,MM,DD
    if (parts.length === 3 && parts[0].length === 4 && !isNaN(Number(parts[0]))) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);

      const hourlyLevelsCm: number[] = [];
      i++;

      // Read up to 24 hourly values
      while (i < lines.length && !lines[i].includes(',')) {
        const val = parseFloat(lines[i]);
        if (!isNaN(val)) {
          hourlyLevelsCm.push(val);
        }
        i++;
      }

      // Check for summary line (SUM, MEAN)
      let sumCm = 0;
      let meanCm = 0;
      let rawSummaryLine = '';

      if (i < lines.length && lines[i].includes(',')) {
        rawSummaryLine = lines[i];
        const sumParts = lines[i].split(',');
        if (sumParts.length >= 2) {
          sumCm = parseFloat(sumParts[0]) || 0;
          meanCm = parseFloat(sumParts[1]) || 0;
        }
        i++;
      }

      // Calculate valid hours
      const validHours = hourlyLevelsCm.filter(h => (zeroAsMissing ? h > 0 : true));
      const validCount = validHours.length;
      const isComplete = validCount >= 24;

      // If sum/mean weren't in file or zero, compute from hours
      if (sumCm === 0 && validHours.length > 0) {
        sumCm = validHours.reduce((acc, v) => acc + v, 0);
        meanCm = sumCm / validHours.length;
      }

      days.push({
        year,
        month,
        day,
        hourlyLevelsCm,
        sumCm,
        meanCm,
        validHoursCount: validCount,
        isComplete,
        rawSummaryLine
      });
    } else {
      i++;
    }
  }

  // Group days by year
  const daysByYear: Record<number, DayRecord[]> = {};
  for (const day of days) {
    if (!daysByYear[day.year]) {
      daysByYear[day.year] = [];
    }
    daysByYear[day.year].push(day);
  }

  const availableYears = Object.keys(daysByYear)
    .map(Number)
    .sort((a, b) => b - a); // latest first

  const yearsData: Record<number, YearDataset> = {};

  for (const year of availableYears) {
    const yearDays = daysByYear[year];
    const monthlySummaries: MonthSummary[] = [];

    let annualAllValidHours: number[] = [];

    for (let m = 1; m <= 12; m++) {
      const monthDays = yearDays.filter(d => d.month === m);
      const totalDays = monthDays.length;

      // Collect all valid hourly values for this month
      const validDays = monthDays.filter(d => d.validHoursCount >= 12);
      const validHours: { val: number; day: number; hour: number }[] = [];

      for (const d of monthDays) {
        d.hourlyLevelsCm.forEach((val, idx) => {
          if (!zeroAsMissing || val > 0) {
            validHours.push({ val, day: d.day, hour: idx });
          }
        });
      }

      let highestM: number | null = null;
      let lowestM: number | null = null;
      let meanM: number | null = null;
      let highestDay: number | undefined;
      let highestHour: number | undefined;
      let lowestDay: number | undefined;
      let lowestHour: number | undefined;

      if (validHours.length > 0) {
        // Find highest
        let maxEntry = validHours[0];
        let minEntry = validHours[0];
        let sum = 0;

        for (const entry of validHours) {
          sum += entry.val;
          if (entry.val > maxEntry.val) maxEntry = entry;
          if (entry.val < minEntry.val) minEntry = entry;
        }

        highestM = Number((maxEntry.val / 100).toFixed(2));
        lowestM = Number((minEntry.val / 100).toFixed(2));
        meanM = Number((sum / validHours.length / 100).toFixed(3));

        highestDay = maxEntry.day;
        highestHour = maxEntry.hour;
        lowestDay = minEntry.day;
        lowestHour = minEntry.hour;

        annualAllValidHours.push(...validHours.map(e => e.val));
      }

      // Determine if incomplete (e.g. valid days < missingThreshold or total days < 20)
      const daysInCurrentMonth = new Date(year, m, 0).getDate();
      const isIncomplete = validDays.length < Math.min(daysInCurrentMonth - 2, missingThreshold);

      monthlySummaries.push({
        month: m,
        monthNameMs: MALAY_MONTH_NAMES[m - 1],
        monthNameEn: ENGLISH_MONTH_NAMES[m - 1],
        totalDays,
        validDays: validDays.length,
        highestM,
        lowestM,
        meanM,
        isIncomplete,
        highestDay,
        highestHour,
        lowestDay,
        lowestHour
      });
    }

    // Annual statistics
    const validMonthlyMeans = monthlySummaries
      .map(ms => ms.meanM)
      .filter((m): m is number => m !== null);

    const annualMeanM = validMonthlyMeans.length > 0
      ? Number((validMonthlyMeans.reduce((acc, v) => acc + v, 0) / validMonthlyMeans.length).toFixed(3))
      : null;

    let annualHighestM: number | null = null;
    let annualHighestMonth: number | null = null;
    let annualLowestM: number | null = null;
    let annualLowestMonth: number | null = null;

    for (const ms of monthlySummaries) {
      if (ms.highestM !== null) {
        if (annualHighestM === null || ms.highestM > annualHighestM) {
          annualHighestM = ms.highestM;
          annualHighestMonth = ms.month;
        }
      }
      if (ms.lowestM !== null) {
        if (annualLowestM === null || ms.lowestM < annualLowestM) {
          annualLowestM = ms.lowestM;
          annualLowestMonth = ms.month;
        }
      }
    }

    yearsData[year] = {
      year,
      stationId,
      stationName,
      monthlySummaries,
      annualMeanM,
      annualHighestM,
      annualHighestMonth,
      annualLowestM,
      annualLowestMonth,
      days: yearDays,
      totalDaysRecorded: yearDays.length,
      totalValidDays: yearDays.filter(d => d.validHoursCount >= 12).length
    };
  }

  return {
    stationId,
    stationName,
    availableYears,
    yearsData,
    rawLineCount: lines.length,
    rawDayCount: days.length
  };
}
