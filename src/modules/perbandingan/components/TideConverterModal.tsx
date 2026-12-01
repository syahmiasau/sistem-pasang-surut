import React, { useState, useMemo } from 'react';
import { TidePoint, Station } from '../types';
import {
  formatToJupem,
  parseJupemVerticalFile,
  parseJupemFormat,
  completeFullYearWithZeroAndDates,
} from '../utils/tideParser';
import {
  StationMslData,
  JupemReportConfig,
  DEFAULT_2017_STATIONS,
  DEFAULT_JUPEM_CONFIG,
  SAMPLE_LUMUT_2023,
} from '../data/defaultJupemMslData';
import {
  convertHourlyPointsToStationMsl,
  parseJupemCsvOrText,
  exportStationsToJupemCsv,
  formatStationToVerticalMslText,
  convertPointsToHorizontal24hCsv,
  convertPointsToTimeSeriesCsv,
  downloadConvertedExcel,
} from '../utils/jupemMslParser';
import { exportJupemReportToPdf, downloadSvgAsFile } from '../utils/pdfGenerator';
import { JupemSvgPage } from './JupemSvgPage';
import { DataEditorModal } from './DataEditorModal';
import { PythonCodeModal } from './PythonCodeModal';
import { AnalysisModal } from './AnalysisModal';
import {
  X,
  RefreshCw,
  Download,
  Copy,
  Check,
  FileSpreadsheet,
  FileCode,
  BarChart2,
  Clipboard,
  Edit3,
  ZoomIn,
  ZoomOut,
  Compass,
  UploadCloud,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Layers,
  Calendar,
  Sparkles,
  BookOpen,
} from 'lucide-react';

interface TideConverterModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: TidePoint[];
  station: Station;
  selectedYear: number | 'ALL';
  onApplyFullYearToWorkspace?: (completedPoints: TidePoint[], year: number, summary: string) => void;
  onOpenPublishBook?: () => void;
}

type ConverterOutputFormat =
  | 'jupem_msl_csv'
  | 'jupem_msl_vertical'
  | 'horizontal_24h'
  | 'timeseries_csv'
  | 'jupem_vertical_ymd'
  | 'jupem_vertical_dmy';

