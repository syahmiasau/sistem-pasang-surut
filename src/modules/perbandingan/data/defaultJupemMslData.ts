export interface MonthData {
  monthIndex: number; // 0 to 11
  monthCode: string; // JAN, FEB, ...
  monthName: string;
  value: number | null; // MSL in meters (or null if unobtainable)
  rawMeanMeter?: number; // Raw calculated mean even if unobtainable
  totalDays?: number;
  validDays?: number;
  missingDays: number;
  isMissingLessThan10: boolean; // true = open white circle marker (< 10 days missing)
  isUnobtainable: boolean; // true = '-' (>= 10 days missing, line broken)
}

export interface StationMslData {
  id: string;
  name: string;
  year: number;
  yearlyMean: number | null;
  yMin?: number;
  yMax?: number;
  yStep?: number;
  months: MonthData[];
}

export interface JupemReportConfig {
  titleMalay: string;
  titleEnglish: string;
  year: number;
  startPageNumber: number;
  stationsPerPage: number;
}

export const MONTH_CODES = [
  'JAN',
  'FEB',
  'MAC',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'OGOS',
  'SEP',
  'OKT',
  'NOV',
  'DIS',
];

export const MONTH_NAMES_MY = [
  'Januari / January',
  'Februari / February',
  'Mac / March',
  'April / April',
  'Mei / May',
  'Jun / June',
  'Julai / July',
  'Ogos / August',
  'September / September',
  'Oktober / October',
  'November / November',
  'Disember / December',
];

export const DEFAULT_JUPEM_CONFIG: JupemReportConfig = {
  titleMalay: 'PERUBAHAN-PERUBAHAN ARAS LAUT MIN BULANAN',
  titleEnglish: 'MONTHLY MEAN SEA LEVEL VARIATIONS',
  year: 2023,
  startPageNumber: 1,
  stationsPerPage: 5,
};

