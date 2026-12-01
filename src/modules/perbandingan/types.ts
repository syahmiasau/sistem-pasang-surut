export interface TidePoint {
  y: number;
  m: number;
  d: number;
  h: number;
  val: number | null; // Observation value (in cm) or null if missing
  predVal: number | null; // Astronomical prediction value (in cm) or null if no prediction data
  label: string; // e.g. "10/07 14:00"
  anomaly?: AnomalyType;
}

export type AnomalyType = 'spike' | 'flatline' | 'outOfBounds' | 'deviation' | 'missing';

export interface AnomalyInfo {
  index: number;
  point: TidePoint;
  type: AnomalyType;
  message: string;
  severity: 'high' | 'medium' | 'low';
}

export interface DataHealthReport {
  totalExpected: number;
  validCount: number;
  missingCount: number;
  zeroCount: number;
  spikeCount: number;
  flatlineCount: number;
  oobCount: number;
  devCount: number;
  totalErrors: number;
  completionPercent: number;
  incompleteDays: number[];
  firstIssuePoint: { day: number; hour: number; message: string; type: AnomalyType } | null;
  hasErrors: boolean;
  hasMissing: boolean;
  shdReport?: ShdFormatReport;
}

export interface ShdValidationIssue {
  id: string;
  type: 'incomplete_hours' | 'excess_hours' | 'sum_mismatch' | 'mean_mismatch' | 'invalid_token' | 'invalid_date' | 'missing_date';
  severity: 'error' | 'warning' | 'info';
  dateString: string;
  year: number;
  month: number;
  day: number;
  hour?: number;
  lineIndex?: number;
  message: string;
  expected?: string | number;
  actual?: string | number;
  suggestedFix?: string;
}

export interface ShdDayBlockReport {
  year: number;
  month: number;
  day: number;
  hoursFound: number;
  missingHours: number;
  actualSum: number;
  statedSum: number | null;
  actualMean: number;
  statedMean: number | null;
  isCompliant: boolean;
  issues: ShdValidationIssue[];
}

export interface ShdFormatReport {
  isShdCompliant: boolean;
  totalDays: number;
  totalHours: number;
  compliantDaysCount: number;
  nonCompliantDaysCount: number;
  incompleteDaysCount: number;
  excessHoursDaysCount: number;
  sumMismatchDaysCount: number;
  meanMismatchDaysCount: number;
  missingHoursCount: number;
  issues: ShdValidationIssue[];
  dayReports: ShdDayBlockReport[];
  summaryMessage: string;
}

export interface DayData {
  year: number;
  month: number;
  day: number;
  hourly: TidePoint[]; // Exactly 24 points
  sum: number;
  avg: number;
}

export interface Station {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  mhhw: number; // Mean Higher High Water (cm)
  mllw: number; // Mean Lower Low Water (cm)
  msl: number;  // Mean Sea Level (cm)
  stationNo?: number;
  code?: string;
  dft1?: string;
  dft3?: string;
  dft4?: string;
  notes?: string;
  latDMS?: string;
  longDMS?: string;
}

export interface EditHistoryItem {
  timestamp: string;
  actionName: string; // e.g. "Dragged Point", "Linear Interpolation", "Batch Offset"
  details: string;
  dataState: TidePoint[]; // Snapshot of tide points for undo/redo
}

export type Language = 'ms' | 'en';

