import { MonthlyTideDataset } from '../types';

export interface MonthlyMslEntry {
  month: number;
  label: string;
  fullName: string;
  daysCount: number;
  validDaysCount: number;
  missingDays: number;
  rawMeanM: number;
  formattedValue: string; // e.g. "2.248", "(2.244)", "-"
  status: 'complete' | 'partial' | 'unobtainable';
}

export interface AnnualMslSummary {
  year: number;
  stationName: string;
  monthlyEntries: MonthlyMslEntry[];
  annualMeanM: number | null;
  formattedAnnualValue: string; // e.g. "2.278" or "-"
  unobtainableMonthsCount: number;
}

export const MONTH_LABELS = [
  { key: 1, label: 'JAN', fullName: 'Januari / January' },
  { key: 2, label: 'FEB', fullName: 'Februari / February' },
  { key: 3, label: 'MAC', fullName: 'Mac / March' },
  { key: 4, label: 'APR', fullName: 'April / April' },
  { key: 5, label: 'MEI', fullName: 'Mei / May' },
  { key: 6, label: 'JUN', fullName: 'Jun / June' },
  { key: 7, label: 'JUL', fullName: 'Julai / July' },
  { key: 8, label: 'OGOS', fullName: 'Ogos / August' },
  { key: 9, label: 'SEP', fullName: 'September / September' },
  { key: 10, label: 'OKT', fullName: 'Oktober / October' },
  { key: 11, label: 'NOV', fullName: 'November / November' },
  { key: 12, label: 'DIS', fullName: 'Disember / December' },
];

export function computeMslSummaryForYear(
  year: number,
  stationName: string,
  monthlyDatasets: MonthlyTideDataset[]
): AnnualMslSummary {
  const monthsForYear = monthlyDatasets.filter(m => m.year === year);

  const monthlyEntries: MonthlyMslEntry[] = MONTH_LABELS.map(ml => {
    const mData = monthsForYear.find(m => m.month === ml.key);
    const daysInMonth = new Date(year, ml.key, 0).getDate();

    if (!mData) {
      return {
        month: ml.key,
        label: ml.label,
        fullName: ml.fullName,
        daysCount: daysInMonth,
        validDaysCount: 0,
        missingDays: daysInMonth,
        rawMeanM: 0,
        formattedValue: '-',
        status: 'unobtainable',
      };
    }

    const validRecords = mData.records.filter((r): r is NonNullable<typeof r> => r !== null && r.meanM > 0);
    const validDaysCount = validRecords.length;
    const missingDays = mData.daysCount - validDaysCount;

    if (validDaysCount === 0 || mData.meanM <= 0) {
      return {
        month: ml.key,
        label: ml.label,
        fullName: ml.fullName,
        daysCount: mData.daysCount,
        validDaysCount: 0,
        missingDays: mData.daysCount,
        rawMeanM: 0,
        formattedValue: '-',
        status: 'unobtainable',
      };
    }

    // JUPEM / NHC Rules:
    // 1. If daily mean sea level is unobtainable for 10 days or more -> marked with '-'
    // 2. If daily mean sea level is unobtainable for less than 10 days -> marked with (X.XXX)
    // 3. Complete -> X.XXX
    if (missingDays >= 10) {
      return {
        month: ml.key,
        label: ml.label,
        fullName: ml.fullName,
        daysCount: mData.daysCount,
        validDaysCount,
        missingDays,
        rawMeanM: mData.meanM,
        formattedValue: '-',
        status: 'unobtainable',
      };
    } else if (missingDays > 0) {
      return {
        month: ml.key,
        label: ml.label,
        fullName: ml.fullName,
        daysCount: mData.daysCount,
        validDaysCount,
        missingDays,
        rawMeanM: mData.meanM,
        formattedValue: `(${mData.meanM.toFixed(3)})`,
        status: 'partial',
      };
    } else {
      return {
        month: ml.key,
        label: ml.label,
        fullName: ml.fullName,
        daysCount: mData.daysCount,
        validDaysCount,
        missingDays: 0,
        rawMeanM: mData.meanM,
        formattedValue: mData.meanM.toFixed(3),
        status: 'complete',
      };
    }
  });

  // Annual MSL rule:
  // If unobtainable for 3 months or more -> marked as '-'
  // If unobtainable for less than 3 months -> marked as (X.XXX)
  // If all 12 months available -> X.XXX
  const unobtainableCount = monthlyEntries.filter(m => m.status === 'unobtainable').length;
  const availableMonths = monthlyEntries.filter(m => m.status !== 'unobtainable');

  let annualMeanM: number | null = null;
  let formattedAnnualValue = '-';

  if (availableMonths.length > 0) {
    annualMeanM = availableMonths.reduce((acc, m) => acc + m.rawMeanM, 0) / availableMonths.length;
    if (unobtainableCount >= 3) {
      // Unobtainable for 3 months or more -> '-'
      formattedAnnualValue = '-';
    } else if (unobtainableCount > 0) {
      // Unobtainable for less than 3 months -> (X.XXX)
      formattedAnnualValue = `(${annualMeanM.toFixed(3)})`;
    } else {
      formattedAnnualValue = annualMeanM.toFixed(3);
    }
  }

  return {
    year,
    stationName,
    monthlyEntries,
    annualMeanM,
    formattedAnnualValue,
    unobtainableMonthsCount: unobtainableCount,
  };
}
