import type { StationYearData } from '../types/tide.ts';
import { MONTH_ABBR_PDF } from './shdParser.ts';

export interface FrequencyBin {
  heightCm: number;
  count: number;
  pct: number;
  cumPct: number;
  stars: number;
}

export interface MonthlyExtremeRow {
  month: number;
  abbr: string;
  highCm: number | null;
  highDay: number | null;
  lowCm: number | null;
  lowDay: number | null;
}

export interface Section1MonthlyMeanCell {
  month: number;
  valueM: number | null;
  display: string;
  isPartial: boolean;
}

export interface Section1StationSummaryRow {
  stationKey: string;
  stationName: string;
  stationId: string;
  months: Section1MonthlyMeanCell[];
  annualMeanM: number | null;
  annualDisplay: string;
}

/**
 * Computes 10 cm interval frequency distribution of valid (>0) hourly heights
 * ordered descending from highest bin to lowest bin, matching JUPEM's official
 * Frequency Distribution table (* = 0.25 %).
 */
export function computeFrequencyDistribution(station: StationYearData): {
  bins: FrequencyBin[];
  totalHours: number;
} {
  const counts = new Map<number, number>();
  let totalHours = 0;

  for (let m = 1; m <= 12; m++) {
    const mRec = station.months[m];
    if (!mRec) continue;
    for (const day of mRec.days) {
      for (const val of day.hours) {
        if (val > 0) {
          const bin = Math.floor(val / 10) * 10;
          counts.set(bin, (counts.get(bin) || 0) + 1);
          totalHours++;
        }
      }
    }
  }

  if (totalHours === 0) {
    return { bins: [], totalHours: 0 };
  }

  const allBins = Array.from(counts.keys()).sort((a, b) => b - a);
  const maxBin = allBins[0];
  const minBin = allBins[allBins.length - 1];

  const bins: FrequencyBin[] = [];
  let runningCount = 0;

  for (let h = maxBin; h >= minBin; h -= 10) {
    const count = counts.get(h) || 0;
    runningCount += count;
    const pct = (count / totalHours) * 100;
    const cumPct = (runningCount / totalHours) * 100;
    const stars = Math.round(pct / 0.25);

    bins.push({
      heightCm: h,
      count,
      pct,
      cumPct,
      stars,
    });
  }

  return { bins, totalHours };
}

/**
 * Computes highest and lowest observed hourly sea levels (and day of month)
 * for each month of the year.
 */
export function computeMonthlyHighLow(station: StationYearData): MonthlyExtremeRow[] {
  const rows: MonthlyExtremeRow[] = [];

  for (let m = 1; m <= 12; m++) {
    const mRec = station.months[m];
    let highCm: number | null = null;
    let highDay: number | null = null;
    let lowCm: number | null = null;
    let lowDay: number | null = null;

    if (mRec) {
      for (const d of mRec.days) {
        for (const val of d.hours) {
          if (val > 0) {
            if (highCm === null || val > highCm) {
              highCm = val;
              highDay = d.day;
            }
            if (lowCm === null || val < lowCm) {
              lowCm = val;
              lowDay = d.day;
            }
          }
        }
      }
    }

    rows.push({
      month: m,
      abbr: MONTH_ABBR_PDF[m - 1],
      highCm,
      highDay,
      lowCm,
      lowDay,
    });
  }

  return rows;
}

/**
 * Computes Section I comparative Monthly & Annual Mean Sea Levels in metres
 * across all stations, applying JUPEM bracket/omission rules:
 * - If >= 10 days missing in a month, display "-"
 * - If 1..9 days missing, display "(X.XXX)"
 * - If >= 3 months omitted, Annual Mean displays "-"
 */
export function computeSection1Summary(stations: StationYearData[]): Section1StationSummaryRow[] {
  return stations.map((stn) => {
    const months: Section1MonthlyMeanCell[] = [];
    const validAnnualVals: number[] = [];
    let missingMonths = 0;

    for (let m = 1; m <= 12; m++) {
      const daysInMonth = new Date(stn.year, m, 0).getDate();
      const mRec = stn.months[m];
      const validDays = mRec?.validDaysCount || 0;
      const missingDays = daysInMonth - validDays;

      if (!mRec || mRec.mmsl === null || missingDays >= 10) {
        missingMonths++;
        months.push({
          month: m,
          valueM: null,
          display: '-',
          isPartial: false,
        });
      } else {
        const valM = mRec.mmsl / 100;
        const isPartial = missingDays > 0;
        validAnnualVals.push(valM);
        months.push({
          month: m,
          valueM: valM,
          display: isPartial ? `(${valM.toFixed(3)})` : valM.toFixed(3),
          isPartial,
        });
      }
    }

    let annualMeanM: number | null = null;
    let annualDisplay = '-';
    if (missingMonths < 3 && validAnnualVals.length > 0) {
      annualMeanM = validAnnualVals.reduce((a, b) => a + b, 0) / validAnnualVals.length;
      annualDisplay = missingMonths > 0 ? `(${annualMeanM.toFixed(3)})` : annualMeanM.toFixed(3);
    }

    return {
      stationKey: stn.stationKey,
      stationName: stn.stationName,
      stationId: stn.stationId,
      months,
      annualMeanM,
      annualDisplay,
    };
  });
}

/**
 * Helper for safe sanitized PDF filenames even when two stations share the same Tide Gauge No.
 */
export function buildSafePdfFilename(
  stationName: string,
  stationId: string,
  year: number | string,
  suffix = ''
): string {
  const slug = stationName
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `Buku_Rekod_Pasang_Surut_${stationId}_${slug}_${year}${suffix ? `_${suffix}` : ''}.pdf`;
}