export const TRANSLATIONS = {
  ms: {
    title: "Sistem Editor & Kawalan Mutu Data Pasang Surut",
    subtitle: "Analisis cerapan JUPEM, pembetulan graf, pengesanan anomali pintar, dan penyelarasan ramalan.",
    station: "Stesen Pasang Surut",
    month: "Bulan",
    offset: "Offset Ramalan",
    undo: "Undo",
    redo: "Redo",
    resetZoom: "Set Semula Zoom",
    loadData: "Muat & Proses Data",
    uploadFile: "Muat Naik Fail JUPEM",
    dragDrop: "Seret dan lepas fail di sini, atau klik untuk pilih",
    observationData: "Data Cerapan (Format Menegak JUPEM)",
    predictionData: "Data Ramalan Pasang Surut",
    statistics: "Statistik Bulanan",
    maxTide: "Pasang Maksimum",
    minTide: "Surut Minimum",
    msl: "Purata Aras Laut (MSL)",
    diurnalRange: "Julat Pasang Surut",
    allMonths: "Semua Bulan",
    qcSummary: "Ringkasan Mutu Kerja (QC)",
    autoDetect: "Heuristik Anomali Automatik",
    aiReport: "Laporan Validasi AI Gemini",
    noAnomalies: "Tiada anomali dikesan! Data kelihatan bersih.",
    anomaliesFound: "anomali dikesan yang memerlukan perhatian.",
    flatlineDesc: "Sensor Pegun (Flatline) - Tiada perubahan aras air selama 4 jam atau lebih.",
    spikeDesc: "Lonjakan Aras (Spike) - Perubahan mendadak melebihi 50 cm dalam masa sejam.",
    boundsDesc: "Luar Had Selamat (Out of Bounds) - Nilai di bawah Chart Datum atau terlalu tinggi.",
    deviationDesc: "Sisihan Ramalan Besar - Beza antara cerapan dan ramalan astronomi > 80 cm.",
    generateAI: "Hantar Analisis AI Gemini",
    aiAnalyzing: "Gemini sedang menganalisis data pasang surut...",
    quickTools: "Peralatan Pantas & Pembetulan Pukal",
    interpolateSelected: "Interpolasi Garis Lurus",
    smoothSpikes: "Ratakan Lonjakan (Smoothing)",
    applyOffset: "Tambah Offset (+50cm)",
    deductOffset: "Tolak Offset (-50cm)",
    snapToPred: "Ikut Pasang Ramalan",
    resetStation: "Set Semula Data Asal",
    exportData: "Eksport Fail JUPEM Terkini",
    manualEditTable: "Jadual Suntingan Manual (Setiap Jam)",
    hour: "Jam",
    date: "Tarikh",
    observ: "Cerapan (cm)",
    predict: "Ramalan (cm)",
    diff: "Beza (cm)",
    historyLog: "Log Sejarah Suntingan",
    noHistory: "Tiada rekod perubahan lagi.",
    copied: "Disalin ke papan klip!",
    downloadSuccess: "Fail berjaya dimuat turun!",
    stationPreset: "Pilih Stesen Contoh",
    generateSample: "Bina Contoh dengan Anomali",
    drawMode: "Mod Berus Pembetulan (Klik & Seret untuk meratakan)",
    drawModeActive: "Mod Berus Aktif: Sapu tetikus di atas titik untuk ratakan",
    normalMode: "Mod Seretan Titik Tunggal",
  },
  en: {
    title: "Tide Data Quality Control & Editor System",
    subtitle: "Analyze JUPEM tidal observations, graph corrections, smart anomaly detection, and astronomical predictions.",
    station: "Tidal Station",
    month: "Month",
    offset: "Prediction Offset",
    undo: "Undo",
    redo: "Redo",
    resetZoom: "Reset Zoom",
    loadData: "Load & Process Data",
    uploadFile: "Upload JUPEM File",
    dragDrop: "Drag and drop file here, or click to browse",
    observationData: "Observation Data (JUPEM Vertical Format)",
    predictionData: "Astronomical Prediction Data",
    statistics: "Monthly Statistics",
    maxTide: "Maximum High Tide",
    minTide: "Minimum Low Tide",
    msl: "Mean Sea Level (MSL)",
    diurnalRange: "Diurnal Tide Range",
    allMonths: "All Months",
    qcSummary: "Quality Control (QC) Summary",
    autoDetect: "Automated Anomaly Heuristics",
    aiReport: "Gemini AI Validation Report",
    noAnomalies: "No anomalies detected! Data appears clean.",
    anomaliesFound: "suspect anomalies requiring verification.",
    flatlineDesc: "Sensor Flatline - No changes in water level for 4 or more hours.",
    spikeDesc: "Outlier Spike - Sudden change exceeding 50 cm within an hour.",
    boundsDesc: "Out of Safe Bounds - Readings below Chart Datum or excessively high.",
    deviationDesc: "Large Prediction Deviation - Observation vs prediction difference > 80 cm.",
    generateAI: "Generate Gemini AI Quality Report",
    aiAnalyzing: "Gemini is analyzing tidal datasets...",
    quickTools: "Quick Correction & Bulk Processing Tools",
    interpolateSelected: "Linear Interpolation Range",
    smoothSpikes: "Smooth Spikes (Smoothing)",
    applyOffset: "Apply Offset (+50cm)",
    deductOffset: "Deduct Offset (-50cm)",
    snapToPred: "Snap to Prediction Wave",
    resetStation: "Reset to Original Data",
    exportData: "Export Updated JUPEM File",
    manualEditTable: "Manual Spreadsheet Editor (Hourly Grid)",
    hour: "Hour",
    date: "Date",
    observ: "Observ (cm)",
    predict: "Predict (cm)",
    diff: "Diff (cm)",
    historyLog: "Edit History Log",
    noHistory: "No edits performed yet.",
    copied: "Copied to clipboard!",
    downloadSuccess: "File downloaded successfully!",
    stationPreset: "Select Sample Station",
    generateSample: "Generate Sample with Suspect Errors",
    drawMode: "Brush Correction Mode (Click & drag to smooth)",
    drawModeActive: "Brush Mode Active: Wipe cursor over points to smooth them",
    normalMode: "Single Point Drag Mode",
  }
};