export const TideConverterModal: React.FC<TideConverterModalProps> = ({
  isOpen,
  onClose,
  points,
  station,
  selectedYear,
  onApplyFullYearToWorkspace,
  onOpenPublishBook,
}) => {
  const [activeMainTab, setActiveMainTab] = useState<'converter' | 'msl_chart'>('converter');

  // --- TAB 1: CONVERTER STATE ---
  const [sourceMode, setSourceMode] = useState<'workspace' | 'upload' | 'paste'>('workspace');
  const [uploadedPoints, setUploadedPoints] = useState<TidePoint[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [pastedRawInput, setPastedRawInput] = useState<string>('');
  const [customStationName, setCustomStationName] = useState<string>(station.name.toUpperCase());
  const [customYear, setCustomYear] = useState<number>(
    typeof selectedYear === 'number' ? selectedYear : points[0]?.y || 2026
  );
  const [outputFormat, setOutputFormat] = useState<ConverterOutputFormat>('jupem_vertical_ymd');
  const [matrixUnit, setMatrixUnit] = useState<'cm' | 'm'>('cm');
  const [copiedConverter, setCopiedConverter] = useState<boolean>(false);
  const [fullYearFillMode, setFullYearFillMode] = useState<'zero_pad' | 'tidal_interpolate' | 'linear_interpolate' | 'none'>('zero_pad');
  const [appliedWorkspaceMsg, setAppliedWorkspaceMsg] = useState<string | null>(null);

  // Sync station name and year when opened
  React.useEffect(() => {
    if (isOpen) {
      setCustomStationName(station.name.toUpperCase());
      const yr = typeof selectedYear === 'number' ? selectedYear : points[0]?.y || 2026;
      setCustomYear(yr);
    }
  }, [isOpen, station.name, selectedYear, points]);

  const pastedPoints = useMemo(() => {
    if (!pastedRawInput.trim()) return [];
    const parsedDays = parseJupemVerticalFile(pastedRawInput);
    if (parsedDays.length > 0) {
      const pts: TidePoint[] = [];
      parsedDays.forEach((d) => {
        d.readings.forEach((val, h) => {
          pts.push({
            y: d.year,
            m: d.month,
            d: d.day,
            h,
            val,
            predVal: null,
            label: `${String(d.day).padStart(2, '0')}/${String(d.month).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`,
          });
        });
      });
      return pts;
    }
    return parseJupemFormat(pastedRawInput);
  }, [pastedRawInput]);

  const rawSourcePoints = useMemo(() => {
    if (sourceMode === 'upload' && uploadedPoints.length > 0) return uploadedPoints;
    if (sourceMode === 'paste' && pastedPoints.length > 0) return pastedPoints;
    return points;
  }, [sourceMode, uploadedPoints, pastedPoints, points]);

  // Complete full year with 0 data and missing dates (1 Jan - 31 Dec)
  const fullYearResult = useMemo(() => {
    const mode = fullYearFillMode === 'none' ? 'zero_pad' : fullYearFillMode;
    return completeFullYearWithZeroAndDates(
      rawSourcePoints,
      customYear,
      mode,
      station.id
    );
  }, [rawSourcePoints, customYear, fullYearFillMode, station.id]);

  const activePoints = useMemo(() => {
    if (fullYearFillMode === 'none') return rawSourcePoints;
    return fullYearResult.points;
  }, [fullYearFillMode, rawSourcePoints, fullYearResult]);

  // Convert active hourly points into StationMslData
  const convertedMslStation = useMemo(() => {
    return convertHourlyPointsToStationMsl(activePoints, customStationName || station.name, customYear);
  }, [activePoints, customStationName, station.name, customYear]);

  // Build formatted text output based on selected converter format
  const convertedOutputText = useMemo(() => {
    if (outputFormat === 'jupem_msl_csv') {
      return exportStationsToJupemCsv([convertedMslStation], convertedMslStation.year);
    }
    if (outputFormat === 'jupem_msl_vertical') {
      return formatStationToVerticalMslText(convertedMslStation);
    }
    if (outputFormat === 'horizontal_24h') {
      return convertPointsToHorizontal24hCsv(activePoints, customStationName, matrixUnit);
    }
    if (outputFormat === 'timeseries_csv') {
      return convertPointsToTimeSeriesCsv(activePoints, customStationName);
    }
    if (outputFormat === 'jupem_vertical_ymd') {
      return formatToJupem(activePoints, 'Y,M,D');
    }
    if (outputFormat === 'jupem_vertical_dmy') {
      return formatToJupem(activePoints, 'D,M,Y');
    }
    return '';
  }, [outputFormat, convertedMslStation, activePoints, customStationName, matrixUnit]);

  const handleConverterFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const allParsedPoints: TidePoint[] = [];
    const names: string[] = [];
    let loaded = 0;

    Array.from(files).forEach((file: File) => {
      names.push(file.name);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = (ev.target?.result as string) || '';
        const parsedDays = parseJupemVerticalFile(content);
        if (parsedDays.length > 0) {
          parsedDays.forEach((d) => {
            d.readings.forEach((val, h) => {
              allParsedPoints.push({
                y: d.year,
                m: d.month,
                d: d.day,
                h,
                val,
                predVal: null,
                label: `${String(d.day).padStart(2, '0')}/${String(d.month).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`,
              });
            });
          });
        } else {
          const directPts = parseJupemFormat(content);
          if (directPts.length > 0) {
            allParsedPoints.push(...directPts);
          }
        }
        loaded++;
        if (loaded === files.length) {
          if (allParsedPoints.length > 0) {
            setUploadedPoints(allParsedPoints);
            setUploadedFileName(names.join(', '));
            setSourceMode('upload');
            setCustomYear(allParsedPoints[0].y);
          }
        }
      };
      reader.readAsText(file);
    });
  };

  const handleCopyConverterOutput = () => {
    navigator.clipboard.writeText(convertedOutputText);
    setCopiedConverter(true);
    setTimeout(() => setCopiedConverter(false), 2000);
  };

  const handleDownloadConverterOutput = () => {
    const ext =
      outputFormat === 'jupem_msl_csv' ||
      outputFormat === 'horizontal_24h' ||
      outputFormat === 'timeseries_csv'
        ? 'csv'
        : 'txt';
    const blob = new Blob([convertedOutputText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${customStationName.replace(/\s+/g, '_')}_${convertedMslStation.year}_${outputFormat.toUpperCase()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
    downloadConvertedExcel(
      activePoints,
      convertedMslStation,
      `${customStationName.replace(/\s+/g, '_')}_${convertedMslStation.year}_CONVERTER_JUPEM.xlsx`
    );
  };

  // --- TAB 2: JUPEM MSL CHART & REPORT GENERATOR STATE ---
  const [stations, setStations] = useState<StationMslData[]>([SAMPLE_LUMUT_2023]);
  const [config, setConfig] = useState<JupemReportConfig>(DEFAULT_JUPEM_CONFIG);
  const [selectedPageIndex, setSelectedPageIndex] = useState<number | 'all'>('all');
  const [selectedStationId, setSelectedStationId] = useState<string | undefined>(undefined);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Quick Paste Bar state
  const [isQuickPasteOpen, setIsQuickPasteOpen] = useState<boolean>(false);
  const [quickPasteText, setQuickPasteText] = useState<string>('');
  const [quickMessage, setQuickMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Sub-modals state
  const [isDataModalOpen, setIsDataModalOpen] = useState<boolean>(false);
  const [isPythonModalOpen, setIsPythonModalOpen] = useState<boolean>(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>('');

  const stationsPerPage = config.stationsPerPage || 5;
  const totalPages = Math.max(1, Math.ceil(stations.length / stationsPerPage));

  const getPageStations = (pageIdx: number): StationMslData[] => {
    const start = pageIdx * stationsPerPage;
    return stations.slice(start, start + stationsPerPage);
  };

  const handleSendConvertedToMslChart = (replace: boolean) => {
    if (replace) {
      setStations([convertedMslStation]);
      setConfig((prev) => ({ ...prev, year: convertedMslStation.year, startPageNumber: 1 }));
    } else {
      setStations((prev) => [...prev, convertedMslStation]);
    }
    setActiveMainTab('msl_chart');
  };

  const handleQuickPasteProcess = (replace: boolean) => {
    if (!quickPasteText.trim()) {
      setQuickMessage({ text: 'Sila tampal teks data JUPEM terlebih dahulu.', type: 'error' });
      return;
    }

    try {
      const parsed = parseJupemCsvOrText(quickPasteText, config.year);
      if (parsed.stations.length === 0) {
        setQuickMessage({
          text: 'Ralat: Format tidak dapat dikesan. Sila pastikan sekurang-kurangnya 12 nilai bulanan disertakan (cth: 2.248, -, -, 2.184...).',
          type: 'error',
        });
        return;
      }

      if (replace) {
        setStations(parsed.stations);
        setConfig((prev) => ({ ...prev, year: parsed.detectedYear }));
        setQuickMessage({
          text: `Berjaya menjana graf untuk ${parsed.stations.length} stesen (Tahun ${parsed.detectedYear})!`,
          type: 'success',
        });
      } else {
        setStations((prev) => [...prev, ...parsed.stations]);
        setQuickMessage({
          text: `Berjaya menambah ${parsed.stations.length} stesen baru ke senarai!`,
          type: 'success',
        });
      }

      setTimeout(() => {
        setIsQuickPasteOpen(false);
        setQuickMessage(null);
      }, 1500);
    } catch (err) {
      console.error(err);
      setQuickMessage({ text: 'Ralat memproses data. Sila semak format teks.', type: 'error' });
    }
  };

  const handleExportPdf = async () => {
    try {
      setIsExportingPdf(true);
      setExportProgress('Menyediakan dokumen PDF...');

      const pageIds: string[] = [];
      for (let p = 0; p < totalPages; p++) {
        pageIds.push(`jupem-svg-page-${p}`);
      }

      await exportJupemReportToPdf(
        pageIds,
        `JUPEM_ARAS_LAUT_MIN_${config.year}_${stations.length}_STESEN.pdf`,
        (curr, total) => {
          setExportProgress(`Menjana Halaman ${curr} daripada ${total} (Kualiti Cetakan 300 DPI)...`);
        }
      );

      setExportProgress('Selesai! PDF sedia dimuat turun.');
      setTimeout(() => {
        setIsExportingPdf(false);
        setExportProgress('');
      }, 1500);
    } catch (err) {
      console.error(err);
      setIsExportingPdf(false);
    }
  };

  const handleExportSingleSvg = (pageIdx: number) => {
    downloadSvgAsFile(
      `jupem-svg-page-${pageIdx}`,
      `JUPEM_MSL_${config.year}_Page_${config.startPageNumber + pageIdx}.svg`
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="bg-stone-100 w-full max-w-7xl h-[94vh] rounded-2xl shadow-2xl border border-slate-700 flex flex-col overflow-hidden">
        {/* TOP MODAL HEADER & MODE SWITCHER */}
        <div className="bg-stone-950 text-white px-5 py-3.5 border-b border-stone-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base tracking-tight text-white">
                  CONVERTER DATA PASANG SURUT &amp; JUPEM MSL
                </h2>
                <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 bg-blue-900/80 text-blue-300 rounded border border-blue-700/50">
                  Piawaian JUPEM / NHC
                </span>
              </div>
              <p className="text-[11px] text-stone-400 font-mono">
                Penukar Format Data Cerapan (cm ↔ meter, CSV, Excel, 24-Jam) &amp; Penjana Carta Aras Laut Min Bulanan (MSL)
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-2">
            <div className="flex bg-stone-900 p-1 rounded-xl border border-stone-800">
              <button
                onClick={() => setActiveMainTab('converter')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeMainTab === 'converter'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>1. Converter Format &amp; Unit</span>
              </button>
              <button
                onClick={() => setActiveMainTab('msl_chart')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeMainTab === 'msl_chart'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>2. Carta &amp; Laporan JUPEM MSL</span>
              </button>
            </div>

            {onOpenPublishBook && (
              <button
                onClick={onOpenPublishBook}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white shadow-md border border-amber-500/50"
                title="Buka Penghasilan Buku Jadual Pasang Surut Rasmi JUPEM (A4 PDF)"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>📖 Terbitkan Buku Pasang Surut (A4 PDF)</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition cursor-pointer"
              title="Tutup Converter"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* TAB 1: MULTI-FORMAT TIDE CONVERTER & HOURLY-TO-MSL CALCULATOR       */}
        {/* =================================================================== */}
        {activeMainTab === 'converter' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50 text-slate-800">
            {/* Step 1: Data Source & Station Info */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Source selection card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase text-blue-600 tracking-wider">
                    Langkah 1 • Sumber Data Cerapan
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 mt-0.5">
                    Pilih Sumber Data untuk Ditukar
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSourceMode('workspace')}
                    className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                      sourceMode === 'workspace'
                        ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[11px] font-bold">📊 Workspace</div>
                    <div className="text-[9.5px] font-mono text-slate-500 mt-0.5 truncate">
                      {points.length} titik
                    </div>
                  </button>

                  <label
                    className={`p-2 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                      sourceMode === 'upload'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[11px] font-bold flex items-center gap-1">
                      <UploadCloud className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>Fail</span>
                    </div>
                    <div className="text-[9.5px] font-mono text-slate-500 mt-0.5 truncate">
                      {uploadedFileName ? uploadedFileName : '.OBS / .SH / .txt'}
                    </div>
                    <input
                      type="file"
                      multiple
                      accept=".txt,.obs,.OBS,.sh,.SH,.pre,.PRE,.dat"
                      onChange={handleConverterFileUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setSourceMode('paste')}
                    className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                      sourceMode === 'paste'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[11px] font-bold">📋 Tampal</div>
                    <div className="text-[9.5px] font-mono text-slate-500 mt-0.5 truncate">
                      {pastedPoints.length > 0 ? `${pastedPoints.length} titik` : 'Teks Tak Cukup'}
                    </div>
                  </button>
                </div>

                {sourceMode === 'paste' && (
                  <div className="pt-1">
                    <textarea
                      value={pastedRawInput}
                      onChange={(e) => {
                        setPastedRawInput(e.target.value);
                        const parsed = parseJupemVerticalFile(e.target.value);
                        if (parsed.length > 0 && parsed[0].year >= 1800) {
                          setCustomYear(parsed[0].year);
                        }
                      }}
                      rows={3}
                      placeholder="Tampal data cerapan yang tak cukup tarikh / tak cukup data di sini (cth: 2026,1,1 ...)"
                      className="w-full p-2 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg border border-slate-700 focus:outline-none"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">
                      Nama Stesen:
                    </label>
                    <input
                      type="text"
                      value={customStationName}
                      onChange={(e) => setCustomStationName(e.target.value.toUpperCase())}
                      className="w-full mt-0.5 px-2.5 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold text-slate-800 uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">
                      Tahun Sasaran:
                    </label>
                    <input
                      type="number"
                      value={customYear}
                      onChange={(e) => setCustomYear(parseInt(e.target.value, 10) || 2026)}
                      className="w-full mt-0.5 px-2.5 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Output Format Selection Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs lg:col-span-2 flex flex-col justify-between gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase text-emerald-600 tracking-wider">
                      Langkah 2 • Format Sasaran Converter
                    </span>
                    <h3 className="text-sm font-bold text-slate-800 mt-0.5">
                      Pilih Jenis Tukaran Format &amp; Unit Data Pasang Surut
                    </h3>
                  </div>

                  {outputFormat === 'horizontal_24h' && (
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-mono">
                      <span className="text-[10px] text-slate-500 px-1.5">Unit:</span>
                      <button
                        type="button"
                        onClick={() => setMatrixUnit('cm')}
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          matrixUnit === 'cm' ? 'bg-blue-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        cm
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatrixUnit('m')}
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          matrixUnit === 'm' ? 'bg-blue-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        meter (m)
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      id: 'jupem_msl_csv',
                      title: '📊 JUPEM MSL Bulanan & Tahunan (CSV)',
                      desc: 'Tukar cerapan jam (cm) ke Purata MSL Bulanan (meter) + Status Hari Hilang',
                    },
                    {
                      id: 'jupem_msl_vertical',
                      title: '📋 JUPEM MSL 12 Bulan Menegak',
                      desc: 'Format ringkas JAN - DIS dalam unit meter (m) untuk laporan cepat',
                    },
                    {
                      id: 'horizontal_24h',
                      title: '🗓️ Jadual Melintang 24-Jam (CSV)',
                      desc: 'Matriks Tarikh × Jam 00:00 hingga 23:00 berserta Purata Harian',
                    },
                    {
                      id: 'timeseries_csv',
                      title: '📈 Siri Masa Hidrografi (CSV)',
                      desc: 'Timestamp, Cerapan (cm & m), Ramalan (cm & m), dan Sisihan',
                    },
                    {
                      id: 'jupem_vertical_ymd',
                      title: '📄 JUPEM Menegak Rasmi (Y,M,D)',
                      desc: 'Format menegak rasmi JUPEM 8-baris per hari (Tahun,Bulan,Hari)',
                    },
                    {
                      id: 'jupem_vertical_dmy',
                      title: '📄 JUPEM Menegak (D,M,Y)',
                      desc: 'Format menegak 8-baris per hari dengan kepala (Hari,Bulan,Tahun)',
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOutputFormat(item.id as ConverterOutputFormat)}
                      className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                        outputFormat === item.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{item.title}</div>
                      <div
                        className={`text-[10px] mt-0.5 leading-snug ${
                          outputFormat === item.id ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Option for Incomplete SHD Data -> Keep Original Data, Only Interpolate Missing Dates */}
            <div className="bg-white p-4 rounded-xl border-2 border-indigo-200 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Langkah 3 • Pilihan Data SHD Tak Cukup (Jangan Ubah Data Asal — Hanya Interpolasi Tarikh Takde)</span>
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 mt-0.5">
                    Kekalkan 100% Data Cerapan Asal (Jangan Ubah) &amp; Interpolasikan Tarikh SHD yang Tiada (1 Jan – 31 Dis {customYear})
                  </h3>
                </div>

                {onApplyFullYearToWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      const modeToUse = fullYearFillMode === 'none' ? 'zero_pad' : fullYearFillMode;
                      const res = completeFullYearWithZeroAndDates(rawSourcePoints, customYear, modeToUse, station.id);
                      setFullYearFillMode(modeToUse);
                      const label =
                        modeToUse === 'tidal_interpolate'
                          ? `Interpolasi Pasang Surut Tarikh Takde ${res.year} (Data Asal Kekal: ${res.existingPointsKeptCount} Jam)`
                          : modeToUse === 'linear_interpolate'
                          ? `Interpolasi Linear Tarikh Takde ${res.year} (Data Asal Kekal: ${res.existingPointsKeptCount} Jam)`
                          : `Kekalkan Data Asal & Cukupkan Setahun Nilai 0 (${res.year}: ${res.totalDaysInYear} Hari)`;
                      onApplyFullYearToWorkspace(res.points, res.year, label);
                      setAppliedWorkspaceMsg(
                        `✅ Data cerapan asal (${res.existingPointsKeptCount} jam) dikekalkan 100% tepat tanpa ubahan! Hanya tarikh & jam SHD yang tiada (${res.addedDatesCount} tarikh, ${modeToUse === 'tidal_interpolate' ? res.tidalInterpolatedCount : modeToUse === 'linear_interpolate' ? res.linearInterpolatedCount : res.missingHoursFilledZeroCount} jam) telah diinterpolasikan untuk melengkapkan setahun (${res.totalDaysInYear} hari) bagi Tahun ${res.year}!`
                      );
                      setTimeout(() => setAppliedWorkspaceMsg(null), 5000);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Kekalkan Data Asal &amp; Cukupkan Setahun Penuh</span>
                  </button>
                )}
              </div>

              {appliedWorkspaceMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-mono font-bold">
                  {appliedWorkspaceMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFullYearFillMode('tidal_interpolate')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    fullYearFillMode === 'tidal_interpolate'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>1. Interpolasi Pasang Surut</span>
                    {fullYearFillMode === 'tidal_interpolate' && (
                      <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">DISYORKAN</span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] mt-1 leading-snug ${
                      fullYearFillMode === 'tidal_interpolate' ? 'text-indigo-100' : 'text-slate-500'
                    }`}
                  >
                    <strong>Data asal tidak diubah</strong> (100% kekal). Hanya tarikh &amp; jam SHD yang tiada diinterpolasikan mengikut ramalan astronomi semulajadi pasang surut bagi stesen {station.name}.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFullYearFillMode('linear_interpolate')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    fullYearFillMode === 'linear_interpolate'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>2. Interpolasi Linear</span>
                    {fullYearFillMode === 'linear_interpolate' && (
                      <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">AKTIF</span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] mt-1 leading-snug ${
                      fullYearFillMode === 'linear_interpolate' ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    <strong>Data asal tidak diubah</strong>. Hanya sela tarikh &amp; jam SHD yang tiada disambungkan secara linear di antara titik cerapan yang wujud.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFullYearFillMode('zero_pad')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    fullYearFillMode === 'zero_pad'
                      ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>3. Sifarkan (Isi Nilai 0)</span>
                    {fullYearFillMode === 'zero_pad' && (
                      <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">AKTIF</span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] mt-1 leading-snug ${
                      fullYearFillMode === 'zero_pad' ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    <strong>Data asal tidak diubah</strong>. Hanya tarikh &amp; jam SHD yang tiada diisi nilai <strong>0</strong> (ringkasan <code>0,0</code> mengikut format rasmi JUPEM).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFullYearFillMode('none')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    fullYearFillMode === 'none'
                      ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>4. Tarikh Asal Sahaja</span>
                    {fullYearFillMode === 'none' && (
                      <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">AKTIF</span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] mt-1 leading-snug ${
                      fullYearFillMode === 'none' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Hanya eksport tarikh yang wujud dalam fail SHD ({fullYearResult.existingDatesCount} hari) tanpa melengkapkan 365/366 hari.
                  </p>
                </button>
              </div>

              {/* Live Summary Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs font-mono">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
                  <div className="text-[10px] text-emerald-700 uppercase font-bold">Data Asal Dikekalkan</div>
                  <div className="text-sm font-bold text-emerald-900 mt-0.5">
                    {fullYearResult.existingPointsKeptCount} Jam (100% Asal)
                  </div>
                </div>
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg px-3 py-2">
                  <div className="text-[10px] text-indigo-700 uppercase font-bold">Tarikh Ditambah (Setahun)</div>
                  <div className="text-sm font-bold text-indigo-900 mt-0.5">
                    +{fullYearFillMode === 'none' ? 0 : fullYearResult.addedDatesCount} Hari
                  </div>
                </div>
                <div className="bg-purple-50/70 border border-purple-200 rounded-lg px-3 py-2">
                  <div className="text-[10px] text-purple-800 uppercase font-bold">
                    {fullYearFillMode === 'tidal_interpolate' ? 'Jam Diinterpolasi Pasang Surut' : fullYearFillMode === 'linear_interpolate' ? 'Jam Diinterpolasi Linear' : 'Jam Diisi 0'}
                  </div>
                  <div className="text-sm font-bold text-purple-900 mt-0.5">
                    {fullYearFillMode === 'none' ? 0 : fullYearFillMode === 'tidal_interpolate' ? fullYearResult.tidalInterpolatedCount : fullYearFillMode === 'linear_interpolate' ? fullYearResult.linearInterpolatedCount : fullYearResult.missingHoursFilledZeroCount} Jam
                  </div>
                </div>
                <div className="bg-slate-100 border border-slate-200 rounded-lg px-3 py-2">
                  <div className="text-[10px] text-slate-600 uppercase font-bold">Jumlah Rekod Setahun</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    {activePoints.length} Jam ({Math.round(activePoints.length / 24)} Hari)
                  </div>
                </div>
              </div>
            </div>

            {/* Automatic Monthly MSL Summary Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wide font-mono">
                    Hasil Tukaran Automatik: Data Jam (cm) → Aras Laut Min Bulanan (MSL Meter) [{convertedMslStation.name} • {convertedMslStation.year}]
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendConvertedToMslChart(true)}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <span>Jana Carta Rasmi JUPEM MSL</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendConvertedToMslChart(false)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    + Tambah ke Senarai Carta MSL
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2">Bulan</th>
                      <th className="px-3 py-2 text-center">Jumlah Hari</th>
                      <th className="px-3 py-2 text-center">Hari Sah</th>
                      <th className="px-3 py-2 text-center">Hari Hilang</th>
                      <th className="px-3 py-2 text-right">Purata Mentah (m)</th>
                      <th className="px-3 py-2 text-right">Nilai Format JUPEM</th>
                      <th className="px-3 py-2 text-center">Status Piawaian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {convertedMslStation.months.map((m) => (
                      <tr key={m.monthCode} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 font-bold text-slate-800">
                          {m.monthIndex + 1}. {m.monthCode}
                        </td>
                        <td className="px-3 py-1.5 text-center text-slate-600">{m.totalDays}</td>
                        <td className="px-3 py-1.5 text-center text-emerald-700 font-bold">{m.validDays}</td>
                        <td className="px-3 py-1.5 text-center text-rose-600 font-bold">{m.missingDays}</td>
                        <td className="px-3 py-1.5 text-right text-slate-600">
                          {(m.rawMeanMeter ?? 0).toFixed(3)} m
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold text-blue-700">
                          {m.isUnobtainable || m.value === null ? '-' : `${m.value.toFixed(3)} m`}
                        </td>
                        <td className="px-3 py-1.5 text-center">
                          {m.isUnobtainable ? (
                            <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[10px] font-bold">
                              unobtainable (≥10 hari hilang)
                            </span>
                          ) : m.isMissingLessThan10 ? (
                            <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-bold">
                              ◯ separa (&lt;10 hari hilang)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">
                              ● complete (lengkap)
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Converted Text Preview & Export Buttons */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase font-mono text-slate-800">
                    Pratonton Teks / Fail Output Converter
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Salin teks di bawah atau muat turun terus sebagai fail CSV, TXT, atau Microsoft Excel (.xlsx).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyConverterOutput}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedConverter ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                    )}
                    <span>{copiedConverter ? 'Tersalin!' : 'Salin Output'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadConverterOutput}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Muat Turun Fail (.csv / .txt)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadExcel}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Eksport Buku Kerja Excel (.xlsx)</span>
                  </button>
                </div>
              </div>

              <textarea
                readOnly
                value={convertedOutputText}
                rows={10}
                className="w-full p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-lg border border-slate-800 focus:outline-none select-all"
              />
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: JUPEM MSL CHART & REPORT GENERATOR                           */}
        {/* =================================================================== */}
        {activeMainTab === 'msl_chart' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-stone-200/90 text-stone-900">
            {/* Sub-header Toolbar */}
            <div className="bg-stone-900 text-stone-100 px-4 py-2.5 border-b border-stone-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setStations([convertedMslStation]);
                    setConfig((c) => ({ ...c, year: convertedMslStation.year, startPageNumber: 1 }));
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer"
                  title="Jana carta MSL terus daripada data cerapan stesen semasa"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Guna Data Cerapan Semasa ({convertedMslStation.name})</span>
                </button>

                <button
                  onClick={() => setIsQuickPasteOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-xs transition cursor-pointer ${
                    isQuickPasteOpen
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-amber-600/20 text-amber-300 border border-amber-500/40 hover:bg-amber-600/30'
                  }`}
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  <span>Tampal Data Mentah</span>
                  {isQuickPasteOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => setIsDataModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-700 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Editor &amp; Tambah Stesen</span>
                </button>

                <button
                  onClick={() => setIsAnalysisModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-700 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  <BarChart2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Statistik</span>
                </button>

                <button
                  onClick={() => setIsPythonModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-emerald-400 border border-stone-700 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Python</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-700 text-white rounded-lg text-xs font-extrabold shadow-sm transition cursor-pointer"
                >
                  {isExportingPdf ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingPdf ? 'Mengeksport...' : 'Eksport PDF'}</span>
                </button>
              </div>
            </div>

            {/* Expandable Quick Paste Drawer */}
            {isQuickPasteOpen && (
              <div className="bg-stone-900 border-b border-stone-700 text-stone-100 px-5 py-3.5 shadow-lg shrink-0">
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clipboard className="w-4 h-4 text-amber-400" />
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                        Tampal Data Teks / CSV JUPEM (Segera)
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setQuickPasteText(
                            exportStationsToJupemCsv([SAMPLE_LUMUT_2023], 2023)
                          );
                        }}
                        className="px-2 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Lumut 2023
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickPasteText(formatStationToVerticalMslText(SAMPLE_LUMUT_2023));
                        }}
                        className="px-2 py-1 bg-stone-800 hover:bg-stone-700 text-amber-300 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        12 Bulan Menegak
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickPasteText(
                            `LUMUT, 2.248, -, -, 2.184, 2.335, 2.319, 2.310, 2.269, 2.250, -, -, -`
                          );
                        }}
                        className="px-2 py-1 bg-stone-800 hover:bg-stone-700 text-cyan-300 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        1 Baris Ringkas
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStations(DEFAULT_2017_STATIONS);
                          setConfig((c) => ({ ...c, year: 2017, startPageNumber: 11 }));
                          setIsQuickPasteOpen(false);
                        }}
                        className="px-2 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Pulihkan 18 Stesen 2017
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={quickPasteText}
                    onChange={(e) => setQuickPasteText(e.target.value)}
                    placeholder="Tampal teks data stesen JUPEM di sini..."
                    rows={4}
                    className="w-full p-2.5 bg-stone-950 text-emerald-400 font-mono text-xs rounded-lg border border-stone-700 focus:outline-hidden focus:border-blue-500"
                  />

                  {quickMessage && (
                    <div
                      className={`p-2 rounded text-xs font-semibold flex items-center gap-2 ${
                        quickMessage.type === 'success'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-red-950 text-red-300 border border-red-800'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{quickMessage.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-stone-400">
                      Data diproses mengikut piawaian JUPEM (garis putus jika ≥10 hari hilang, bulatan putih jika &lt;10 hari).
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuickPasteProcess(true)}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-extrabold shadow-sm transition cursor-pointer"
                      >
                        Jana Graf untuk Stesen Ini Sahaja
                      </button>

                      <button
                        onClick={() => handleQuickPasteProcess(false)}
                        className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-600 rounded-lg text-xs font-bold transition cursor-pointer"
                      >
                        + Tambah ke Senarai
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Page & Scale Controls Ribbon */}
            <div className="bg-white border-b border-stone-300 px-5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-stone-700 uppercase tracking-wider text-[11px]">
                  Paparan:
                </span>
                <div className="inline-flex rounded-lg border border-stone-300 p-0.5 bg-stone-100 text-stone-700">
                  <button
                    onClick={() => setSelectedPageIndex('all')}
                    className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                      selectedPageIndex === 'all'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'hover:text-stone-900'
                    }`}
                  >
                    Semua Halaman ({totalPages})
                  </button>
                  {Array.from({ length: totalPages }).map((_, pIdx) => (
                    <button
                      key={pIdx}
                      onClick={() => setSelectedPageIndex(pIdx)}
                      className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                        selectedPageIndex === pIdx
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'hover:text-stone-900'
                      }`}
                    >
                      Hal. {config.startPageNumber + pIdx}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 bg-stone-100 p-0.5 rounded-lg border border-stone-300">
                  <button
                    onClick={() => {
                      setStations([SAMPLE_LUMUT_2023]);
                      setConfig((c) => ({ ...c, year: 2023, startPageNumber: 1 }));
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-md font-bold transition cursor-pointer ${
                      stations.length === 1 && stations[0].name === 'LUMUT' && config.year === 2023
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-900'
                    }`}
                  >
                    LUMUT 2023
                  </button>
                  <button
                    onClick={() => {
                      setStations(DEFAULT_2017_STATIONS);
                      setConfig((c) => ({ ...c, year: 2017, startPageNumber: 11 }));
                    }}
                    className={`px-2.5 py-1 text-[11px] rounded-md font-bold transition cursor-pointer ${
                      stations.length === 18 && config.year === 2017
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-900'
                    }`}
                  >
                    18 Stesen 2017
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-bold">Tahun:</span>
                  <input
                    type="number"
                    value={config.year}
                    onChange={(e) =>
                      setConfig({ ...config, year: parseInt(e.target.value, 10) || 2023 })
                    }
                    className="w-18 bg-stone-50 border border-stone-300 rounded px-2 py-0.5 font-bold text-stone-900"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-bold">No. Hal. Mula:</span>
                  <input
                    type="number"
                    min="1"
                    value={config.startPageNumber}
                    onChange={(e) =>
                      setConfig({ ...config, startPageNumber: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-14 bg-stone-50 border border-stone-300 rounded px-2 py-0.5 font-bold text-stone-900"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-bold">Stesen/Hal:</span>
                  <select
                    value={config.stationsPerPage}
                    onChange={(e) =>
                      setConfig({ ...config, stationsPerPage: parseInt(e.target.value, 10) || 5 })
                    }
                    className="bg-stone-50 border border-stone-300 rounded px-2 py-0.5 font-bold text-stone-900"
                  >
                    <option value={1}>1 Stesen</option>
                    <option value={2}>2 Stesen</option>
                    <option value={3}>3 Stesen</option>
                    <option value={4}>4 Stesen</option>
                    <option value={5}>5 Stesen (Piawaian)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 bg-stone-100 border border-stone-300 rounded-lg p-0.5">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(z - 15, 60))}
                    className="p-1 hover:bg-white rounded text-stone-700 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1 text-[11px] font-mono font-bold text-stone-700 w-11 text-center">
                    {zoomLevel}%
                  </span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(z + 15, 150))}
                    className="p-1 hover:bg-white rounded text-stone-700 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {isExportingPdf && (
              <div className="bg-blue-600 text-white text-xs font-bold py-2 px-4 text-center flex items-center justify-center gap-2 shrink-0">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{exportProgress}</span>
              </div>
            )}

            {/* Main A4 SVG Presentation Stage */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
              <div
                className="w-full flex flex-col items-center gap-10 transition-all duration-200"
                style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
              >
                {selectedPageIndex === 'all' ? (
                  Array.from({ length: totalPages }).map((_, pIdx) => {
                    const pageStations = getPageStations(pIdx);
                    const pageNum = config.startPageNumber + pIdx;

                    return (
                      <div key={pIdx} className="w-full max-w-[800px] flex flex-col gap-2">
                        <div className="flex items-center justify-between text-xs text-stone-600 px-1 font-semibold">
                          <span>
                            Dokumen JUPEM: Halaman {pageNum} ({pageStations.length} Stesen)
                          </span>
                          <button
                            onClick={() => handleExportSingleSvg(pIdx)}
                            className="text-blue-700 hover:text-blue-900 font-bold cursor-pointer"
                          >
                            Muat Turun SVG
                          </button>
                        </div>

                        <JupemSvgPage
                          svgId={`jupem-svg-page-${pIdx}`}
                          stations={pageStations}
                          pageNumber={pageNum}
                          config={config}
                          selectedStationId={selectedStationId}
                          onSelectStation={(id) => {
                            setSelectedStationId(id);
                            setIsDataModalOpen(true);
                          }}
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="w-full max-w-[800px] flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-stone-600 px-1 font-semibold">
                      <span>
                        Dokumen JUPEM: Halaman {config.startPageNumber + selectedPageIndex} (
                        {getPageStations(selectedPageIndex).length} Stesen)
                      </span>
                      <button
                        onClick={() => handleExportSingleSvg(selectedPageIndex)}
                        className="text-blue-700 hover:text-blue-900 font-bold cursor-pointer"
                      >
                        Muat Turun SVG Halaman Ini
                      </button>
                    </div>

                    <JupemSvgPage
                      svgId={`jupem-svg-page-${selectedPageIndex}`}
                      stations={getPageStations(selectedPageIndex)}
                      pageNumber={config.startPageNumber + selectedPageIndex}
                      config={config}
                      selectedStationId={selectedStationId}
                      onSelectStation={(id) => {
                        setSelectedStationId(id);
                        setIsDataModalOpen(true);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sub-modals for JUPEM MSL Chart */}
        <DataEditorModal
          isOpen={isDataModalOpen}
          onClose={() => setIsDataModalOpen(false)}
          stations={stations}
          onSaveStations={(updated, newYear) => {
            setStations(updated);
            if (newYear) {
              setConfig((prev) => ({ ...prev, year: newYear }));
            }
          }}
          year={config.year}
          onYearChange={(newYear) => setConfig({ ...config, year: newYear })}
        />

        <PythonCodeModal
          isOpen={isPythonModalOpen}
          onClose={() => setIsPythonModalOpen(false)}
          stations={stations}
          config={config}
        />

        <AnalysisModal
          isOpen={isAnalysisModalOpen}
          onClose={() => setIsAnalysisModalOpen(false)}
          stations={stations}
          year={config.year}
        />
      </div>
    </div>
  );
};
