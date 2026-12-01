export interface DayTideRecord {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hours: number[]; // 24 values (cm)
  isHW: boolean[]; // 24 flags for High Water (underlined)
  isLW: boolean[]; // 24 flags for Low Water (underlined)
  sum: number;
  mean: number | null; // null if missing / zero data
  isValid: boolean;
}

export interface MonthTideRecord {
  year: number;
  month: number; // 1-12
  days: DayTideRecord[];
  mmsl: number | null; // Monthly Mean Sea Level
  validDaysCount: number;
  pageNumber?: number;
}

export interface HarmonicConstant {
  symbol: string;
  h: number; // amplitude (cm)
  k: number; // kappa phase (deg)
  g: number; // Greenwich phase (deg)
}

export interface TidalLevelsData {
  benchMarkNo?: string;
  benchMarkHeightM?: number;
  ehwM?: number;
  ehwNote?: string;
  mhwsM?: number;
  mhwnM?: number;
  mhhwM?: number;
  mhwM?: number;
  mslM?: number;
  datumCode?: string;
  datumM?: number;
  mlwnM?: number;
  mlwsM?: number;
  mlwM?: number;
  mllwM?: number;
  datumLevelM?: number;
  elwM?: number;
  elwNote?: string;
  chartDatumM?: number;
  isDiurnalOrMixed?: boolean;
}

export interface StationLevellingNote {
  locationDesc: string;
  installationDate: string;
  replacementDates: string[];
  latestLevellingDate: string;
  basePointHeightM: number;
  standardMarkHeightM: number;
  benchMarkLabel: string;
  benchMarkHeightM: number;
  establishedValueM?: number;
}

export interface JupemStationMetadata {
  region: 'Semenanjung (Pantai Barat)' | 'Semenanjung (Pantai Timur)' | 'Sabah' | 'WP Labuan';
  latitude: string;
  longitude: string;
  timeZone: string;
  startingDate: string;
  centralDayAndTime: string;
  missingHours: number;
  durationDays: number;
  methodOfAnalysis: string;
  lostDates: string[];
  harmonicConstants: HarmonicConstant[];
  tidalLevels?: TidalLevelsData;
  levelling?: StationLevellingNote;
}

export interface FrequencyBin {
  binCm: number;
  count: number;
  percent: number;
  cumulativePercent: number;
  asterisks: number;
}

export interface StationYearData {
  stationKey: string; // e.g. "74061_2022"
  stationId: string;
  stationName: string;
  year: number;
  months: { [month: number]: MonthTideRecord };
  ymsl: number | null; // Yearly Mean Sea Level
  totalDays: number;
  validDays: number;
  minHeight: { value: number; date: string; hour: number } | null;
  maxHeight: { value: number; date: string; hour: number } | null;
  rawShdText?: string;
  metadata?: JupemStationMetadata;
}

export interface BookSettings {
  stationId: string;
  stationName: string;
  year: number;
  unit: string;
  datumNote: string;
  pageOffsetDailySummary: number;
  pageOffsetHourly: number;
  agencyName: string;
  showTidalCurve: boolean;
  highlightStyle: 'underline' | 'badge' | 'bold-underline';
}

export type PdfExportMode = 'tables-only' | 'all-stations-tables';
