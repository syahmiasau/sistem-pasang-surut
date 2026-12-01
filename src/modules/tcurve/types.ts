export interface HourlyTidePoint {
  hour: number; // 0 to 23
  heightCm: number; // in centimeters (e.g. 229)
  heightM: number; // in meters (e.g. 2.29)
  isValid: boolean;
}

export interface DailyTideRecord {
  year: number;
  month: number; // 1 to 12
  day: number; // 1 to 31
  dateStr: string; // YYYY-MM-DD
  hourlyValues: HourlyTidePoint[];
  sumCm: number;
  meanCm: number;
  meanM: number;
  minM: number;
  maxM: number;
  rangeM: number;
  highTides: { hour: number; heightM: number }[];
  lowTides: { hour: number; heightM: number }[];
}

export interface MonthlyTideDataset {
  year: number;
  month: number; // 1 to 12
  monthName: string; // e.g. "JAN."
  monthFullName: string; // e.g. "JANUARY"
  daysCount: number;
  records: (DailyTideRecord | null)[]; // 1-indexed (index 1 to 31)
  allHourlyPoints: {
    day: number;
    hour: number;
    totalHourIndex: number;
    heightM: number;
    heightCm: number;
    isValid: boolean;
  }[];
  minM: number;
  maxM: number;
  meanM: number;
  lunarEvents: LunarEvent[];
}

export type LunarPhase = 'new' | 'first_quarter' | 'full' | 'last_quarter';
export type LunarDeclination = 'N' | 'S' | 'E';

export interface LunarEvent {
  day: number; // 1 to 31
  hour?: number; // 0 to 23
  minute?: number; // 0 to 59
  exactHourOffset?: number; // precise float hour in month: (day - 1) * 24 + hour + minute/60
  phase?: LunarPhase;
  declination?: LunarDeclination;
  description?: string;
  timeStr?: string; // e.g. "18:03"
  rawDateStr?: string; // e.g. "03/01/2026 (18:03)"
  phaseLabel?: string; // e.g. "Bulan Penuh" / "Ijtimak" / "Suku Pertama" / "Suku Ketiga"
  source?: 'jupem_csv' | 'custom_csv' | 'auto_calculated';
}

export interface CustomMoonPhaseRecord {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  phase: LunarPhase;
  phaseLabel: string;
  timeStr: string;
  rawDateStr: string;
}

export interface MoonPhaseImportSummary {
  title?: string;
  totalEvents: number;
  years: number[];
  records: CustomMoonPhaseRecord[];
  rawText?: string;
}

export interface StationTideData {
  stationCode: string;
  stationName: string;
  years: number[];
  monthlyData: MonthlyTideDataset[];
  rawText?: string;
  stats: {
    totalDays: number;
    maxHeightM: number;
    minHeightM: number;
    meanSeaLevelM: number;
    dataCoveragePercent: number;
  };
}

export type MoonPhaseStyle = 'realistic' | 'hydrographic' | 'colored' | 'emoji';

export interface ChartConfig {
  scaleMode?: 'manual' | 'auto';
  yMax: number;
  yMin: number;
  yStep?: number;
  lineColor: string;
  lineWidth: number;
  showMoonPhases: boolean;
  moonPhaseSize?: number; // Size in px (radius) for moon phase icons (default 5.5)
  moonPhaseStyle?: MoonPhaseStyle; // Visual style: 'realistic' (default/photo style), 'hydrographic' (official B&W vector), 'colored' (gold/silver), 'emoji'
  showDeclination: boolean;
  zeroHandling: 'flat' | 'gap';
  ignoreZeroValues?: boolean; // Default true: values with 0 cm are excluded from plotting
  showMslLine?: boolean; // Center line for MSL (Mean Sea Level)
  mslMode?: 'monthly' | 'yearly' | 'custom';
  customMslValue?: number;
  mslLineColor?: string;
  stationName: string;
}
