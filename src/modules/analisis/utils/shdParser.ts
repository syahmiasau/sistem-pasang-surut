/**
 * SHD Tide File Parser & Oceanographic Level Computations
 * Standard format used by JUPEM and tidal observation stations in Malaysia.
 */

import type { DayRecord, MonthSummary, ParsedShdResult, YearDataset } from '../types/tide.ts';
import { resolveStation, MALAY_MONTH_NAMES, ENGLISH_MONTH_NAMES } from './tideStations.ts';
import { extractShdDayBlocks } from '../../perbandingan/utils/tideParser.ts';

export interface ParserOptions {
  customStationName?: string;
  /** Nama fail: digunakan untuk mengenal pasti stesen secara automatik (cth. sh_sdk_... → SANDAKAN) */
  fileName?: string;
  missingDayThreshold?: number; // days below which month is marked incomplete (default: 25)
  zeroAsMissing?: boolean; // treat 0 as missing sensor reading (default: true)
}

/** Kod stesen = baris pertama yang hanya digit (bukan baris tarikh / bacaan) */
function detectStationId(lines: string[]): string {
  const first = lines.find(l => l.trim().length > 0)?.trim() ?? '';
  if (first && !first.includes(',') && /^\d{4,6}$/.test(first)) return first;
  return '';
}

export function parseShdContent(rawContent: string, options: ParserOptions = {}): ParsedShdResult {
  const missingThreshold = options.missingDayThreshold ?? 25;
  const zeroAsMissing = options.zeroAsMissing ?? true;

  const lines = rawContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Fail SHD kosong atau tiada kandungan yang sah.');
  }

  const stationId = detectStationId(lines);
  const resolved = resolveStation(stationId, options.fileName);
  const stationName = options.customStationName || resolved.name;

  // Baca hari menggunakan pembaca SHD bersama (modul Perbandingan): menyokong YYYY,MM,DD dan format
  // tarikh lain, "#N/A", 0 dan hari "0,0" sebagai jam kosong, serta mengekalkan kedudukan jam (0-23).
  // Dahulu "#N/A" dibuang terus, jadi jam selepasnya beranjak dan jam puncak/surut tersalah.
  const blocks = extractShdDayBlocks(rawContent);
  if (blocks.length === 0) {
    throw new Error(
      'Tiada data harian dijumpai. Pastikan format SHD: baris tarikh (cth. 2025,05,01) diikuti 24 bacaan sejam (cm).'
    );
  }

  // Gabung hari berulang (fail bertindih / beberapa fail sekaligus): jam kosong diisi bacaan sah,
  // bacaan sah pertama dikekalkan. Tanpa ini hari bertindih dikira dua kali dalam purata bulanan.
  const byDate = new Map<string, (number | null)[]>();
  const order: string[] = [];
  let duplicateDays = 0;
  let conflictHours = 0;
  for (const b of blocks) {
    const key = `${b.year}-${b.month}-${b.day}`;
    const readings: (number | null)[] = Array.from({ length: 24 }, (_, h) => {
      const v = b.readings[h];
      if (v === null || v === undefined || isNaN(v)) return null;
      if (zeroAsMissing && v <= 0) return null;
      return v;
    });
    const prev = byDate.get(key);
    if (!prev) {
      byDate.set(key, readings);
      order.push(key);
      continue;
    }
    duplicateDays++;
    for (let h = 0; h < 24; h++) {
      if (readings[h] === null) continue;
      if (prev[h] === null) prev[h] = readings[h];
      else if (prev[h] !== readings[h]) conflictHours++;
    }
  }

  const days: DayRecord[] = [];
  for (const key of order) {
    const [year, month, day] = key.split('-').map(Number);
    const readings = byDate.get(key)!;
    const valid = readings.filter((v): v is number => v !== null);
    const sumCm = valid.reduce((acc, v) => acc + v, 0);
    days.push({
      year,
      month,
      day,
      // 24 kedudukan tetap; 0 = tiada bacaan (diabaikan dalam semua pengiraan)
      hourlyLevelsCm: readings.map(v => (v === null ? 0 : v)),
      // Jumlah & purata dikira semula daripada bacaan sah (tidak bergantung pada baris ringkasan fail)
      sumCm,
      meanCm: valid.length > 0 ? sumCm / valid.length : 0,
      validHoursCount: valid.length,
      isComplete: valid.length >= 24,
    });
  }
  days.sort((a, b) => a.year - b.year || a.month - b.month || a.day - b.day);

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
    // Purata bulanan TANPA pembundaran, untuk purata tahunan yang tepat
    const monthlyMeansExactCm: number[] = [];

    for (let m = 1; m <= 12; m++) {
      const monthDays = yearDays.filter(d => d.month === m);
      const totalDays = monthDays.length;

      // Collect all valid hourly values for this month
      const validDays = monthDays.filter(d => d.validHoursCount >= 12);
      const validHours: { val: number; day: number; hour: number }[] = [];

      for (const d of monthDays) {
        d.hourlyLevelsCm.forEach((val, idx) => {
          if (val > 0) {
            validHours.push({ val, day: d.day, hour: idx });
          }
        });
      }

      let highestM: number | null = null;
      let lowestM: number | null = null;
      let meanM: number | null = null;
      let meanCmExact: number | null = null;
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
        meanCmExact = sum / validHours.length;
        meanM = Number((meanCmExact / 100).toFixed(3));

        highestDay = maxEntry.day;
        highestHour = maxEntry.hour;
        lowestDay = minEntry.day;
        lowestHour = minEntry.hour;

        annualAllValidHours.push(...validHours.map(e => e.val));
      }

      // Determine if incomplete (e.g. valid days < missingThreshold or total days < 20)
      const daysInCurrentMonth = new Date(year, m, 0).getDate();
      const isIncomplete = validDays.length < Math.min(daysInCurrentMonth - 2, missingThreshold);

      if (meanCmExact !== null) monthlyMeansExactCm.push(meanCmExact);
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
    // Purata tahunan = purata bagi purata bulanan (seperti buku JUPEM), dikira daripada nilai
    // bulanan yang belum dibundarkan supaya tiada ralat pembundaran berganda.
    const annualMeanM = monthlyMeansExactCm.length > 0
      ? Number((monthlyMeansExactCm.reduce((acc, v) => acc + v, 0) / monthlyMeansExactCm.length / 100).toFixed(3))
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
    stationSource: options.customStationName ? 'file-name' : resolved.source,
    availableYears,
    yearsData,
    rawLineCount: lines.length,
    rawDayCount: days.length,
    duplicateDays,
    conflictHours,
  };
}