function createStation(
  id: string,
  name: string,
  year: number,
  values: Array<number | null>,
  yearlyMean: number | null,
  yMin: number,
  yMax: number,
  partialMonths: number[] = [],
  missingDaysMap: Record<number, number> = {}
): StationMslData {
  const daysInMonths = [31, year % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return {
    id,
    name,
    year,
    yearlyMean,
    yMin,
    yMax,
    yStep: 0.2,
    months: MONTH_CODES.map((code, idx) => {
      const val = values[idx] ?? null;
      const isUnobtainable = val === null;
      const isPartial = !isUnobtainable && partialMonths.includes(idx);
      const totalD = daysInMonths[idx];
      const missingD =
        missingDaysMap[idx] !== undefined
          ? missingDaysMap[idx]
          : isUnobtainable
          ? 15
          : isPartial
          ? 5
          : 0;
      return {
        monthIndex: idx,
        monthCode: code,
        monthName: MONTH_NAMES_MY[idx],
        value: val,
        rawMeanMeter: val ?? 0,
        totalDays: totalD,
        validDays: Math.max(0, totalD - missingD),
        missingDays: missingD,
        isMissingLessThan10: isPartial,
        isUnobtainable,
      };
    }),
  };
}

export const SAMPLE_LUMUT_2023: StationMslData = {
  id: 'stn-lumut-2023',
  name: 'LUMUT',
  year: 2023,
  yearlyMean: null,
  yMin: 2.0,
  yMax: 2.6,
  yStep: 0.2,
  months: [
    { monthIndex: 0, monthCode: 'JAN', monthName: MONTH_NAMES_MY[0], value: 2.248, rawMeanMeter: 2.248, totalDays: 31, validDays: 31, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 1, monthCode: 'FEB', monthName: MONTH_NAMES_MY[1], value: null, rawMeanMeter: 2.195, totalDays: 28, validDays: 17, missingDays: 11, isMissingLessThan10: false, isUnobtainable: true },
    { monthIndex: 2, monthCode: 'MAC', monthName: MONTH_NAMES_MY[2], value: null, rawMeanMeter: 2.068, totalDays: 31, validDays: 1, missingDays: 30, isMissingLessThan10: false, isUnobtainable: true },
    { monthIndex: 3, monthCode: 'APR', monthName: MONTH_NAMES_MY[3], value: 2.184, rawMeanMeter: 2.184, totalDays: 30, validDays: 30, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 4, monthCode: 'MEI', monthName: MONTH_NAMES_MY[4], value: 2.335, rawMeanMeter: 2.335, totalDays: 31, validDays: 31, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 5, monthCode: 'JUN', monthName: MONTH_NAMES_MY[5], value: 2.319, rawMeanMeter: 2.319, totalDays: 30, validDays: 30, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 6, monthCode: 'JUL', monthName: MONTH_NAMES_MY[6], value: 2.310, rawMeanMeter: 2.310, totalDays: 31, validDays: 31, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 7, monthCode: 'OGOS', monthName: MONTH_NAMES_MY[7], value: 2.269, rawMeanMeter: 2.269, totalDays: 31, validDays: 31, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 8, monthCode: 'SEP', monthName: MONTH_NAMES_MY[8], value: 2.250, rawMeanMeter: 2.250, totalDays: 30, validDays: 30, missingDays: 0, isMissingLessThan10: false, isUnobtainable: false },
    { monthIndex: 9, monthCode: 'OKT', monthName: MONTH_NAMES_MY[9], value: null, rawMeanMeter: 1.984, totalDays: 31, validDays: 8, missingDays: 23, isMissingLessThan10: false, isUnobtainable: true },
    { monthIndex: 10, monthCode: 'NOV', monthName: MONTH_NAMES_MY[10], value: null, rawMeanMeter: 2.141, totalDays: 30, validDays: 6, missingDays: 24, isMissingLessThan10: false, isUnobtainable: true },
    { monthIndex: 11, monthCode: 'DIS', monthName: MONTH_NAMES_MY[11], value: null, rawMeanMeter: 0.0, totalDays: 31, validDays: 0, missingDays: 31, isMissingLessThan10: false, isUnobtainable: true },
  ],
};

export const DEFAULT_2017_STATIONS: StationMslData[] = [
  createStation('s1', 'PULAU LANGKAWI', 2017, [2.25, 2.21, 2.24, 2.29, 2.35, 2.33, 2.31, 2.28, 2.27, 2.32, 2.36, 2.29], 2.292, 2.0, 2.6),
  createStation('s2', 'PULAU PINANG', 2017, [2.12, 2.08, 2.11, 2.16, 2.22, 2.20, 2.18, 2.15, 2.14, 2.19, 2.23, 2.16], 2.162, 1.8, 2.4, [2]),
  createStation('s3', 'LUMUT', 2017, [2.28, 2.23, 2.25, 2.31, 2.38, 2.35, 2.32, 2.29, 2.28, 2.34, 2.37, 2.30], 2.308, 2.0, 2.6),
  createStation('s4', 'PELABUHAN KLANG', 2017, [3.42, 3.38, 3.41, 3.46, 3.52, 3.49, 3.47, 3.44, 3.43, 3.48, 3.51, 3.45], 3.455, 3.2, 3.8),
  createStation('s5', 'TANJUNG KELING', 2017, [1.85, 1.81, 1.84, 1.88, 1.93, 1.91, 1.89, 1.86, 1.85, 1.90, 1.94, 1.88], 1.878, 1.6, 2.2),
  createStation('s6', 'KUKUP', 2017, [2.62, 2.58, 2.60, 2.64, 2.68, 2.66, 2.64, 2.61, 2.60, 2.65, 2.69, 2.64], 2.634, 2.4, 3.0),
  createStation('s7', 'TANJUNG SEDILI', 2017, [1.98, 1.92, 1.85, 1.78, 1.74, 1.72, 1.73, 1.75, 1.78, 1.86, 1.96, 2.04], 1.843, 1.6, 2.2),
  createStation('s8', 'PULAU TIOMAN', 2017, [2.18, 2.11, 2.02, 1.94, 1.89, 1.87, 1.88, 1.90, 1.93, 2.03, 2.14, 2.22], 2.009, 1.6, 2.4),
  createStation('s9', 'TANJUNG GELANG', 2017, [2.32, 2.24, 2.15, 2.06, 2.01, 1.99, 2.00, 2.02, 2.05, 2.16, 2.28, 2.36], 2.137, 1.8, 2.6),
  createStation('s10', 'CHENDERING', 2017, [1.95, 1.88, 1.79, 1.71, 1.66, 1.64, 1.65, 1.67, 1.70, 1.81, 1.92, 2.01], 1.783, 1.4, 2.2, [5]),
  createStation('s11', 'GETING', 2017, [1.45, 1.38, 1.28, 1.19, 1.14, 1.12, 1.13, 1.15, 1.19, 1.31, 1.44, 1.52], 1.275, 1.0, 1.8),
  createStation('s12', 'KUCHING', 2017, [3.85, 3.79, 3.72, 3.68, 3.65, 3.63, 3.64, 3.66, 3.69, 3.75, 3.82, 3.88], 3.730, 3.4, 4.2),
  createStation('s13', 'BINTULU', 2017, [1.72, 1.68, 1.63, 1.59, 1.56, 1.54, 1.55, 1.57, 1.60, 1.65, 1.70, 1.75], 1.628, 1.4, 2.0),
  createStation('s14', 'MIRI', 2017, [1.48, 1.44, 1.39, 1.36, 1.33, 1.31, 1.32, 1.34, 1.37, 1.42, 1.46, 1.51], 1.394, 1.2, 1.8),
  createStation('s15', 'KOTA KINABALU', 2017, [1.56, 1.52, 1.48, 1.46, 1.49, 1.51, 1.53, 1.55, 1.57, 1.61, 1.63, 1.59], 1.542, 1.2, 1.8),
  createStation('s16', 'KUDAT', 2017, [1.42, 1.38, 1.35, 1.34, 1.37, 1.39, 1.41, 1.43, 1.45, 1.48, 1.50, 1.46], 1.415, 1.2, 1.8),
  createStation('s17', 'SANDAKAN', 2017, [1.68, 1.64, 1.60, 1.58, 1.61, 1.63, 1.65, 1.67, 1.69, 1.72, 1.74, 1.71], 1.660, 1.4, 2.0),
  createStation('s18', 'TAWAU', 2017, [2.15, 2.11, 2.08, 2.06, 2.09, 2.11, 2.13, 2.14, 2.16, 2.19, 2.21, 2.18], 2.134, 1.8, 2.4),
];
