/**
 * Types for Tide Level Bookkeeping and Analysis (JUPEM SHD Format)
 */

export interface DayRecord {
  year: number;
  month: number;
  day: number;
  hourlyLevelsCm: number[]; // 24 readings (00:00 to 23:00)
  sumCm: number;
  meanCm: number;
  validHoursCount: number;
  isComplete: boolean; // 24 valid hours > 0
  rawSummaryLine?: string;
}

export interface MonthSummary {
  month: number; // 1 - 12
  monthNameMs: string; // JAN, FEB, MAC, etc.
  monthNameEn: string;
  totalDays: number;
  validDays: number;
  highestM: number | null; // e.g. 3.91
  lowestM: number | null; // e.g. 0.79
  meanM: number | null; // e.g. 2.329
  isIncomplete: boolean; // displayed with parentheses e.g. (2.292)
  highestDay?: number;
  highestHour?: number;
  lowestDay?: number;
  lowestHour?: number;
}

export interface YearDataset {
  year: number;
  stationId: string;
  stationName: string;
  monthlySummaries: MonthSummary[];
  annualMeanM: number | null;
  annualHighestM: number | null;
  annualHighestMonth: number | null; // 1 - 12
  annualLowestM: number | null;
  annualLowestMonth: number | null;
  days: DayRecord[];
  totalDaysRecorded: number;
  totalValidDays: number;
}

export interface ParsedShdResult {
  stationId: string;
  stationName: string;
  availableYears: number[];
  yearsData: Record<number, YearDataset>;
  rawLineCount: number;
  rawDayCount: number;
  /** Dari mana nama stesen dikenal pasti; 'unknown' = pengguna perlu memilih stesen */
  stationSource?: 'file-name' | 'station-code' | 'unknown';
  /** Hari yang muncul lebih sekali (fail bertindih) dan telah digabung */
  duplicateDays?: number;
  /** Jam bertindih yang nilainya berbeza (bacaan pertama dikekalkan) */
  conflictHours?: number;
}
