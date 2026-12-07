/**
 * Ringkasan aras daripada fail SHD (JUPEM) untuk mengisi Infografik Aras.
 *
 * Dikira daripada cerapan sejam (cm, relatif kepada Zero of Tide Gauge):
 *  - MSL  : purata aras laut min bulanan (MMSL) bagi semua bulan yang ada data
 *  - EHW  : bacaan sejam tertinggi, berserta bulan & tahun
 *  - ELW  : bacaan sejam terendah, berserta bulan & tahun
 * Nilai lain (MHWS, MLWS, BM, Chart Datum …) memerlukan analisis harmonik atau
 * ukur aras, jadi tidak diubah.
 */
import { parseShdMultiStation } from '../rekod/utils/shdParser.ts';
import type { StationYearData } from '../rekod/types/tide.ts';

/** Nama bulan dalam bahasa Inggeris (teks rajah semuanya dalam bahasa Inggeris). */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface ShdYear { year: number; validDays: number; totalDays: number }

export interface ShdStation {
  stationId: string;
  stationName: string;
  years: ShdYear[];
  /** Tahun yang dicadangkan (≥ 180 hari sah; jika tiada, semua tahun) */
  suggested: [number, number];
  data: StationYearData[];
}

export interface ShdSummary {
  stationId: string;
  stationName: string;
  from: number;
  to: number;
  yearCount: number;
  validDays: number;
  monthCount: number;
  msl: number;
  ehw: { value: number; label: string; date: string };
  elw: { value: number; label: string; date: string };
  note: string;
}

const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** "2022-05-17" → "May 2022" */
export function monthLabel(date: string): string {
  const m = /^(\d{4})-(\d{1,2})/.exec(date);
  if (!m) return date;
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

/** Baca fail SHD; pulangkan senarai stesen (satu fail boleh mengandungi beberapa stesen). */
export function readShd(text: string): ShdStation[] {
  const all = parseShdMultiStation(text).filter((s) => s.validDays > 0);
  const byId = new Map<string, StationYearData[]>();
  for (const s of all) {
    if (!byId.has(s.stationId)) byId.set(s.stationId, []);
    byId.get(s.stationId)!.push(s);
  }
  return [...byId.values()].map((list) => {
    list.sort((a, b) => a.year - b.year);
    const years = list.map((s) => ({ year: s.year, validDays: s.validDays, totalDays: s.totalDays }));
    const good = years.filter((y) => y.validDays >= 180).map((y) => y.year);
    const pick = good.length ? good : years.map((y) => y.year);
    return {
      stationId: list[0].stationId,
      stationName: list[0].stationName,
      years,
      suggested: [Math.min(...pick), Math.max(...pick)] as [number, number],
      data: list,
    };
  });
}

/** Kira MSL, EHW, ELW dan nota bagi julat tahun [from, to]. */
export function summarise(station: ShdStation, from = station.suggested[0], to = station.suggested[1]): ShdSummary {
  const chosen = station.data.filter((s) => s.year >= from && s.year <= to && s.validDays > 0);
  if (!chosen.length) throw new Error('Tiada data sah dalam julat tahun dipilih.');
  const mmsl: number[] = [];
  let max: { value: number; date: string } | null = null;
  let min: { value: number; date: string } | null = null;
  let validDays = 0;
  for (const s of chosen) {
    validDays += s.validDays;
    for (const m of Object.values(s.months)) if (m.mmsl !== null) mmsl.push(m.mmsl);
    if (s.maxHeight && (!max || s.maxHeight.value > max.value)) max = s.maxHeight;
    if (s.minHeight && (!min || s.minHeight.value < min.value)) min = s.minHeight;
  }
  if (!mmsl.length || !max || !min) throw new Error('Fail SHD tidak mempunyai cerapan sah.');
  const first = chosen[0].year, last = chosen[chosen.length - 1].year;
  const yearCount = last - first + 1;
  const span = yearCount === 1 ? `1 year of observations ( ${first} )` : `${yearCount} years of observations ( ${first} - ${last} )`;
  return {
    stationId: station.stationId,
    stationName: station.stationName,
    from: first,
    to: last,
    yearCount,
    validDays,
    monthCount: mmsl.length,
    msl: round3(mmsl.reduce((a, b) => a + b, 0) / mmsl.length / 100),
    ehw: { value: round3(max.value / 100), label: monthLabel(max.date), date: max.date },
    elw: { value: round3(min.value / 100), label: monthLabel(min.date), date: min.date },
    note: `* Derived from ${span}.`,
  };
}
