import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  Anchor, 
  RotateCcw, 
  HelpCircle, 
  ArrowLeftRight, 
  Sliders, 
  UploadCloud, 
  Download, 
  Check, 
  Copy, 
  Compass, 
  FileCheck, 
  Flame, 
  Database,
  Undo2,
  Redo2,
  Table,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  Crosshair,
  FileSpreadsheet,
  Grid,
  TrendingUp,
  Info,
  Sparkles,
  Calendar,
  Layers,
  BookOpen,
  X,
  FileCheck2
} from 'lucide-react';

import { 
  TidePoint, 
  Language, 
  TRANSLATIONS, 
  Station, 
  EditHistoryItem 
} from './types';

import { MALAYSIA_STATIONS, generateMonthData, generateAstronomicalPrediction } from './data/samples';
import { 
  parseJupemFormat, 
  formatToJupem, 
  detectAnomalies, 
  parseJupemVerticalFile, 
  JupemParsedDay, 
  completeFullYearWithZeroAndDates,
  buildYearFromObsAndPre,
  assessDataHealth,
  validateShdFormat
} from './utils/tideParser';
import TideChart from './components/TideChart';
import TideTable from './components/TideTable';
import QCPanel from './components/QCPanel';
import JupemPublishModal from './components/JupemPublishModal';
import { TideConverterModal } from './components/TideConverterModal';
import { ShdValidationModal } from './components/ShdValidationModal';

export default function App({ isActive = true }: { isActive?: boolean } = {}) {
  // Application Language
  const [lang, setLang] = useState<Language>('ms');
  const t = TRANSLATIONS[lang];

  // Selected station, month & year
  const [selectedStation, setSelectedStation] = useState<Station>(MALAYSIA_STATIONS[0]);
  const [selectedMonth, setSelectedMonth] = useState<number>(7); // July default
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>(2026); // 2026 default or 'ALL'
  // Bulan terpilih mesti dipadankan bersama tahun: data merentas tahun (cth. Dis 2024 & Dis 2025)
  // tidak boleh bercampur dalam paparan / semakan / eksport bulan yang sama.
  const isInSelectedMonth = (p: { y: number; m: number }) =>
    p.m === selectedMonth && (selectedYear === 'ALL' || p.y === selectedYear);
  const [availableYears, setAvailableYears] = useState<number[]>([
    1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030
  ]);
  const [showCustomYearModal, setShowCustomYearModal] = useState<boolean>(false);
  const [yearModalTab, setYearModalTab] = useState<'all' | 'range' | 'single'>('range');
  const [rangeStartYear, setRangeStartYear] = useState<number>(2020);
  const [rangeEndYear, setRangeEndYear] = useState<number>(2026);
  const [customYearInput, setCustomYearInput] = useState<string>("");
  const [quickYearInput, setQuickYearInput] = useState<string>("2026");
  const [injectErrors, setInjectErrors] = useState<boolean>(false);
  const [isConverterOpen, setIsConverterOpen] = useState<boolean>(false);

  // Graph View Modes: 'year' | 'month' | 'day' | 'range'
  const [graphViewMode, setGraphViewMode] = useState<'year' | 'month' | 'day' | 'range'>('month');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [customStartMonth, setCustomStartMonth] = useState<number>(7);
  const [customStartDay, setCustomStartDay] = useState<number>(1);
  const [customEndMonth, setCustomEndMonth] = useState<number>(7);
  const [customEndDay, setCustomEndDay] = useState<number>(15);

  // Keep custom range states updated with selectedMonth
  useEffect(() => {
    setCustomStartMonth(selectedMonth);
    setCustomEndMonth(selectedMonth);
    setSelectedDay(1);
  }, [selectedMonth]);

  // Core Data points
  const [points, setPoints] = useState<TidePoint[]>([]);
  const [rawText, setRawText] = useState<string>("");
  const [rawTextScope, setRawTextScope] = useState<'month' | 'year'>('month');
  const [exportDateFormat, setExportDateFormat] = useState<'Y,M,D' | 'D,M,Y' | 'SHD_VERTICAL'>('SHD_VERTICAL');

  // UI state
  const [graphDisplayMode, setGraphDisplayMode] = useState<'all' | 'obs' | 'pred'>('all');
  const [isHealthBannerDismissed, setIsHealthBannerDismissed] = useState<boolean>(false);
  const [isShdModalOpen, setIsShdModalOpen] = useState<boolean>(false);
  const [drawMode, setDrawMode] = useState<boolean>(false); // Single drag (false) vs Brush (true)
  const [isSelectMode, setIsSelectMode] = useState<boolean>(false); // Multi-point selection mode
  const [predOffset, setPredOffset] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [dragOverActive, setDragOverActive] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [importMode, setImportMode] = useState<'overwrite' | 'merge_missing'>('overwrite');

  // Auto-reset banner dismissal when user switches month or data changes
  useEffect(() => {
    setIsHealthBannerDismissed(false);
  }, [selectedMonth, points.length]);

  // Undo / Redo history state
  const [history, setHistory] = useState<EditHistoryItem[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Bulk Interpolation States
  const [intStartDay, setIntStartDay] = useState<number>(18);
  const [intStartHour, setIntStartHour] = useState<number>(4);
  const [intEndDay, setIntEndDay] = useState<number>(18);
  const [intEndHour, setIntEndHour] = useState<number>(11);

  // JUPEM Annual Data Merger States
  const [isMergerOpen, setIsMergerOpen] = useState<boolean>(false);
  const [isPublishOpen, setIsPublishOpen] = useState<boolean>(false);
  const [preFileList, setPreFileList] = useState<{ name: string; content: string }[]>([]);
  const [obsFileList, setObsFileList] = useState<{ name: string; content: string }[]>([]);
  const [mergeYear, setMergeYear] = useState<number>(2026);
  const [mergeFillMode, setMergeFillMode] = useState<'zero_pad' | 'tidal_interpolate' | 'linear_interpolate'>('zero_pad');
  const [autoFillPredictions] = useState<boolean>(false);
  const [mergedResults, setMergedResults] = useState<{
    points: TidePoint[];
    year: number;
    preCount: number;
    obsCount: number;
    zeroFilledCount?: number;
    addedDatesCount?: number;
  } | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const notify = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => prev && prev.message === message ? null : prev);
    }, 5500);
  };

  const isUserDataRef = useRef<boolean>(false);
  const prevStationIdRef = useRef<string>(selectedStation.id);

  // Salinan ringan titik data untuk sejarah Undo/Redo (jauh lebih pantas & jimat daripada JSON.parse(JSON.stringify(...)))
  const snapshotPoints = (pts: TidePoint[]): TidePoint[] => pts.map(p => ({ ...p }));
  // Had sejarah: setiap langkah menyimpan semua titik (8,760 sejam bagi setahun); tanpa had, banyak
  // tahun + banyak suntingan memenuhkan memori pelayar dan aplikasi jadi perlahan / tergantung.
  const MAX_HISTORY = 30;
  // Graf dilukis ikut urutan titik: pastikan sentiasa kronologi (tahun → bulan → hari → jam)
  const sortChrono = (pts: TidePoint[]): TidePoint[] => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (a.y > b.y || (a.y === b.y && (a.m > b.m || (a.m === b.m && (a.d > b.d || (a.d === b.d && a.h > b.h)))))) {
        return [...pts].sort((x, y) => x.y - y.y || x.m - y.m || x.d - y.d || x.h - y.h);
      }
    }
    return pts;
  };

  // Ruang kerja setiap stesen disimpan semasa bertukar stesen (data, sejarah, tahun, fail gabungan),
  // supaya data stesen A tidak hilang dan fail stesen A tidak tergabung ke dalam stesen B.
  type StationWorkspace = {
    points: TidePoint[];
    history: EditHistoryItem[];
    historyIndex: number;
    availableYears: number[];
    selectedYear: number | 'ALL';
    selectedMonth: number;
    preFileList: { name: string; content: string }[];
    obsFileList: { name: string; content: string }[];
    mergedResults: typeof mergedResults;
  };
  const stationWorkspacesRef = useRef<Map<string, StationWorkspace>>(new Map());

  // --- Initial Data Load & Station Switch ---
  useEffect(() => {
    if (prevStationIdRef.current !== selectedStation.id) {
      const prevId = prevStationIdRef.current;
      // Simpan ruang kerja stesen sebelumnya jika ia mengandungi data pengguna
      if (isUserDataRef.current) {
        stationWorkspacesRef.current.set(prevId, {
          points, history, historyIndex, availableYears, selectedYear, selectedMonth,
          preFileList, obsFileList, mergedResults,
        });
      }
      prevStationIdRef.current = selectedStation.id;
      setMergeError(null);
      const saved = stationWorkspacesRef.current.get(selectedStation.id);
      if (saved) {
        isUserDataRef.current = true;
        setPoints(saved.points);
        setHistory(saved.history);
        setHistoryIndex(saved.historyIndex);
        setAvailableYears(saved.availableYears);
        setSelectedYear(saved.selectedYear);
        setQuickYearInput(String(saved.selectedYear === 'ALL' ? '' : saved.selectedYear));
        setSelectedMonth(saved.selectedMonth);
        setPreFileList(saved.preFileList);
        setObsFileList(saved.obsFileList);
        setMergedResults(saved.mergedResults);
        notify(
          lang === 'ms'
            ? `🔁 Data stesen ${selectedStation.name} yang anda proses tadi dipulihkan.`
            : `🔁 Restored the data you were working on for ${selectedStation.name}.`,
          'info'
        );
      } else {
        isUserDataRef.current = false;
        // Fail gabungan stesen lain tidak dibawa ke stesen baharu
        setPreFileList([]);
        setObsFileList([]);
        setMergedResults(null);
        loadStationYear(selectedStation.id, selectedYear, injectErrors);
        if (stationWorkspacesRef.current.has(prevId)) {
          notify(
            lang === 'ms'
              ? `💾 Data stesen sebelumnya disimpan. Pilih semula stesen itu untuk menyambung.`
              : `💾 The previous station's data was kept. Select it again to continue.`,
            'info'
          );
        }
      }
    } else if (points.length === 0) {
      loadStationYear(selectedStation.id, selectedYear, injectErrors);
    }
  }, [selectedStation.id, injectErrors]);

  useEffect(() => {
    if (points.length > 0) {
      if (rawTextScope === 'year') {
        setRawText(formatToJupem(points, exportDateFormat));
      } else {
        const monthPoints = points.filter(p => isInSelectedMonth(p));
        setRawText(formatToJupem(monthPoints, exportDateFormat));
      }
    }
  }, [selectedMonth, selectedYear, rawTextScope, exportDateFormat, points]);

  const loadStationYear = (stationId: string, yearChoice: number | 'ALL', withErrors: boolean) => {
    let targetYears: number[] = [];
    if (yearChoice === 'ALL') {
      // Load all available years in current workspace or default multi-year span
      targetYears = availableYears.length > 0 ? availableYears : [2020, 2021, 2022, 2023, 2024, 2025, 2026];
    } else {
      targetYears = [yearChoice];
    }

    const allPoints: TidePoint[] = [];
    targetYears.forEach(yr => {
      for (let m = 1; m <= 12; m++) {
        const monthData = generateMonthData(stationId, yr, m, withErrors);
        allPoints.push(...monthData.points);
      }
    });
    
    setPoints(allPoints);
    if (rawTextScope === 'year') {
      setRawText(formatToJupem(allPoints, exportDateFormat));
    } else {
      const monthPoints = allPoints.filter(p => isInSelectedMonth(p));
      setRawText(formatToJupem(monthPoints, exportDateFormat));
    }

    // Initialize Edit History
    const yearLabel = targetYears.length === 1 ? `tahun ${targetYears[0]}` : `semua tahun (${targetYears[0]} - ${targetYears[targetYears.length - 1]}: ${targetYears.length} tahun)`;
    const initialItem: EditHistoryItem = {
      timestamp: new Date().toLocaleTimeString(),
      actionName: "Muat Data Stesen",
      details: `Memuat data stesen ${selectedStation.name} bagi ${yearLabel}`,
      dataState: snapshotPoints(allPoints)
    };

    setHistory([initialItem]);
    setHistoryIndex(0);
  };

  const loadStationYearRange = (stationId: string, startYr: number, endYr: number, withErrors: boolean) => {
    const s = Math.min(startYr, endYr);
    const e = Math.max(startYr, endYr);
    const years: number[] = [];
    for (let y = s; y <= e; y++) {
      years.push(y);
    }
    
    setAvailableYears(prev => Array.from(new Set([...prev, ...years])).sort((a, b) => a - b));
    setSelectedYear('ALL');

    // For very large ranges (>25 years, like 2000-2300 = 301 years), sample or load first 10-15 representative years
    // and let users switch to any individual year on demand without running out of browser memory.
    const maxBulkGenYears = 20;
    const yearsToGenerate = years.length > maxBulkGenYears 
      ? years.slice(0, maxBulkGenYears) 
      : years;

    const allPoints: TidePoint[] = [];
    yearsToGenerate.forEach(yr => {
      for (let m = 1; m <= 12; m++) {
        const monthData = generateMonthData(stationId, yr, m, withErrors);
        allPoints.push(...monthData.points);
      }
    });

    setPoints(allPoints);
    if (rawTextScope === 'year') {
      setRawText(formatToJupem(allPoints, exportDateFormat));
    } else {
      const monthPoints = allPoints.filter(p => isInSelectedMonth(p));
      setRawText(formatToJupem(monthPoints, exportDateFormat));
    }

    const note = years.length > maxBulkGenYears
      ? ` (Semua ${years.length} tahun ${s}-${e} didaftarkan ke senarai tahun; data aktif dimuatkan bagi permulaan julat & sedia untuk import fail/suntingan sebarang tahun 2000-2300)`
      : '';

    const initialItem: EditHistoryItem = {
      timestamp: new Date().toLocaleTimeString(),
      actionName: "Muat Julat Banyak Tahun",
      details: `Memuat data stesen ${selectedStation.name} bagi julat ${s} - ${e} (${years.length} tahun)${note}`,
      dataState: snapshotPoints(allPoints)
    };
    setHistory([initialItem]);
    setHistoryIndex(0);
  };

  // --- Synchronization & State Update Helpers ---
  const updateDataState = (updatedPoints: TidePoint[], actionName: string, details: string, bypassHistory: boolean = false, bypassRawTextUpdate: boolean = false) => {
    // Detect anomalies on new state
    const cleanPoints = sortChrono(updatedPoints.map(p => ({ ...p, anomaly: undefined })));

    setPoints(cleanPoints);
    
    if (!bypassRawTextUpdate) {
      if (rawTextScope === 'year') {
        const newText = formatToJupem(cleanPoints, exportDateFormat);
        setRawText(newText);
      } else {
        const monthPoints = cleanPoints.filter(p => isInSelectedMonth(p));
        const newText = formatToJupem(monthPoints, exportDateFormat);
        setRawText(newText);
      }
    }

    if (!bypassHistory) {
      // Add item to history stack and truncate any future redo items if we were in middle of undo
      const newHistoryItem: EditHistoryItem = {
        timestamp: new Date().toLocaleTimeString(),
        actionName,
        details,
        dataState: snapshotPoints(cleanPoints)
      };

      const nextHistory = [...history.slice(0, historyIndex + 1), newHistoryItem];
      // Buang langkah paling lama jika melebihi had (langkah pertama = keadaan asal dikekalkan selagi boleh)
      const trimmed = nextHistory.length > MAX_HISTORY ? nextHistory.slice(nextHistory.length - MAX_HISTORY) : nextHistory;
      setHistory(trimmed);
      setHistoryIndex(trimmed.length - 1);
    }
  };

  // Pastikan tahun ada dalam ruang kerja tanpa memadam data pengguna.
  // Data contoh dijana HANYA jika ruang kerja belum ada data pengguna.
  const ensureYearLoaded = (yr: number) => {
    if (points.some(p => p.y === yr)) return;
    if (!isUserDataRef.current) {
      loadStationYear(selectedStation.id, yr, injectErrors);
      return;
    }
    const added: TidePoint[] = [];
    for (let m = 1; m <= 12; m++) {
      added.push(...generateMonthData(selectedStation.id, yr, m, false).points.map(pt => ({
        ...pt, val: null, predVal: null, anomaly: undefined,
      })));
    }
    updateDataState([...points, ...added], `Tambah Tahun ${yr}`, `Tahun ${yr} ditambah kosong; data tahun lain dikekalkan`, false, true);
    notify(
      lang === 'ms'
        ? `ℹ️ Tahun ${yr} belum ada data bagi stesen ini. Ia ditambah kosong; data tahun lain tidak diubah.`
        : `ℹ️ Year ${yr} has no data for this station yet. It was added empty; other years are unchanged.`,
      'info'
    );
  };

  // Handle Custom Year selection
  const handleCustomYearSubmit = (e?: React.FormEvent, targetYr?: number) => {
    if (e) e.preventDefault();
    const yrToUse = targetYr !== undefined ? targetYr : parseInt(customYearInput.trim());
    if (!isNaN(yrToUse) && yrToUse >= 1800 && yrToUse <= 3000) {
      if (!availableYears.includes(yrToUse)) {
        setAvailableYears(prev => [...prev, yrToUse].sort((a, b) => a - b));
      }
      setSelectedYear(yrToUse);
      setQuickYearInput(yrToUse.toString());
      
      ensureYearLoaded(yrToUse);

      setShowCustomYearModal(false);
      setCustomYearInput("");
    } else {
      notify(lang === 'ms' ? "⚠️ Sila masukkan tahun yang sah antara 1800 dan 3000 (contoh: 2000, 2026, 2300)." : "⚠️ Please enter a valid year between 1800 and 3000 (e.g. 2000, 2026, 2300).", 'error');
    }
  };

  // Re-tag existing current points to user-specified year without resetting values
  const handleRetagCurrentDataYear = (targetYr?: number) => {
    const yrToUse = targetYr !== undefined ? targetYr : parseInt(customYearInput.trim());
    if (!isNaN(yrToUse) && yrToUse >= 1800 && yrToUse <= 3000) {
      if (!availableYears.includes(yrToUse)) {
        setAvailableYears(prev => [...prev, yrToUse].sort((a, b) => a - b));
      }
      setSelectedYear(yrToUse);
      setQuickYearInput(yrToUse.toString());

      const retagged = points.map(p => ({
        ...p,
        y: yrToUse
      }));

      updateDataState(
        retagged,
        `Tukar Tahun Data kepada ${yrToUse}`,
        `Menetapkan tahun bagi semua titik data aktif kepada tahun ${yrToUse}`
      );
      setShowCustomYearModal(false);
      setCustomYearInput("");
      notify(
        lang === 'ms'
          ? `✅ Semua titik data semasa telah dilabelkan kepada Tahun ${yrToUse}!`
          : `✅ All current data points have been assigned to Year ${yrToUse}!`,
        'success'
      );
    } else {
      notify(lang === 'ms' ? "⚠️ Sila masukkan tahun yang sah antara 1800 dan 3000." : "⚠️ Please enter a valid year between 1800 and 3000.", 'error');
    }
  };

  // Quick Apply Year from top bar inline input
  const handleQuickYearApply = () => {
    const parsed = parseInt(quickYearInput.trim());
    if (!isNaN(parsed) && parsed >= 1800 && parsed <= 3000) {
      if (!availableYears.includes(parsed)) {
        setAvailableYears(prev => [...prev, parsed].sort((a, b) => a - b));
      }
      setSelectedYear(parsed);
      
      ensureYearLoaded(parsed);
    } else {
      notify(lang === 'ms' ? "⚠️ Sila masukkan tahun yang sah antara 1800 dan 3000 (contoh: 2000, 2026, 2300)." : "⚠️ Please enter a valid year between 1800 and 3000.", 'error');
    }
  };

  // Handle direct modifications inside the Raw JUPEM/SHD Textarea
  const handleRawTextChange = (text: string) => {
    setRawText(text);
    isUserDataRef.current = true;
    try {
      // Extract predictions to keep them (may be null if processed without prediction data)
      const predMap = new Map<string, number | null>();
      points.forEach(p => {
        predMap.set(`${p.y}-${p.m}-${p.d}-${p.h}`, p.predVal);
      });

      const parsedPoints = parseJupemFormat(text, predMap);
      if (parsedPoints.length > 0) {
        // Detect years in parsed points
        const detectedYears = Array.from(new Set(parsedPoints.map(p => p.y))).sort((a, b) => a - b);
        const detectedMonths = Array.from(new Set(parsedPoints.map(p => p.m))).sort((a, b) => a - b);
        
        let basePoints = points;
        if (detectedYears.length > 1) {
          setSelectedYear('ALL');
          setAvailableYears(prev => Array.from(new Set([...prev, ...detectedYears])).sort((a, b) => a - b));
          // Build base points across all detected years if needed
          const existingYears = new Set(points.map(p => p.y));
          const missingYears = detectedYears.filter(y => !existingYears.has(y));
          if (missingYears.length > 0) {
            const addedPoints: TidePoint[] = [];
            missingYears.forEach(yr => {
              for (let m = 1; m <= 12; m++) {
                const mData = generateMonthData(selectedStation.id, yr, m, false);
                addedPoints.push(...mData.points.map(pt => ({ ...pt, val: null, predVal: predMap.get(`${pt.y}-${pt.m}-${pt.d}-${pt.h}`) ?? null })));
              }
            });
            basePoints = [...points, ...addedPoints];
          }
        } else if (detectedYears.length === 1 && typeof selectedYear === 'number' && detectedYears[0] !== selectedYear) {
          const targetYear = detectedYears[0];
          setSelectedYear(targetYear);
          setQuickYearInput(targetYear.toString());
          setAvailableYears(prev => Array.from(new Set([...prev, targetYear])).sort((a, b) => a - b));
          const allYearPoints: TidePoint[] = [];
          for (let m = 1; m <= 12; m++) {
            const mData = generateMonthData(selectedStation.id, targetYear, m, false);
            allYearPoints.push(...mData.points.map(pt => ({ ...pt, val: null, predVal: predMap.get(`${pt.y}-${pt.m}-${pt.d}-${pt.h}`) ?? null })));
          }
          basePoints = allYearPoints;
        }

        if (detectedMonths.length > 0 && !detectedMonths.includes(selectedMonth)) {
          setSelectedMonth(detectedMonths[0]);
        }

        const lookupYMDH = new Map<string, TidePoint>();
        parsedPoints.forEach(up => {
          lookupYMDH.set(`${up.y}-${up.m}-${up.d}-${up.h}`, up);
        });

        const merged = basePoints.map(p => {
          const match = lookupYMDH.get(`${p.y}-${p.m}-${p.d}-${p.h}`);
          return match ? { ...match, y: p.y, predVal: p.predVal } : p;
        });

        const actionText = detectedYears.length > 1 ? `Sunting Teks SHD (Semua Tahun)` : `Sunting Teks SHD (${detectedYears[0] || selectedYear})`;
        updateDataState(merged, actionText, `Mengubah kod data pasang surut secara manual`, false, true);
      }
    } catch (e) {
      console.warn("Format ralat dikesan semasa menaip:", e);
    }
  };

  // --- History Navigation (Undo / Redo) ---
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      const prevPoints = snapshotPoints(history[prevIdx].dataState);
      setPoints(prevPoints);
      if (rawTextScope === 'year') {
        setRawText(formatToJupem(prevPoints));
      } else {
        const monthPoints = prevPoints.filter((p: any) => isInSelectedMonth(p));
        setRawText(formatToJupem(monthPoints));
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      const nextPoints = snapshotPoints(history[nextIdx].dataState);
      setPoints(nextPoints);
      if (rawTextScope === 'year') {
        setRawText(formatToJupem(nextPoints));
      } else {
        const monthPoints = nextPoints.filter((p: any) => isInSelectedMonth(p));
        setRawText(formatToJupem(monthPoints));
      }
    }
  };

  // Hotkeys for Undo/Redo
  useEffect(() => {
    // Hanya aktif apabila modul ini sedang dipaparkan (elak ganggu modul lain)
    if (!isActive) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history, isActive]);

  // --- File Upload / Drag & Drop with Any Year Support & Multi-Year Retention ---
  const handleFileImport = (text: string, mode: 'overwrite' | 'merge_missing') => {
    try {
      // Extract predictions to keep them
      const predMap = new Map<string, number | null>();
      points.forEach(p => {
        predMap.set(`${p.y}-${p.m}-${p.d}-${p.h}`, p.predVal);
      });

      let parsedPoints = parseJupemFormat(text, predMap);
      if (parsedPoints.length === 0) {
        // Fallback to vertical day parser
        const verticalDays = parseJupemVerticalFile(text);
        if (verticalDays.length > 0) {
          const pts: TidePoint[] = [];
          verticalDays.forEach(d => {
            d.readings.forEach((val, h) => {
              const key = `${d.year}-${d.month}-${d.day}-${h}`;
              const rawPred = predMap.get(key);
              pts.push({
                y: d.year,
                m: d.month,
                d: d.day,
                h,
                val: val !== null ? Math.round(val) : null,
                predVal: rawPred !== undefined && rawPred !== null ? Math.round(rawPred) : null,
                label: `${String(d.day).padStart(2, '0')}/${String(d.month).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`
              });
            });
          });
          parsedPoints = pts;
        }
      }

      if (parsedPoints.length === 0) {
        notify(
          lang === 'ms'
            ? "⚠️ Fail tidak mengandungi data pasang surut / SHD / JUPEM yang sah!"
            : "⚠️ File does not contain valid tide / SHD / JUPEM data!",
          'error'
        );
        return;
      }

      // Detect years present in the parsed data (e.g. 1995, 2024, 2026, 1980, etc.)
      const detectedYears = Array.from(new Set(parsedPoints.map(p => p.y))).sort((a, b) => a - b);

      // Update available years list dynamically
      setAvailableYears(prev => {
        const set = new Set([...prev, ...detectedYears]);
        return Array.from(set).sort((a, b) => a - b);
      });

      // Sediakan set data sasaran.
      // PENTING: data pengguna yang sudah dimuatkan (bulan/tahun lain) DIKEKALKAN. Dahulu fail yang
      // merentas tahun (cth. 16/12/2024 - 09/01/2025) membina semula data dari kosong dan memadam
      // 1-15 Dis yang dimuatkan lebih awal, jadi graf Disember jatuh ke sifar pada 16 Dis.
      const keepExisting = isUserDataRef.current;
      isUserDataRef.current = true;
      const basePoints: TidePoint[] = keepExisting ? points.map(p => ({ ...p })) : [];
      const yearsInBase = new Set(basePoints.map(p => p.y));
      detectedYears.forEach(yr => {
        if (yearsInBase.has(yr)) return;
        for (let m = 1; m <= 12; m++) {
          const mData = generateMonthData(selectedStation.id, yr, m, false);
          basePoints.push(...mData.points.map(pt => ({
            ...pt,
            val: null,
            // Kekalkan ramalan SEBENAR yang telah dimuatkan (jangan guna ramalan sintetik generateMonthData)
            predVal: predMap.get(`${pt.y}-${pt.m}-${pt.d}-${pt.h}`) ?? null
          })));
        }
      });
      basePoints.sort((a, b) => a.y - b.y || a.m - b.m || a.d - b.d || a.h - b.h);

      // Lookup: bacaan sah sentiasa menang ke atas jam kosong (#N/A / 0) dalam fail yang sama
      const lookupYMDH = new Map<string, TidePoint>();
      const lookupMDH = new Map<string, TidePoint>();
      parsedPoints.forEach(up => {
        const k = `${up.y}-${up.m}-${up.d}-${up.h}`;
        const prev = lookupYMDH.get(k);
        if (!prev || (prev.val === null && up.val !== null)) lookupYMDH.set(k, up);
        const k2 = `${up.m}-${up.d}-${up.h}`;
        const prev2 = lookupMDH.get(k2);
        if (!prev2 || (prev2.val === null && up.val !== null)) lookupMDH.set(k2, up);
      });

      let filledCount = 0;
      let overwrittenCount = 0;
      const hasSpecificYears = detectedYears.length > 0;

      const merged = basePoints.map(p => {
        // If file had explicit year tags, match strictly by Y-M-D-H to avoid corrupting other years
        const match = hasSpecificYears
          ? lookupYMDH.get(`${p.y}-${p.m}-${p.d}-${p.h}`)
          : lookupMDH.get(`${p.m}-${p.d}-${p.h}`);

        // Jam kosong dalam fail tidak memadam bacaan sedia ada
        if (!match || match.val === null) return p;

        if (mode === 'merge_missing') {
          if (p.val === null) {
            filledCount++;
            return { ...p, val: match.val, anomaly: undefined };
          }
          return p;
        }
        overwrittenCount++;
        return { ...p, val: match.val, anomaly: undefined };
      });

      // Buka bulan (dan tahunnya) yang paling banyak bacaan dalam fail, bukan bulan pertama sahaja:
      // fail 28/11/2024 - 15/12/2024 dibuka sebagai Dis 2024, bukan Nov.
      const ymCount = new Map<string, number>();
      parsedPoints.forEach(p => {
        if (p.val === null) return;
        const k = `${p.y}-${p.m}`;
        ymCount.set(k, (ymCount.get(k) || 0) + 1);
      });
      const bestYm = Array.from(ymCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
      const [focusYear, focusMonth] = bestYm
        ? bestYm.split('-').map(Number)
        : [detectedYears[0] || (typeof selectedYear === 'number' ? selectedYear : 2026), parsedPoints[0]?.m || selectedMonth];
      setSelectedYear(focusYear);
      setQuickYearInput(String(focusYear));
      setSelectedMonth(focusMonth);

      const yearSpanText = detectedYears.length > 1
        ? `Semua Tahun (${detectedYears.length} Tahun: ${detectedYears[0]} - ${detectedYears[detectedYears.length - 1]})`
        : `Tahun ${detectedYears[0]}`;

      if (mode === 'merge_missing') {
        updateDataState(
          merged,
          `Import SHD Isi Kosong (${yearSpanText})`,
          `Memasukkan ${filledCount} nilai cerapan yang kosong daripada fail SHD/JUPEM bagi ${yearSpanText}`
        );
        const health = assessDataHealth(merged, focusMonth, focusYear);
        const shdValidation = validateShdFormat(text, merged);

        if (!shdValidation.isShdCompliant) {
          notify(
            lang === 'ms'
              ? `⚠️ AMARAN FORMAT SHD: Dikesan ${shdValidation.issues.length} ralat spesifikasi SHD (${shdValidation.issues[0]?.message}). Sila klik butang Semak SHD untuk melihat perincian.`
              : `⚠️ SHD FORMAT NOTICE: ${shdValidation.issues.length} format issues detected (${shdValidation.issues[0]?.message}). Please check SHD Inspector.`,
            'error'
          );
        } else if (health.hasMissing || health.hasErrors) {
          notify(
            lang === 'ms'
              ? `⚠️ AMARAN KUALITI DATA: Sebanyak ${filledCount} data diisi, TETAPI masih dikesan ${health.missingCount > 0 ? `${health.missingCount} jam data tak cukup (kosong)` : ''}${health.hasMissing && health.hasErrors ? ' & ' : ''}${health.hasErrors ? `${health.totalErrors} anomali/ralat` : ''}. Sila semak banner amaran.`
              : `⚠️ DATA QUALITY NOTICE: ${filledCount} records filled, BUT still contains ${health.missingCount > 0 ? `${health.missingCount} missing hours` : ''}${health.hasMissing && health.hasErrors ? ' & ' : ''}${health.hasErrors ? `${health.totalErrors} anomalies` : ''}.`,
            'error'
          );
        } else {
          notify(
            lang === 'ms'
              ? `✅ Selesai! Sebanyak ${filledCount} data kosong bagi ${yearSpanText} telah diisi dari fail mengikut format SHD piawai.`
              : `✅ Success! Filled ${filledCount} empty records for ${yearSpanText} from file following SHD format.`,
            'success'
          );
        }
      } else {
        updateDataState(
          merged,
          `Import SHD Ganti (${yearSpanText})`,
          `Menggantikan data dengan data fail luaran SHD/JUPEM ${yearSpanText} (${overwrittenCount} rekod)`
        );
        const health = assessDataHealth(merged, focusMonth, focusYear);
        const shdValidation = validateShdFormat(text, merged);

        if (!shdValidation.isShdCompliant) {
          notify(
            lang === 'ms'
              ? `⚠️ AMARAN FORMAT SHD: Fail ${yearSpanText} dimuatkan, TETAPI dikesan ${shdValidation.issues.length} ralat spesifikasi SHD (${shdValidation.issues[0]?.message}). Sila klik butang Semak SHD.`
              : `⚠️ SHD FORMAT NOTICE: ${shdValidation.issues.length} format issues detected (${shdValidation.issues[0]?.message}).`,
            'error'
          );
        } else if (health.hasMissing || health.hasErrors) {
          notify(
            lang === 'ms'
              ? `⚠️ AMARAN KUALITI DATA: Fail ${yearSpanText} berjaya dimuatkan, TETAPI dikesan ${health.missingCount > 0 ? `${health.missingCount} jam data tak cukup (kosong)` : ''}${health.hasMissing && health.hasErrors ? ' & ' : ''}${health.hasErrors ? `${health.totalErrors} anomali/ralat` : ''}. Sila semak banner notifikasi di atas graf.`
              : `⚠️ DATA QUALITY NOTICE: ${yearSpanText} loaded, BUT contains ${health.missingCount > 0 ? `${health.missingCount} missing hours` : ''}${health.hasMissing && health.hasErrors ? ' & ' : ''}${health.hasErrors ? `${health.totalErrors} anomalies` : ''}. Please check the notification banner.`,
            'error'
          );
        } else {
          notify(
            lang === 'ms'
              ? `✅ Fail SHD / JUPEM bagi ${yearSpanText} berjaya diimport! Format SHD disahkan sah 100% tanpa sebarang ralat (24 jam, Sum, Mean tepat).`
              : `✅ SHD / JUPEM file for ${yearSpanText} imported successfully! Data is 100% SHD compliant.`,
            'success'
          );
        }
      }
    } catch (e) {
      console.error(e);
      notify(
        lang === 'ms'
          ? "⚠️ Gagal membaca fail. Sila pastikan format data SHD atau menegak JUPEM betul."
          : "⚠️ Failed to read file. Please ensure valid SHD or JUPEM vertical format.",
        'error'
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        handleFileImport(text, importMode);
      }
    };
    reader.readAsText(file);
    
    // Reset the target value so the same file can be uploaded again if needed
    e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverActive(true);
  };

  const handleDragLeave = () => {
    setDragOverActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        handleFileImport(text, importMode);
      }
    };
    reader.readAsText(file);
  };

  // --- Bulk Correction Algorithms ---

  // 1. Linear Range Interpolation (Fixes Stuck Sensor Blocks)
  const runLinearInterpolation = () => {
    if (points.length === 0) return;

    // Find indices
    const startIdx = points.findIndex(p => isInSelectedMonth(p) && p.d === intStartDay && p.h === intStartHour);
    const endIdx = points.findIndex(p => isInSelectedMonth(p) && p.d === intEndDay && p.h === intEndHour);

    if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) {
      notify(lang === 'ms' 
        ? "⚠️ Julat tidak sah! Sila pastikan Tarikh/Jam Mula adalah kronologi sebelum Tarikh/Jam Tamat."
        : "⚠️ Invalid range! Ensure start date/hour is chronologically before end date/hour.",
        'error'
      );
      return;
    }

    const updatedPoints = snapshotPoints(points);
    const startVal = updatedPoints[startIdx].val;
    const endVal = updatedPoints[endIdx].val;
    const steps = endIdx - startIdx;
    if (startVal === null || endVal === null) {
      notify(lang === 'ms'
        ? 'Titik mula atau akhir interpolasi tiada data cerapan. Pilih jam yang mempunyai nilai.'
        : 'The interpolation start or end point has no observation. Choose hours that have values.',
        'error'
      );
      return;
    }

    for (let i = startIdx + 1; i < endIdx; i++) {
      const fraction = (i - startIdx) / steps;
      updatedPoints[i].val = Math.round(startVal + fraction * (endVal - startVal));
    }

    updateDataState(
      updatedPoints, 
      "Interpolasi Julat", 
      `Mengisi lurus aras air antara Hari ${intStartDay} (${intStartHour}:00) dan Hari ${intEndDay} (${intEndHour}:00)`
    );
  };

  // 2. Outlier Spike Smoother (3-Point Moving Average Filter on anomalies)
  const runAutoSmoothing = () => {
    if (points.length === 0) return;

    const suspectAnomalies = detectAnomalies(points);
    const spikeIndices = suspectAnomalies
      .filter(a => a.type === 'spike')
      .map(a => a.index);

    if (spikeIndices.length === 0) {
      notify(lang === 'ms' 
        ? "Tiada ralat lonjakan (spike) dikesan untuk diratakan." 
        : "No spike anomalies detected for automated smoothing.",
        'info'
      );
      return;
    }

    const updatedPoints = snapshotPoints(points);
    spikeIndices.forEach(idx => {
      // Check boundaries
      const before = updatedPoints[idx - 1]?.val ?? null;
      const after = updatedPoints[idx + 1]?.val ?? null;
      if (before !== null && after !== null) {
        // Replace with average of neighbors
        updatedPoints[idx].val = Math.round((before + after) / 2);
      }
    });

    updateDataState(
      updatedPoints, 
      "Ratakan Lonjakan", 
      `Memperbaiki ${spikeIndices.length} titik lonjakan (spike) menggunakan turus purata bergerak`
    );
  };

  // 2.5 Clean localized spikes in current view based on adjacent data
  const cleanSpikesInCurrentView = () => {
    if (chartPoints.length === 0) return;

    const updatedChartPoints = snapshotPoints(chartPoints);
    let cleanedCount = 0;
    const threshold = 40; // 40 cm threshold for localized spike

    for (let i = 1; i < updatedChartPoints.length - 1; i++) {
      const prev = updatedChartPoints[i - 1].val;
      const curr = updatedChartPoints[i].val;
      const next = updatedChartPoints[i + 1].val;
      if (prev === null || curr === null || next === null) continue;

      const diffPrev = curr - prev;
      const diffNext = curr - next;

      // Detect single point peak or trough spikes
      if (Math.abs(diffPrev) > threshold && Math.abs(diffNext) > threshold && (diffPrev * diffNext > 0)) {
        updatedChartPoints[i].val = Math.round((prev + next) / 2);
        cleanedCount++;
      }
    }

    if (cleanedCount === 0) {
      notify(lang === 'ms'
        ? `Tiada ralat lonjakan (spike > ${threshold}cm) dikesan antara data bersebelahan bagi paparan graf semasa.`
        : `No spike anomalies (spike > ${threshold}cm) detected between adjacent data in the current graph view.`,
        'info'
      );
      return;
    }

    // Merge back into full points array
    const merged = points.map(p => {
      const match = updatedChartPoints.find(up => up.y === p.y && up.m === p.m && up.d === p.d && up.h === p.h);
      return match ? match : p;
    });

    updateDataState(
      merged,
      lang === 'ms' ? "Saring Lonjakan Graf" : "Graph Spike Filtering",
      lang === 'ms'
        ? `Membersihkan ${cleanedCount} ralat lonjakan (spike > ${threshold}cm) menggunakan interpolasi data bersebelahan.`
        : `Cleaned ${cleanedCount} spike anomalies (spike > ${threshold}cm) using adjacent interpolation.`
    );
  };

  // 3. Shift Datum Offset (+/- 50 cm)
  const runDatumShift = (offsetValue: number) => {
    if (points.length === 0) return;

    const updatedPoints = points.map(p => ({
      ...p,
      val: p.val === null ? null : Math.max(0, Math.min(500, p.val + offsetValue))
    }));

    updateDataState(
      updatedPoints, 
      "Anjakan Datum", 
      `Mengubah keseluruhan data cerapan sebanyak ${offsetValue > 0 ? '+' : ''}${offsetValue} cm`
    );
  };

  // 4. Snap to Predictions
  const runSnapToPredictions = () => {
    if (points.length === 0) return;

    const updatedPoints = points.map(p => ({
      ...p,
      val: p.predVal !== null ? p.predVal : p.val
    }));

    updateDataState(
      updatedPoints, 
      "Snap ke Ramalan", 
      "Menyelaraskan keseluruhan cerapan mengikut gelombang astronomi"
    );
  };

  // 4b. Snap to Predictions with Offset
  const runSnapToPredictionsWithOffset = () => {
    if (points.length === 0) return;

    const updatedPoints = points.map(p => ({
      ...p,
      val: p.predVal !== null ? p.predVal + predOffset : p.val
    }));

    updateDataState(
      updatedPoints, 
      lang === 'ms' ? "Snap ke Ramalan + Offset" : "Snap to Predictions + Offset", 
      lang === 'ms'
        ? `Menyelaraskan keseluruhan data cerapan mengikut gelombang ramalan astronomi berserta anjakan offset sebanyak ${predOffset >= 0 ? '+' : ''}${predOffset} cm`
        : `Aligned all observation data to match astronomical predictions with a datum offset of ${predOffset >= 0 ? '+' : ''}${predOffset} cm`
    );
  };

  // 5. Sifarkan Data Kosong (OB atau SH)
  const runZeroOutData = (type: 'ob' | 'sh') => {
    if (points.length === 0) return;

    const updatedPoints = points.map(p => {
      if (type === 'ob') {
        const isSuspect = p.val === null || p.val === undefined || p.val < 0 || isNaN(p.val);
        return {
          ...p,
          val: isSuspect ? 0 : p.val
        };
      } else {
        const isSuspect = p.predVal === null || p.predVal === undefined || p.predVal < 0 || isNaN(p.predVal);
        return {
          ...p,
          predVal: isSuspect ? 0 : p.predVal
        };
      }
    });

    const actionText = type === 'ob' ? "Sifarkan Cerapan (OB)" : "Sifarkan Ramalan (SH)";
    const detailText = type === 'ob'
      ? "Menetapkan mana-mana data cerapan (OB) yang tidak sah atau kosong kepada 0"
      : "Menetapkan mana-mana data ramalan (SH) yang tidak sah atau kosong kepada 0";

    updateDataState(updatedPoints, actionText, detailText);
  };

  // 6. Lengkapkan Setahun Data: Interpolasi Tarikh & Jam SHD yang Tiada (Data Asal Dikekalkan 100%)
  const handleCompleteFullYearData = (mode: 'zero_pad' | 'linear_interpolate' | 'tidal_interpolate' = 'zero_pad') => {
    const baseYr = typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026);
    // Parse directly from rawText if user pasted partial dates, otherwise use points
    const parsedFromRaw = rawText.trim() ? parseJupemFormat(rawText) : [];
    const sourcePts = parsedFromRaw.length > 0 ? parsedFromRaw : points;

    const result = completeFullYearWithZeroAndDates(sourcePts, baseYr, mode, selectedStation.id);
    setSelectedYear(result.year);
    setQuickYearInput(result.year.toString());
    setRawTextScope('year');
    setRawText(formatToJupem(result.points, exportDateFormat));

    let actionTitle = '';
    let actionDesc = '';
    let alertMsg = '';

    if (mode === 'tidal_interpolate') {
      actionTitle = `Interpolasi Pasang Surut Tarikh SHD Takde (${result.year})`;
      actionDesc = `Data asal (${result.existingPointsKeptCount} jam) dikekalkan 100% tanpa ubahan. Sebanyak ${result.tidalInterpolatedCount} jam bagi tarikh SHD yang tiada diinterpolasikan menggunakan harmonik astronomi.`;
      alertMsg = lang === 'ms'
        ? `✅ Data asal SHD (${result.existingPointsKeptCount} jam) dikekalkan 100% tanpa diubah!\n\nHanya tarikh & jam SHD yang tiada diinterpolasikan secara pasang surut astronomi (+${result.addedDatesCount} tarikh baharu, ${result.tidalInterpolatedCount} jam diinterpolasi) untuk melengkapkan setahun (${result.totalDaysInYear} hari / ${result.points.length} jam) bagi Tahun ${result.year}.`
        : `✅ Original SHD data (${result.existingPointsKeptCount} hours) kept 100% intact!\n\nOnly missing dates/hours were tidal-interpolated (+${result.addedDatesCount} dates, ${result.tidalInterpolatedCount} hours) for Year ${result.year}.`;
    } else if (mode === 'linear_interpolate') {
      actionTitle = `Interpolasi Linear Tarikh SHD Takde (${result.year})`;
      actionDesc = `Data asal (${result.existingPointsKeptCount} jam) dikekalkan 100% tanpa ubahan. Sebanyak ${result.linearInterpolatedCount} jam bagi tarikh/selang yang tiada diinterpolasikan secara linear.`;
      alertMsg = lang === 'ms'
        ? `✅ Data asal SHD (${result.existingPointsKeptCount} jam) dikekalkan 100% tanpa diubah!\n\nHanya tarikh & jam SHD yang tiada disambungkan secara linear (+${result.addedDatesCount} tarikh baharu, ${result.linearInterpolatedCount} jam diinterpolasi) untuk genap setahun bagi Tahun ${result.year}.`
        : `✅ Original SHD data (${result.existingPointsKeptCount} hours) kept 100% intact!\n\nOnly missing dates/hours were linearly interpolated (+${result.addedDatesCount} dates, ${result.linearInterpolatedCount} hours) for Year ${result.year}.`;
    } else {
      actionTitle = `Kekalkan Data Asal & Cukupkan Setahun Nilai 0 (${result.year})`;
      actionDesc = `Mengekalkan ${result.existingPointsKeptCount} jam data sedia ada 100% tepat tanpa sebarang interpolasi, dan mencukupkan ${result.totalDaysInYear} hari setahun (+${result.addedDatesCount} tarikh baharu, ${result.missingHoursFilledZeroCount} jam diisi 0)`;
      alertMsg = lang === 'ms'
        ? `✅ Data asal SHD (${result.existingPointsKeptCount} jam) dikekalkan 100% tanpa ubahan!\n\nTarikh yang tidak cukup telah dicukupkan dengan nilai 0 (+${result.addedDatesCount} tarikh baharu, ${result.missingHoursFilledZeroCount} jam diisi 0) untuk menghasilkan setahun penuh (${result.totalDaysInYear} hari / ${result.points.length} jam) bagi Tahun ${result.year}.`
        : `✅ Existing data (${result.existingPointsKeptCount} hours) kept 100% intact without alteration!\n\nMissing dates padded with 0 (+${result.addedDatesCount} days, ${result.missingHoursFilledZeroCount} zero-hours) to complete full year (${result.totalDaysInYear} days / ${result.points.length} hours) for Year ${result.year}.`;
    }

    updateDataState(result.points, actionTitle, actionDesc, false, true);
    notify(alertMsg, 'success');
  };

  // --- Derived State with Dynamic Prediction Offset ---
  const pointsWithOffset = React.useMemo(() => {
    if (predOffset === 0) return points;
    return points.map(p => ({
      ...p,
      predVal: p.predVal !== null ? p.predVal + predOffset : null
    }));
  }, [points, predOffset]);

  // --- Statistics Calculations ---
  const currentMonthPoints = React.useMemo(() => {
    return pointsWithOffset.filter(p => isInSelectedMonth(p));
  }, [pointsWithOffset, selectedMonth, selectedYear]);

  const anomaliesList = React.useMemo(() => {
    return detectAnomalies(pointsWithOffset).filter(a => isInSelectedMonth(a.point));
  }, [pointsWithOffset, selectedMonth, selectedYear]);

  const currentHealth = React.useMemo(() => {
    return assessDataHealth(pointsWithOffset, selectedMonth, selectedYear);
  }, [pointsWithOffset, selectedMonth, selectedYear]);

  // Filtered points to display in TideChart based on view mode (Year, Month, Day, Custom Range)
  let rangeErrorText = "";
  const chartPoints = React.useMemo(() => {
    let cp: TidePoint[] = [];
    const inYear = (p: TidePoint) => selectedYear === 'ALL' || p.y === selectedYear;
    if (graphViewMode === 'year') {
      cp = pointsWithOffset.filter(inYear);
    } else if (graphViewMode === 'month') {
      cp = pointsWithOffset.filter(p => isInSelectedMonth(p));
    } else if (graphViewMode === 'day') {
      cp = pointsWithOffset.filter(p => isInSelectedMonth(p) && p.d === selectedDay);
    } else if (graphViewMode === 'range') {
      const startVal = customStartMonth * 100 + customStartDay;
      const endVal = customEndMonth * 100 + customEndDay;
      if (endVal >= startVal) {
        cp = pointsWithOffset.filter(p => {
          const pVal = p.m * 100 + p.d;
          return inYear(p) && pVal >= startVal && pVal <= endVal;
        });
      }
    }

    if (cp.length === 0 && pointsWithOffset.length > 0) {
      cp = pointsWithOffset.filter(p => isInSelectedMonth(p));
    }
    return cp;
  }, [pointsWithOffset, graphViewMode, selectedMonth, selectedYear, selectedDay, customStartMonth, customStartDay, customEndMonth, customEndDay]);

  let maxTideVal = 0;
  let maxTideDay = "-";
  let maxTideHour = "-";
  let minTideVal = 999;
  let minTideDay = "-";
  let minTideHour = "-";
  let monthlyMSL = 0;

  if (currentMonthPoints.length > 0) {
    // Abaikan jam tanpa cerapan (null) supaya min bulanan tidak ditarik ke bawah
    const vals = currentMonthPoints.map(p => p.val).filter((v): v is number => v !== null);
    const sum = vals.reduce((a, b) => a + b, 0);
    monthlyMSL = vals.length > 0 ? Math.round(sum / vals.length) : 0;

    currentMonthPoints.forEach(p => {
      if (p.val === null) return;
      if (p.val > maxTideVal) {
        maxTideVal = p.val;
        maxTideDay = `H${p.d}`;
        maxTideHour = `${String(p.h).padStart(2, '0')}:00`;
      }
      if (p.val < minTideVal) {
        minTideVal = p.val;
        minTideDay = `H${p.d}`;
        minTideHour = `${String(p.h).padStart(2, '0')}:00`;
      }
    });
  }

  const diurnalRange = maxTideVal - minTideVal;

  const handleCopyClipboard = () => {
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = () => {
    const element = document.createElement("a");
    const file = new Blob([rawText], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = rawTextScope === 'year'
      ? `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_QC.txt`
      : `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_${selectedMonth}_QC.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // --- Export Download Utilities ---
  const downloadCurrentMonthObs = () => {
    const monthPoints = points.filter(p => isInSelectedMonth(p));
    const txt = formatToJupem(monthPoints, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_${selectedMonth}_BETUL_OBS.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadFullYearObs = () => {
    const txt = formatToJupem(points, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_BETUL_OBS.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadCurrentMonthPre = () => {
    const monthPoints = pointsWithOffset.filter(p => isInSelectedMonth(p)).map(p => ({
      ...p,
      val: p.predVal
    }));
    const txt = formatToJupem(monthPoints, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_${selectedMonth}_RASMI_PRE.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadFullYearPre = () => {
    const prePoints = pointsWithOffset.map(p => ({
      ...p,
      val: p.predVal
    }));
    const txt = formatToJupem(prePoints, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear}_RASMI_PRE.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadCurrentChartPoints = () => {
    if (chartPoints.length === 0) return;
    const txt = formatToJupem(chartPoints, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    
    const yTag = selectedYear === 'ALL' ? 'SemuaTahun' : selectedYear;
    let filename = `${selectedStation.id}_${yTag}_BETUL_OBS_Paparan.txt`;
    if (graphViewMode === 'year') {
      filename = `${selectedStation.id}_${yTag}_BETUL_OBS.txt`;
    } else if (graphViewMode === 'month') {
      filename = `${selectedStation.id}_${yTag}_${selectedMonth}_BETUL_OBS.txt`;
    } else if (graphViewMode === 'day') {
      filename = `${selectedStation.id}_${yTag}_${selectedMonth}_${selectedDay}_BETUL_OBS.txt`;
    } else if (graphViewMode === 'range') {
      filename = `${selectedStation.id}_${yTag}_${customStartMonth}_${customStartDay}_to_${customEndMonth}_${customEndDay}_BETUL_OBS.txt`;
    }

    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Search/Auto-Focus to cell coordinate when clicked on the Anomaly List
  const handleSelectAnomalyPoint = (day: number, hour: number) => {
    // We can let table handle focus, chart does hover effect
    const cellInput = document.getElementById(`cell-${day}-${hour}`) as HTMLInputElement | null;
    if (cellInput) {
      cellInput.focus();
      cellInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      cellInput.select();
    }
  };

  // --- JUPEM Merger Modal Handlers ---
  const handlePreFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles: { name: string; content: string }[] = [];
    let loadedCount = 0;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (event) => {
        newFiles.push({ name: file.name, content: event.target?.result as string });
        loadedCount++;
        if (loadedCount === files.length) {
          setPreFileList(prev => [...prev, ...newFiles]);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleObsFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles: { name: string; content: string }[] = [];
    let loadedCount = 0;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (event) => {
        newFiles.push({ name: file.name, content: event.target?.result as string });
        loadedCount++;
        if (loadedCount === files.length) {
          setObsFileList(prev => [...prev, ...newFiles]);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleRunMerge = () => {
    setMergeError(null);
    setMergedResults(null);
    
    try {
      // 1. Parse all PRE files (optional - can be empty when processing observation data only)
      const preDays: JupemParsedDay[] = [];
      preFileList.forEach(file => {
        const parsed = parseJupemVerticalFile(file.content);
        preDays.push(...parsed);
      });
      
      // 2. Parse all OBS files (or fallback to current workspace/rawText if no files uploaded)
      const obsDays: (JupemParsedDay & { srcName?: string })[] = [];
      if (obsFileList.length > 0) {
        obsFileList.forEach(file => {
          const parsed = parseJupemVerticalFile(file.content);
          obsDays.push(...parsed.map(d => ({ ...d, srcName: file.name })));
        });
      } else if (preFileList.length === 0) {
        // Use current rawText or workspace points to complete 1 full year of dates & 0 data
        const fallbackParsed = parseJupemVerticalFile(rawText);
        obsDays.push(...fallbackParsed);
      }
      
      // Determine target year (auto-detect from uploaded files if uploaded files contain a specific year)
      const yearFreq: { [key: number]: number } = {};
      [...obsDays, ...preDays].forEach(d => {
        yearFreq[d.year] = (yearFreq[d.year] || 0) + 1;
      });
      const detectedYears = Object.keys(yearFreq).map(Number);
      let targetYear = mergeYear;
      if (detectedYears.length > 0 && !detectedYears.includes(mergeYear)) {
        targetYear = detectedYears.sort((a, b) => yearFreq[b] - yearFreq[a])[0];
        setMergeYear(targetYear);
      } else if (!targetYear) {
        targetYear = detectedYears.length > 0
          ? detectedYears.sort((a, b) => yearFreq[b] - yearFreq[a])[0]
          : 2026;
      }
      
      // Amaran: tahun cerapan berbeza daripada tahun ramalan → padanan ikut tarikh/jam sahaja
      // (pasang surut tahun lain tidak sefasa, jadi graf akan nampak teranjak)
      const preYears = Array.from(new Set(preDays.map(d => d.year))).sort((a, b) => a - b);
      const obsYears = Array.from(new Set(obsDays.map(d => d.year))).sort((a, b) => a - b);
      if (preYears.length > 0 && obsYears.length > 0 && !obsYears.some(y => preYears.includes(y))) {
        notify(
          lang === 'ms'
            ? `⚠️ Tahun data cerapan (${obsYears.join(', ')}) berbeza daripada tahun ramalan (${preYears.join(', ')}). Data dipadankan ikut tarikh & jam sahaja, jadi cerapan akan nampak teranjak. Sila guna fail ramalan bagi tahun yang sama.`
            : `⚠️ Observation year (${obsYears.join(', ')}) differs from prediction year (${preYears.join(', ')}). Data are matched by date & hour only, so observations will look shifted. Use a prediction file for the same year.`,
          'error'
        );
      }

      const built = buildYearFromObsAndPre(preDays, obsDays, targetYear, autoFillPredictions);
      const mergedPoints: TidePoint[] = built.points;
      const { obsFilledCount, preFilledCount, totalDaysInYear, conflictPairs, otherYearDays, allowObsMDH } = built;
      let zeroFilledCount = built.zeroFilledCount;

      // Interpolation across missing gaps: keep original data untouched
      if (mergeFillMode === 'tidal_interpolate') {
        const completed = completeFullYearWithZeroAndDates(mergedPoints, targetYear, 'tidal_interpolate', selectedStation.id);
        mergedPoints.splice(0, mergedPoints.length, ...completed.points);
      } else if (mergeFillMode === 'linear_interpolate') {
        const completed = completeFullYearWithZeroAndDates(mergedPoints, targetYear, 'linear_interpolate');
        mergedPoints.splice(0, mergedPoints.length, ...completed.points);
        zeroFilledCount = completed.missingHoursFilledZeroCount;
      }
      
      setMergedResults({
        points: mergedPoints,
        year: targetYear,
        preCount: preFilledCount,
        obsCount: obsFilledCount,
        zeroFilledCount,
        addedDatesCount: Math.max(0, totalDaysInYear - built.existingObsDatesCount),
      });

      // Satu notis sahaja (toast hanya memaparkan satu mesej pada satu masa)
      const notes: string[] = [];
      if (conflictPairs.size > 0) {
        const list = Array.from(conflictPairs.entries()).map(([pair, n]) => `${pair} (${n} jam)`).join('; ');
        notes.push(lang === 'ms'
          ? `⚠️ Fail cerapan bertindih dengan nilai berbeza: ${list}. Bacaan fail pertama dikekalkan; sila semak fail yang salah tarikh.`
          : `⚠️ Overlapping observation files disagree: ${list}. The first file's readings were kept; please check the file with wrong dates.`);
      }
      if (otherYearDays.size > 0 && !allowObsMDH) {
        const list = Array.from(otherYearDays.entries()).sort((x, y) => x[0] - y[0]).map(([yr, n]) => `${n} hari tahun ${yr}`).join(', ');
        notes.push(lang === 'ms'
          ? `ℹ️ Fail juga mengandungi ${list}, yang tidak dimasukkan ke tahun ${targetYear}. Tukar tahun sasaran untuk memprosesnya (cth. Dis 2024 → pilih 2024).`
          : `ℹ️ Files also contain ${list}, not merged into ${targetYear}. Change the target year to process them.`);
      }
      if (notes.length > 0) notify(notes.join(' '), conflictPairs.size > 0 ? 'error' : 'info');

    } catch (err: any) {
      setMergeError(lang === 'ms'
        ? `⚠️ Ralat semasa memproses data: ${err.message || err}`
        : `⚠️ Error during dataset processing: ${err.message || err}`
      );
    }
  };

  const handleLoadMergedWorkspace = () => {
    if (!mergedResults) return;
    const yr = mergedResults.year;

    // Ganti tahun ini SAHAJA; tahun lain stesen yang sama yang sudah diproses dikekalkan.
    // Dahulu semua data digantikan, jadi memproses stesen tahun demi tahun memadam tahun sebelumnya.
    const keepOthers: TidePoint[] = isUserDataRef.current ? points.filter((p: TidePoint) => p.y !== yr) : [];
    const keptYears: number[] = Array.from(new Set<number>(keepOthers.map((p: TidePoint) => p.y)));
    isUserDataRef.current = true;
    const nextPoints = sortChrono([...keepOthers, ...mergedResults.points.map(p => ({ ...p }))]);

    setAvailableYears(prev => Array.from(new Set([...prev, yr, ...keptYears])).sort((a, b) => a - b));
    setSelectedYear(yr);
    setQuickYearInput(yr.toString());

    // Bulan pertama yang ada data cerapan (atau Januari)
    const monthWithObs = mergedResults.points.find(p => p.val !== null && p.val !== p.predVal)?.m
      || mergedResults.points.find(p => p.val !== null)?.m
      || 1;
    setSelectedMonth(monthWithObs);

    updateDataState(
      nextPoints,
      "Gabungan Data Setahun JUPEM",
      `Menggabungkan data setahun stesen ${selectedStation.name} bagi tahun ${yr} (PRE: ${mergedResults.preCount} titik, OBS: ${mergedResults.obsCount} titik)` +
        (keptYears.length ? `; tahun lain dikekalkan: ${keptYears.sort((a, b) => a - b).join(', ')}` : ''),
      false,
      true
    );

    if (keptYears.length) {
      notify(
        lang === 'ms'
          ? `✅ Tahun ${yr} dimuatkan. Data tahun ${keptYears.join(', ')} stesen ini dikekalkan (pilih tahun di atas untuk lihat).`
          : `✅ Year ${yr} loaded. Data for ${keptYears.join(', ')} was kept (select the year above to view it).`,
        'success'
      );
    }
    setIsMergerOpen(false);
  };


  const downloadMergedObs = () => {
    if (!mergedResults) return;
    const txt = formatToJupem(mergedResults.points, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${mergedResults.year}_GABUNGAN_OBS.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadMergedPre = () => {
    if (!mergedResults) return;
    const prePoints = mergedResults.points.map(p => ({
      ...p,
      val: p.predVal
    }));
    const txt = formatToJupem(prePoints, exportDateFormat);
    const element = document.createElement("a");
    const file = new Blob([txt], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedStation.id}_${mergedResults.year}_GABUNGAN_PRE.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 flex flex-col font-sans select-none antialiased selection:bg-blue-100 selection:text-blue-900">
      
      {/* 1. TOP HEADER NAVIGATION */}
      <header className="h-16 bg-slate-900 text-white flex items-center justify-between px-6 shadow-md shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white">
            <Anchor className="w-5 h-5 text-white font-bold" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-none text-white flex items-center gap-2">
              PERBANDINGAN CERAPAN & RAMALAN
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">
              syahmi tide data pro
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-3">

          {/* Bilingual Toggle */}
          <div className="flex bg-slate-800 border border-slate-700 rounded p-0.5">
            <button
              onClick={() => setLang('ms')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition cursor-pointer ${lang === 'ms' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              BM
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition cursor-pointer ${lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              EN
            </button>
          </div>



          {/* Pilihan Data Tahunan Button */}
          <button
            onClick={() => setIsMergerOpen(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-xs px-3 py-1.5 rounded text-white font-medium shadow-sm transition cursor-pointer"
            title={lang === 'ms' ? "Pilihan Data Tahunan" : "Annual Data Options"}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Pilihan Data Tahunan 🔗</span>
          </button>

          {/* Setup / Reset original */}
          <button
            onClick={() => loadStationYear(selectedStation.id, selectedYear, injectErrors)}
            className="flex items-center gap-1 bg-slate-800 border border-slate-700 text-xs px-3 py-1.5 rounded text-slate-200 hover:bg-slate-700 hover:text-white transition cursor-pointer font-medium shadow-sm"
            title={t.resetStation}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Station</span>
          </button>
        </div>
      </header>

      {/* 2. STATION & MONTH SELECTION BAR */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        
        {/* Dropdown Stesen & Tahun */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-mono">
            <Compass className="w-4 h-4 text-blue-600" />
            <span>{t.stationPreset}:</span>
          </div>
          <select
            value={selectedStation.id}
            onChange={(e) => {
              const matched = MALAYSIA_STATIONS.find(s => s.id === e.target.value);
              if (matched) setSelectedStation(matched);
            }}
            className="bg-slate-50 border border-slate-200 text-slate-800 rounded px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none min-w-[180px] cursor-pointer shadow-xs"
          >
            {MALAYSIA_STATIONS.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.state})
              </option>
            ))}
          </select>

          {/* Selector & Input Tahun Data Pengguna */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-xs">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Tahun:</span>
              <select
                value={selectedYear}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "ALL") {
                    setSelectedYear('ALL');
                  } else if (val === "custom") {
                    setYearModalTab('single');
                    setShowCustomYearModal(true);
                  } else if (val === "multi_range") {
                    setYearModalTab('range');
                    setShowCustomYearModal(true);
                  } else if (val === "all_modal") {
                    setYearModalTab('all');
                    setShowCustomYearModal(true);
                  } else {
                    const parsed = parseInt(val);
                    setSelectedYear(parsed);
                    setQuickYearInput(parsed.toString());
                    ensureYearLoaded(parsed);
                  }
                }}
                className="bg-transparent text-slate-800 text-xs focus:outline-none cursor-pointer font-bold font-mono"
              >
                <option value="custom">✍️ Taip / Masukkan Tahun Data...</option>
                <option value="ALL">🌟 Semua Tahun (Semua Data)</option>
                <optgroup label="── Tahun Tunggal ──">
                  {availableYears.map(y => {
                    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
                    return (
                      <option key={y} value={y}>
                        {y} {isLeap ? '(Lompat)' : ''}
                      </option>
                    );
                  })}
                </optgroup>
                <optgroup label="── Pilihan Lanjutan ──">
                  <option value="multi_range">📅 Julat Banyak Tahun (Cth: 2020-2026)...</option>
                  <option value="all_modal">🌐 Tetapkan Semua Tahun...</option>
                </optgroup>
              </select>
            </div>

            <div className="h-4 w-px bg-slate-200"></div>

            {/* Direct Inline Year Input for quick entry */}
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="1800"
                max="3000"
                placeholder="Tahun..."
                value={quickYearInput}
                onChange={(e) => setQuickYearInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleQuickYearApply();
                }}
                className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono font-bold text-slate-800 text-center focus:ring-1 focus:ring-blue-500 focus:outline-none shadow-2xs"
                title="Masukkan tahun data pengguna contoh: 2000, 2026, 2300 (tekan Enter atau butang Set)"
              />
              <button
                type="button"
                onClick={handleQuickYearApply}
                className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-mono font-bold rounded transition cursor-pointer shadow-2xs"
                title="Guna tahun yang dimasukkan"
              >
                Set
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200"></div>

            <button
              onClick={() => {
                setYearModalTab('single');
                setShowCustomYearModal(true);
              }}
              className="px-2 py-0.5 bg-slate-200 hover:bg-blue-100 hover:text-blue-800 text-slate-700 text-[10px] font-mono font-bold rounded transition cursor-pointer flex items-center gap-1"
              title="Pilihan lanjutan memasukkan tahun data pengguna"
            >
              <Calendar className="w-3 h-3" />
              <span>Pilihan Tahun</span>
            </button>
          </div>
        </div>

        {/* Tab Bulan (Jan - Dis) */}
        <div className="flex-grow max-w-2xl overflow-x-auto select-none no-scrollbar flex items-center bg-slate-50 p-1 rounded border border-slate-200 shadow-xs">
          {Array.from({ length: 12 }).map((_, i) => {
            const mIdx = i + 1;
            const mNames = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
            const mNamesEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const displayLabel = lang === 'ms' ? mNames[i] : mNamesEn[i];
            const isActive = selectedMonth === mIdx;

            return (
              <button
                key={`tab-m-${mIdx}`}
                onClick={() => setSelectedMonth(mIdx)}
                className={`flex-1 text-center py-1 rounded text-xs font-mono transition cursor-pointer min-w-[50px] ${isActive ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
              >
                {displayLabel}
              </button>
            );
          })}
        </div>

        {/* Live Data Health & SHD Status Chip */}
        <div className="flex items-center gap-2">
          {currentHealth.hasMissing || currentHealth.hasErrors || (currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant) ? (
            <button
              type="button"
              onClick={() => {
                setIsHealthBannerDismissed(false);
                setIsShdModalOpen(true);
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs ${
                currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant
                  ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                  : currentHealth.hasErrors
                  ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                  : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
              }`}
              title="Klik untuk buka notifikasi dan pemeriksa format SHD"
            >
              <AlertTriangle className="w-3.5 h-3.5 animate-pulse text-amber-600" />
              <span>
                {currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant && `${currentHealth.shdReport.issues.length} Ralat SHD`}
                {currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant && currentHealth.hasMissing && ' • '}
                {currentHealth.hasMissing && `${currentHealth.missingCount}J Kosong`}
              </span>
              <span className="text-[9px] bg-white px-1.5 py-0.2 rounded border border-current opacity-80">
                {currentHealth.completionPercent}%
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsShdModalOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-2xs hover:bg-emerald-100 transition cursor-pointer"
              title="Format SHD sah dan data 100% lengkap. Klik untuk semakan."
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Format SHD Sah (100%)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsShdModalOpen(true)}
            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-[10.5px] font-mono font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Buka Pemeriksa Format SHD JUPEM"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Semak SHD</span>
          </button>
        </div>

        {/* Undo / Redo visual trigger badges */}
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 p-1 rounded shadow-xs">
          <button
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className={`p-1.5 rounded transition ${historyIndex > 0 ? 'text-slate-700 hover:bg-slate-200 hover:text-slate-900 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <span className="text-[10px] font-mono text-slate-500 px-1 font-semibold">
            {historyIndex + 1} / {history.length}
          </span>
          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className={`p-1.5 rounded transition ${historyIndex < history.length - 1 ? 'text-slate-700 hover:bg-slate-200 hover:text-slate-900 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. MAIN DASHBOARD CONTENT GRID */}
      <main className="flex-grow p-6 flex flex-col gap-6">

        {/* MAIN WORKSPACE */}
        <div className="w-full flex flex-col gap-6">

          {/* Notification Banner for Incomplete Data (Data Tak Cukup), Format SHD Errors, and Anomalies */}
          {(currentHealth.hasMissing || currentHealth.hasErrors || (currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant)) && !isHealthBannerDismissed && (
            <div className={`p-4 rounded-xl border shadow-sm transition-all animate-in fade-in slide-in-from-top-2 ${
              currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant
                ? 'bg-rose-50/95 border-rose-300 text-slate-800'
                : currentHealth.hasErrors && currentHealth.hasMissing
                ? 'bg-amber-50/95 border-amber-300 text-slate-800'
                : currentHealth.hasErrors
                ? 'bg-rose-50/95 border-rose-300 text-slate-800'
                : 'bg-purple-50/95 border-purple-300 text-slate-800'
            }`}>
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                    currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant
                      ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-200'
                      : currentHealth.hasErrors 
                      ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-200' 
                      : 'bg-purple-100 text-purple-700 ring-2 ring-purple-200'
                  }`}>
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant
                          ? (lang === 'ms' 
                              ? `⚠️ PEMBERITAHUAN: Ralat Format SHD & Data Tidak Cukup Dikesan (${currentHealth.shdReport.issues.length} Isu)`
                              : `⚠️ NOTICE: SHD Format Errors & Incomplete Data Detected (${currentHealth.shdReport.issues.length} Issues)`)
                          : currentHealth.hasMissing && currentHealth.hasErrors
                          ? (lang === 'ms' ? 'Pemberitahuan: Data Tidak Cukup & Anomali Dikesan' : 'Notice: Incomplete Tide Data & Anomalies Detected')
                          : currentHealth.hasMissing
                          ? (lang === 'ms' ? 'Pemberitahuan: Data Cerapan Pasang Surut Tidak Cukup' : 'Notice: Incomplete Tide Observation Data')
                          : (lang === 'ms' ? `Pemberitahuan: ${currentHealth.totalErrors} Ralat/Anomali Dikesan dalam Cerapan` : `Notice: ${currentHealth.totalErrors} Anomalies Detected in Observation Data`)}
                      </span>
                      
                      {currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-rose-600 text-white shadow-2xs">
                          Format Tak Ikut SHD
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-600 text-white shadow-2xs">
                          Format SHD Sah
                        </span>
                      )}

                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-white border border-slate-200 text-slate-700 shadow-2xs">
                        Bulan {selectedMonth} ({lang === 'ms' ? ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"][selectedMonth - 1] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][selectedMonth - 1]}) • {currentHealth.completionPercent}% Lengkap
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 leading-relaxed space-y-1">
                      {currentHealth.shdReport && !currentHealth.shdReport.isShdCompliant && (
                        <div className="text-rose-900 font-mono text-[11px] bg-rose-100/60 p-1.5 rounded border border-rose-200">
                          <strong>Format SHD Bermasalah:</strong> {currentHealth.shdReport.issues[0]?.message}
                          {currentHealth.shdReport.issues.length > 1 && (
                            <span className="ml-1 text-slate-600 font-sans">
                              (dan {currentHealth.shdReport.issues.length - 1} ralat format lain). Format SHD standard memerlukan: <strong>Tahun, Bulan, Hari, 24 Bacaan Jam, Jumlah (Sum), dan Purata (Mean)</strong>.
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {currentHealth.hasMissing && (
                          <span>
                            Dikesan <strong>{currentHealth.missingCount} jam data tak cukup (kosong / null)</strong> bagi bulan ini.
                            {currentHealth.incompleteDays.length > 0 && (
                              <span className="ml-1">
                                Hari tidak cukup: <strong>Hari {currentHealth.incompleteDays.slice(0, 6).join(', ')}{currentHealth.incompleteDays.length > 6 ? ` dan ${currentHealth.incompleteDays.length - 6} hari lagi` : ''}</strong>.
                              </span>
                            )}
                          </span>
                        )}
                        {currentHealth.hasErrors && (
                          <span>
                            Anomali sensor: {currentHealth.spikeCount > 0 && <span className="font-semibold text-rose-700">{currentHealth.spikeCount} Spike, </span>}
                            {currentHealth.flatlineCount > 0 && <span className="font-semibold text-amber-700">{currentHealth.flatlineCount} Sensor Pegun, </span>}
                            {currentHealth.oobCount > 0 && <span className="font-semibold text-red-700">{currentHealth.oobCount} Luar Had, </span>}
                            {currentHealth.devCount > 0 && <span className="font-semibold text-indigo-700">{currentHealth.devCount} Sisihan Ramalan.</span>}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons inside Banner */}
                <div className="flex flex-wrap items-center gap-2 self-stretch lg:self-auto shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => setIsShdModalOpen(true)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs font-mono"
                    title="Buka pemeriksa format SHD dan semakan terperinci"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Semak Format SHD ({currentHealth.shdReport?.issues.length || 0})</span>
                  </button>

                  {currentHealth.firstIssuePoint && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay(currentHealth.firstIssuePoint!.day);
                        setGraphViewMode('day');
                        notify(
                          `🎯 Memfokuskan Hari ${currentHealth.firstIssuePoint!.day} jam ${String(currentHealth.firstIssuePoint!.hour).padStart(2, '0')}:00 (${currentHealth.firstIssuePoint!.message})`,
                          'info'
                        );
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Fokuskan graf dan jadual kepada titik masalah pertama"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Kesan Titik Masalah</span>
                    </button>
                  )}

                  {currentHealth.hasMissing && (
                    <button
                      type="button"
                      onClick={() => handleCompleteFullYearData('zero_pad')}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Isikan tarikh/jam yang tidak cukup dengan nilai 0 mengikut piawaian JUPEM"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Cukupkan Nilai 0 (JUPEM)</span>
                    </button>
                  )}

                  {currentHealth.hasMissing && (
                    <button
                      type="button"
                      onClick={() => handleCompleteFullYearData('tidal_interpolate')}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Interpolasi tarikh dan jam yang hilang menggunakan keluk astronomi"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Interpolasi Pasang Surut</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsHealthBannerDismissed(true)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition cursor-pointer ml-1"
                    title="Tutup notifikasi amaran ini"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Graph Filter & Settings Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4 shadow-sm text-slate-700">
            
            {/* Row 1: Display Mode Tabs and Draw Mode */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
              {/* Graph Mode Selector */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-800 font-mono flex items-center gap-1">
                  📊 Paparan Graf:
                </span>
                <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 shadow-xs">
                  <button
                    onClick={() => setGraphViewMode('year')}
                    className={`px-3 py-1 text-[11px] font-mono rounded cursor-pointer transition ${graphViewMode === 'year' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {lang === 'ms' ? 'Tahunan' : 'Yearly'}
                  </button>
                  <button
                    onClick={() => setGraphViewMode('month')}
                    className={`px-3 py-1 text-[11px] font-mono rounded cursor-pointer transition ${graphViewMode === 'month' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {lang === 'ms' ? 'Bulanan' : 'Monthly'}
                  </button>
                  <button
                    onClick={() => setGraphViewMode('day')}
                    className={`px-3 py-1 text-[11px] font-mono rounded cursor-pointer transition ${graphViewMode === 'day' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {lang === 'ms' ? 'Harian' : 'Daily'}
                  </button>
                  <button
                    onClick={() => setGraphViewMode('range')}
                    className={`px-3 py-1 text-[11px] font-mono rounded cursor-pointer transition ${graphViewMode === 'range' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {lang === 'ms' ? 'Pilihan Tarikh' : 'Date Range'}
                  </button>
                </div>

                <button
                  onClick={downloadCurrentChartPoints}
                  className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono bg-emerald-600 hover:bg-emerald-700 text-white rounded shadow-xs cursor-pointer transition"
                  title="Muat turun data cerapan untuk paparan graf semasa yang telah dibetulkan"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'ms' ? 'Eksport Paparan Semasa (.txt)' : 'Export Current View (.txt)'}</span>
                </button>
              </div>

              {/* Right tools (Graph option buttons, Draw Mode and Offset) */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Option Button: Paparan Graf Cerapan vs Ramalan */}
                <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-xs text-slate-500 font-mono pl-1 hidden sm:inline">Pilihan Graf:</span>
                  <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setGraphDisplayMode('all')}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded cursor-pointer transition ${
                        graphDisplayMode === 'all'
                          ? 'bg-white text-slate-900 font-bold shadow-xs border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Papar kedua-dua graf cerapan dan ramalan serentak"
                    >
                      {lang === 'ms' ? 'Kedua-duanya' : 'Both'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGraphDisplayMode('obs')}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded cursor-pointer transition flex items-center gap-1.5 ${
                        graphDisplayMode === 'obs'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-blue-700'
                      }`}
                      title="Papar graf cerapan sebenar (OBS) sahaja"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${graphDisplayMode === 'obs' ? 'bg-white ring-1 ring-blue-300' : 'bg-blue-600'}`}></span>
                      <span>{lang === 'ms' ? 'Graf Cerapan' : 'Observed'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGraphDisplayMode('pred')}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded cursor-pointer transition flex items-center gap-1.5 ${
                        graphDisplayMode === 'pred'
                          ? 'bg-orange-500 text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-orange-700'
                      }`}
                      title="Papar graf ramalan (PRE) sahaja"
                    >
                      <span className={`w-2 h-0.5 border-t border-dashed ${graphDisplayMode === 'pred' ? 'border-white' : 'border-orange-500'}`}></span>
                      <span>{lang === 'ms' ? 'Graf Ramalan' : 'Forecast'}</span>
                    </button>
                  </div>
                </div>

                {/* Draw Mode selection buttons */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-mono">Mod Sunting:</span>
                  <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 shadow-xs">
                    <button
                      onClick={() => {
                        setDrawMode(false);
                        setIsSelectMode(false);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded cursor-pointer transition ${(!drawMode && !isSelectMode) ? 'bg-blue-600 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
                    >
                      {t.normalMode}
                    </button>
                    <button
                      onClick={() => {
                        setDrawMode(false);
                        setIsSelectMode(true);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded cursor-pointer transition ${isSelectMode ? 'bg-amber-500 text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
                    >
                      {lang === 'ms' ? 'Pilih Banyak' : 'Multi-Select'}
                    </button>
                  </div>
                </div>

                {/* Prediction Offset adjustments */}
                <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded border border-slate-200 shadow-xs text-xs">
                  <span className="text-slate-500 font-mono">{t.offset}:</span>
                  <input
                    type="number"
                    value={predOffset}
                    onChange={(e) => setPredOffset(parseInt(e.target.value) || 0)}
                    className="w-12 bg-white text-center text-xs font-mono font-bold text-slate-800 rounded py-0.5 border border-slate-200"
                  />
                  <span className="text-slate-400 font-mono">cm</span>
                  <button 
                    onClick={() => setPredOffset(0)}
                    className="text-[10px] text-slate-500 hover:text-blue-600 underline font-mono cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Graph Mode Contextual Filters */}
            {graphViewMode === 'day' && (
              <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-lg border border-slate-200 animate-fadeIn text-xs">
                <span className="font-mono text-slate-600 font-bold shrink-0">Pilih Hari untuk Paparan:</span>
                <div className="flex flex-wrap gap-1.5 max-h-[75px] overflow-y-auto p-1.5 bg-white border border-slate-200 rounded-md w-full">
                  {Array.from({ length: new Date(typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026), selectedMonth, 0).getDate() }).map((_, idx) => {
                    const dVal = idx + 1;
                    const isSel = selectedDay === dVal;
                    return (
                      <button
                        key={`day-btn-${dVal}`}
                        onClick={() => setSelectedDay(dVal)}
                        className={`w-7 h-7 text-xs font-mono rounded transition-all cursor-pointer flex items-center justify-center border ${isSel ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-xs' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                      >
                        {dVal}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {graphViewMode === 'range' && (
              <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200 animate-fadeIn text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">Mula Tarikh:</span>
                  <select 
                    value={customStartDay} 
                    onChange={(e) => setCustomStartDay(parseInt(e.target.value))}
                    className="bg-white border border-slate-200 rounded p-1 text-xs font-mono"
                  >
                    {Array.from({ length: new Date(typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026), customStartMonth, 0).getDate() }).map((_, i) => (
                      <option key={`start-d-${i+1}`} value={i+1}>Hari {i+1}</option>
                    ))}
                  </select>
                  <select 
                    value={customStartMonth} 
                    onChange={(e) => {
                      const m = parseInt(e.target.value);
                      const baseYear = typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026);
                      setCustomStartMonth(m);
                      // safe check day limits
                      const maxDays = new Date(baseYear, m, 0).getDate();
                      if (customStartDay > maxDays) setCustomStartDay(maxDays);
                    }}
                    className="bg-white border border-slate-200 rounded p-1 text-xs font-mono"
                  >
                    {["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"].map((mName, i) => (
                      <option key={`start-m-${i+1}`} value={i+1}>{mName}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">Tamat Tarikh:</span>
                  <select 
                    value={customEndDay} 
                    onChange={(e) => setCustomEndDay(parseInt(e.target.value))}
                    className="bg-white border border-slate-200 rounded p-1 text-xs font-mono"
                  >
                    {Array.from({ length: new Date(typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026), customEndMonth, 0).getDate() }).map((_, i) => (
                      <option key={`end-d-${i+1}`} value={i+1}>Hari {i+1}</option>
                    ))}
                  </select>
                  <select 
                    value={customEndMonth} 
                    onChange={(e) => {
                      const m = parseInt(e.target.value);
                      const baseYear = typeof selectedYear === 'number' ? selectedYear : (points[0]?.y || 2026);
                      setCustomEndMonth(m);
                      const maxDays = new Date(baseYear, m, 0).getDate();
                      if (customEndDay > maxDays) setCustomEndDay(maxDays);
                    }}
                    className="bg-white border border-slate-200 rounded p-1 text-xs font-mono"
                  >
                    {["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"].map((mName, i) => (
                      <option key={`end-m-${i+1}`} value={i+1}>{mName}</option>
                    ))}
                  </select>
                </div>

                {rangeErrorText && (
                  <span className="text-rose-600 font-bold text-xs bg-rose-50 px-2 py-1 rounded border border-rose-100">
                    {rangeErrorText}
                  </span>
                )}
              </div>
            )}

          </div>

          {/* The Large Tide Graph stage */}
          <TideChart 
            points={chartPoints} 
            lang={lang} 
            onPointsUpdated={(updatedRangePoints, action, details, bypassHistory = false) => {
              // High-performance key-based lookup map for O(1) checks
              const lookup = new Map<string, TidePoint>();
              updatedRangePoints.forEach(up => {
                lookup.set(`${up.y}-${up.m}-${up.d}-${up.h}`, up);
              });

              const merged = points.map(p => {
                const match = lookup.get(`${p.y}-${p.m}-${p.d}-${p.h}`);
                if (match) {
                  return {
                    ...p,
                    val: match.val,
                    anomaly: match.anomaly
                  };
                }
                return p;
              });
              updateDataState(merged, action, details, bypassHistory);
            }}
            drawMode={drawMode}
            selectMode={isSelectMode}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < history.length - 1}
            displayMode={graphDisplayMode}
            onDisplayModeChange={setGraphDisplayMode}
          />

        </div>
      </main>

      {/* 5. INTERACTIVE SOURCE DATA TEXT AREAS & EXPORTS BOTTOM PANEL */}
      <section className="bg-white border-t border-slate-200 p-6 flex flex-col xl:flex-row gap-6 text-slate-700">
        
        {/* Observ text area panel */}
        <div className="flex-1 flex flex-col gap-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-800 font-mono tracking-wide uppercase">
              {t.observationData}
            </span>
            <div className="flex gap-2 items-center">
              <button 
                onClick={handleCopyClipboard}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-slate-50 hover:bg-slate-100 rounded border border-slate-200 cursor-pointer text-slate-700 hover:text-slate-900 transition shadow-xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                <span>{copied ? t.copied : "Salin Teks"}</span>
              </button>
              <button 
                onClick={handleDownloadFile}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 cursor-pointer text-blue-600 hover:text-blue-700 transition shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Eksport Fail</span>
              </button>
              <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 ml-1 h-7 items-center shadow-3xs" title={lang === 'ms' ? "Format data cerapan SHD JUPEM" : "SHD JUPEM observation data format"}>
                <button
                  type="button"
                  onClick={() => setExportDateFormat('SHD_VERTICAL')}
                  className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition cursor-pointer ${exportDateFormat === 'SHD_VERTICAL' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title={lang === 'ms' ? "Format SHD Rasmi 29-Baris: Tahun, Bulan, Hari, 24 Jam, Sum, Mean" : "Official 29-Line SHD Format: Year, Month, Day, 24 Hours, Sum, Mean"}
                >
                  SHD 29B
                </button>
                <button
                  type="button"
                  onClick={() => setExportDateFormat('Y,M,D')}
                  className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition cursor-pointer ${exportDateFormat === 'Y,M,D' ? 'bg-slate-700 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title={lang === 'ms' ? "Standard JUPEM (Contoh: 2026,7,1)" : "JUPEM Standard (Example: 2026,7,1)"}
                >
                  Y,M,D
                </button>
                <button
                  type="button"
                  onClick={() => setExportDateFormat('D,M,Y')}
                  className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition cursor-pointer ${exportDateFormat === 'D,M,Y' ? 'bg-slate-700 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title={lang === 'ms' ? "Lain-lain (Contoh: 1,7,2026)" : "Other (Example: 1,7,2026)"}
                >
                  D,M,Y
                </button>
              </div>
              <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 ml-1 h-7 items-center shadow-3xs">
                <button
                  type="button"
                  onClick={() => setRawTextScope('month')}
                  className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition cursor-pointer ${rawTextScope === 'month' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title={lang === 'ms' ? "Papar data cerapan bulanan" : "Show monthly observation data"}
                >
                  {lang === 'ms' ? 'Bulan' : 'Month'}
                </button>
                <button
                  type="button"
                  onClick={() => setRawTextScope('year')}
                  className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition cursor-pointer ${rawTextScope === 'year' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title={lang === 'ms' ? "Papar data cerapan tahunan (Setahun)" : "Show yearly observation data (Full Year)"}
                >
                  {lang === 'ms' ? 'Setahun' : 'Year'}
                </button>
              </div>
            </div>
          </div>
          <textarea
            value={rawText}
            onChange={(e) => handleRawTextChange(e.target.value)}
            className="w-full h-48 bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs rounded-lg p-3 leading-relaxed focus:ring-1 focus:ring-blue-500 focus:outline-none select-text resize-none shadow-xs"
            placeholder={
              rawTextScope === 'year'
                ? (lang === 'ms' ? "Tampal data cerapan menegak JUPEM (Setahun) di sini..." : "Paste full year JUPEM vertical observation data here...")
                : (lang === 'ms' ? "Tampal data cerapan menegak JUPEM (Bulan Semasa) di sini..." : "Paste current month JUPEM vertical observation data here...")
            }
          />

        </div>

        {/* Central JUPEM Advanced Export Panel */}
        <div className="flex-1 flex flex-col gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-1.5 text-slate-800 font-bold border-b border-slate-200 pb-1.5">
            <Download className="w-4 h-4 text-blue-600" />
            <span>Export Data Tides</span>
          </div>
          
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Sila pilih jenis data dan tempoh masa untuk dimuat turun dalam format menegak rasmi JUPEM (.txt).
          </p>

          <div className="grid grid-cols-2 gap-3 mt-1">
            {/* OBS Column */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-blue-700 tracking-wider block font-mono">
                📈 Data Cerapan (OBS)
              </span>
              <button
                onClick={downloadCurrentMonthObs}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-mono rounded transition cursor-pointer shadow-2xs font-semibold"
                title="Muat turun data cerapan bulan semasa yang telah dibetulkan"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Bulan Ini (OBS)</span>
              </button>
              <button
                onClick={downloadFullYearObs}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-mono rounded transition cursor-pointer font-semibold"
                title="Muat turun keseluruhan data cerapan setahun yang telah dibetulkan"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Setahun (OBS)</span>
              </button>
            </div>

            {/* PRE Column */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block font-mono">
                🔮 Data Ramalan (PRE)
              </span>
              <button
                onClick={downloadCurrentMonthPre}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-mono rounded transition cursor-pointer shadow-2xs font-semibold"
                title="Muat turun rujukan ramalan astronomi bulan semasa"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Bulan Ini (PRE)</span>
              </button>
              <button
                onClick={downloadFullYearPre}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-mono rounded transition cursor-pointer font-semibold"
                title="Muat turun keseluruhan rujukan ramalan astronomi setahun"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Setahun (PRE)</span>
              </button>
            </div>
          </div>


          <div className="bg-amber-50 border border-amber-200 rounded p-2 text-[9.5px] text-amber-800 leading-normal font-mono mt-1">
            ⚠️ <strong>Sila Ambil Perhatian:</strong> Data Ramalan Astronomi (PRE) adalah rujukan hidro-astronomi tetap dan <strong>tidak boleh disunting</strong>. Hanya data Cerapan (OBS) sahaja yang boleh ditambah-baik dan dibetulkan nilainya.
          </div>
        </div>

      </section>

      {/* 4. JUPEM ANNUAL DATA MERGER OVERLAY MODAL */}
      {isMergerOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-blue-400" />
                <div>
                  <h2 className="text-base font-bold leading-none">Pilihan Data Tahunan</h2>
                  <p className="text-[10px] text-slate-400 font-mono mt-1">Proses Fail Cerapan (.SH/.OBS) dengan atau tanpa Fail Ramalan (.PRE) ke Data 1 Tahun</p>
                </div>
              </div>
              <button 
                onClick={() => setIsMergerOpen(false)}
                className="text-slate-400 hover:text-white font-mono text-lg font-bold cursor-pointer transition p-1"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-grow">
              
              {/* Dual upload section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 1. PRE Files Box */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      1. Fail Ramalan
                      <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-normal">Opsional</span>
                    </span>
                    {preFileList.length > 0 && (
                      <button 
                        onClick={() => setPreFileList([])} 
                        className="text-[10px] text-rose-600 hover:underline font-mono"
                      >
                        [Kosongkan]
                      </button>
                    )}
                  </div>

                  <p className="text-[10.5px] text-slate-500 leading-relaxed mb-3">
                    Muat naik fail ramalan (.PRE) jika ingin membuat perbandingan. Anda boleh terus memproses data cerapan tanpa memuat naik fail ramalan.
                  </p>

                  <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white rounded-lg p-5 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 shadow-2xs">
                    <UploadCloud className="w-6 h-6 text-slate-400" />
                    <span className="text-xs text-slate-700 font-bold">Pilih Fail PRE (Opsional)</span>
                    <span className="text-[10px] text-slate-400">Muat naik fail .PRE, .txt JUPEM</span>
                    <input 
                      type="file" 
                      multiple 
                      accept=".txt,.pre,.PRE" 
                      onChange={handlePreFilesUpload} 
                      className="hidden" 
                    />
                  </label>

                  {/* Pre files checklist */}
                  {preFileList.length > 0 ? (
                    <div className="mt-3 space-y-1.5 max-h-36 overflow-y-auto bg-white p-2 border border-slate-200 rounded-lg">
                      {preFileList.map((f, i) => (
                        <div key={i} className="flex items-center justify-between text-[10.5px] font-mono text-slate-600 border-b border-slate-100 pb-1 last:border-0 last:pb-0">
                          <span className="truncate max-w-[240px]" title={f.name}>📄 {f.name}</span>
                          <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1 py-0.2 rounded font-bold border border-emerald-100">Parsed</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 text-center py-4 bg-slate-100/50 border border-slate-200 rounded-lg text-slate-400 font-mono text-[10.5px]">
                      Tiada fail ramalan (Boleh proses cerapan sahaja)
                    </div>
                  )}
                </div>

                {/* 2. OBS Files Box */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                      <Anchor className="w-4 h-4 text-blue-600" />
                      2. Fail Cerapan Raw (Pecahan SH / OBS)
                    </span>
                    {obsFileList.length > 0 && (
                      <button 
                        onClick={() => setObsFileList([])} 
                        className="text-[10px] text-rose-600 hover:underline font-mono"
                      >
                        [Kosongkan]
                      </button>
                    )}
                  </div>

                  <p className="text-[10.5px] text-slate-500 leading-relaxed mb-3">
                    Muat naik fail-fail cerapan raw (.SH / .OBS / .txt). Boleh diproses terus walaupun tanpa fail ramalan.
                  </p>

                  <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white rounded-lg p-5 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 shadow-2xs">
                    <UploadCloud className="w-6 h-6 text-slate-400" />
                    <span className="text-xs text-slate-700 font-bold">Pilih Fail OBS / Cerapan</span>
                    <span className="text-[10px] text-slate-400">Muat naik satu atau lebih fail .sh, .txt JUPEM</span>
                    <input 
                      type="file" 
                      multiple 
                      accept=".txt,.sh,.SH,.dat,.obs,.OBS" 
                      onChange={handleObsFilesUpload} 
                      className="hidden" 
                    />
                  </label>

                  {/* Obs files checklist */}
                  {obsFileList.length > 0 ? (
                    <div className="mt-3 space-y-1.5 max-h-36 overflow-y-auto bg-white p-2 border border-slate-200 rounded-lg">
                      {obsFileList.map((f, i) => (
                        <div key={i} className="flex items-center justify-between text-[10.5px] font-mono text-slate-600 border-b border-slate-100 pb-1 last:border-0 last:pb-0">
                          <span className="truncate max-w-[240px]" title={f.name}>📄 {f.name}</span>
                          <span className="text-[9px] bg-blue-50 text-blue-700 px-1 py-0.2 rounded font-bold border border-blue-100">Parsed</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 text-center py-4 bg-slate-100/50 border border-slate-200 rounded-lg text-slate-400 font-mono text-[10.5px]">
                      Sedia untuk fail cerapan/OBS...
                    </div>
                  )}
                </div>

              </div>

              {/* Configurations section */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 block font-mono">Tahun</label>
                    {((mergeYear % 4 === 0 && mergeYear % 100 !== 0) || mergeYear % 400 === 0) && (
                      <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-mono font-bold">
                        Tahun Lompat (366 hari)
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input 
                      type="number"
                      min="1800"
                      max="3000"
                      value={mergeYear || ""} 
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setMergeYear(isNaN(val) ? 2026 : val);
                      }}
                      placeholder="Masukkan tahun, cth: 2000, 2026, 2300..."
                      className="w-full bg-white border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-800 outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                    <span className="text-[10px] text-slate-400 font-mono">Pilihan Pantas:</span>
                    {[2000, 2024, 2025, 2026, 2027, 2030, 2100, 2300].map(yr => (
                      <button
                        key={`preset-m-${yr}`}
                        type="button"
                        onClick={() => setMergeYear(yr)}
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border transition cursor-pointer ${
                          mergeYear === yr
                            ? 'bg-blue-600 text-white border-blue-600 font-bold'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Option for Incomplete SHD Data -> Satu butang sahaja */}
                <div className="mt-4 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 block font-mono">
                      Interpolasi Data SHD yang Tiada Tarikh / Tak Cukup:
                    </label>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-bold border border-indigo-200">
                      ✓ Data Asal 100% Kekal
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {([
                      {
                        mode: 'zero_pad' as const,
                        title: 'Biarkan Jam / Tarikh Tiada Sebagai Kosong (Disyorkan)',
                        desc: 'Data asal tidak diubah. Jam yang tiada dipaparkan kosong pada graf (tiada spike palsu) dan ditulis 0 semasa eksport SHD mengikut piawai JUPEM.',
                      },
                      {
                        mode: 'tidal_interpolate' as const,
                        title: 'Interpolasikan Jam / Tarikh Tiada (Model Pasang Surut Anggaran)',
                        desc: 'Data asal tidak diubah. Jam yang tiada diisi model pasang surut anggaran stesen (bukan pemalar harmonik sebenar), jadi mungkin ada lompatan di hujung jurang.',
                      },
                    ]).map(opt => {
                      const on = mergeFillMode === opt.mode;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => setMergeFillMode(opt.mode)}
                          aria-pressed={on}
                          className={`w-full p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                            on ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          <div className="flex-1">
                            <div className="text-xs font-bold font-mono flex items-center gap-2">
                              <Sparkles className={`w-4 h-4 shrink-0 ${on ? 'text-amber-300' : 'text-slate-400'}`} />
                              <span>{opt.title}</span>
                            </div>
                            <p className={`text-[10.5px] mt-1 leading-snug font-sans ${on ? 'text-indigo-100' : 'text-slate-500'}`}>{opt.desc}</p>
                          </div>
                          {on && (
                            <span className="text-[9.5px] bg-white/20 text-white px-2.5 py-1 rounded-md font-mono font-bold uppercase tracking-wider shrink-0 ml-3">
                              Aktif
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Error messages if any */}
              {mergeError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-mono">
                  {mergeError}
                </div>
              )}

              {/* Run merge button */}
              <div className="flex justify-center">
                <button
                  onClick={handleRunMerge}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs font-mono rounded-lg transition shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 animate-spin-slow" />
                  RUN
                </button>
              </div>

              {/* Merge Results Reporting */}
              {mergedResults && (
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-4">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Penggabungan Sintesis Berjaya! Laporan Keputusan Tahun {mergedResults.year}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-white p-3 border border-emerald-100 rounded-lg shadow-2xs">
                      <p className="text-[9px] uppercase tracking-wider text-slate-400 font-mono leading-none">Tahun Pasang Surut</p>
                      <p className="text-base font-mono font-bold text-slate-800 mt-1">{mergedResults.year}</p>
                    </div>
                    <div className="bg-white p-3 border border-emerald-100 rounded-lg shadow-2xs">
                      <p className="text-[9px] uppercase tracking-wider text-slate-400 font-mono leading-none">Jumlah Hari</p>
                      <p className="text-base font-mono font-bold text-slate-800 mt-1">{mergedResults.points.length / 24} Hari</p>
                    </div>
                    <div className="bg-white p-3 border border-emerald-100 rounded-lg shadow-2xs">
                      <p className="text-[9px] uppercase tracking-wider text-slate-400 font-mono leading-none">Titik Ramalan (PRE)</p>
                      <p className="text-base font-mono font-bold text-emerald-700 mt-1">
                        {mergedResults.preCount > 0 ? `${mergedResults.preCount} / ${mergedResults.points.length}` : 'Tiada (Tanpa PRE)'}
                      </p>
                    </div>
                    <div className="bg-white p-3 border border-emerald-100 rounded-lg shadow-2xs">
                      <p className="text-[9px] uppercase tracking-wider text-slate-400 font-mono leading-none">Titik Cerapan (OBS)</p>
                      <p className="text-base font-mono font-bold text-blue-700 mt-1">{mergedResults.obsCount} / {mergedResults.points.length}</p>
                    </div>
                  </div>

                  {/* Actions to load or download */}
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 border-t border-emerald-100 pt-3.5">
                    <button
                      onClick={handleLoadMergedWorkspace}
                      className="w-full sm:w-auto px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      Muat ke dalam Workspace Aktif JUPEM
                    </button>

                    <button
                      onClick={downloadMergedObs}
                      className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Muat Turun OBS Setahun (.txt)
                    </button>

                    {mergedResults.preCount > 0 && (
                      <button
                        onClick={downloadMergedPre}
                        className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Muat Turun PRE Setahun (.txt)
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 text-[10.5px] text-slate-400 flex items-center gap-2 font-mono">
              <Info className="w-4 h-4 text-blue-500 shrink-0" />
              <span>Nota: Memuatkan data gabungan ke workspace aktif akan menetapkan semula sejarah suntingan semasa anda.</span>
            </div>

          </div>
        </div>
      )}

      {/* Custom Year & Multi-Year Selection Modal */}
      {showCustomYearModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm">
                  {lang === 'ms' ? 'Pilihan Tahun Pasang Surut / Multi-Year' : 'Select Tide Data Year / Multi-Year'}
                </h3>
              </div>
              <button
                onClick={() => setShowCustomYearModal(false)}
                className="text-slate-400 hover:text-white transition cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-3 pt-2 gap-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setYearModalTab('range')}
                className={`px-3 py-2 rounded-t-lg font-bold transition cursor-pointer flex items-center gap-1.5 border-t border-x ${
                  yearModalTab === 'range'
                    ? 'bg-white text-blue-600 border-slate-200 -mb-px shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                <span>📅 Julat Banyak Tahun</span>
              </button>
              <button
                type="button"
                onClick={() => setYearModalTab('all')}
                className={`px-3 py-2 rounded-t-lg font-bold transition cursor-pointer flex items-center gap-1.5 border-t border-x ${
                  yearModalTab === 'all'
                    ? 'bg-white text-indigo-600 border-slate-200 -mb-px shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                <span>🌟 Semua Tahun</span>
              </button>
              <button
                type="button"
                onClick={() => setYearModalTab('single')}
                className={`px-3 py-2 rounded-t-lg font-bold transition cursor-pointer flex items-center gap-1.5 border-t border-x ${
                  yearModalTab === 'single'
                    ? 'bg-white text-slate-800 border-slate-200 -mb-px shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                <span>📌 Satu Tahun</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* TAB 1: JULAT BANYAK TAHUN */}
              {yearModalTab === 'range' && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-mono text-slate-700 font-semibold mb-2">
                      {lang === 'ms' ? 'Pilih Julat Tahun untuk Dimuatkan ke Workspace:' : 'Select Year Range to Load:'}
                    </span>
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <label className="block text-[11px] font-mono text-slate-500 font-bold uppercase mb-1">
                          Tahun Mula:
                        </label>
                        <input
                          type="number"
                          min="1800"
                          max="3000"
                          value={rangeStartYear}
                          onChange={(e) => setRangeStartYear(parseInt(e.target.value) || 2000)}
                          className="w-full bg-white border border-slate-300 focus:border-blue-500 text-slate-800 font-mono font-bold text-sm rounded-md px-2.5 py-1.5 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono text-slate-500 font-bold uppercase mb-1">
                          Tahun Akhir:
                        </label>
                        <input
                          type="number"
                          min="1800"
                          max="3000"
                          value={rangeEndYear}
                          onChange={(e) => setRangeEndYear(parseInt(e.target.value) || 2300)}
                          className="w-full bg-white border border-slate-300 focus:border-blue-500 text-slate-800 font-mono font-bold text-sm rounded-md px-2.5 py-1.5 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preset Buttons */}
                  <div>
                    <span className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                      {lang === 'ms' ? 'Pilihan Pantas Julat Tahun:' : 'Quick Range Presets:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '🌟 2000 - 2300 (301 Tahun)', s: 2000, e: 2300 },
                        { label: '2000 - 2100 (100 Tahun)', s: 2000, e: 2100 },
                        { label: '2000 - 2050 (50 Tahun)', s: 2000, e: 2050 },
                        { label: '7 Tahun (2020-2026)', s: 2020, e: 2026 },
                        { label: '10 Tahun (2017-2026)', s: 2017, e: 2026 },
                        { label: '20 Tahun (2007-2026)', s: 2007, e: 2026 },
                      ].map(preset => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setRangeStartYear(preset.s);
                            setRangeEndYear(preset.e);
                          }}
                          className={`px-2 py-1 text-xs font-mono rounded border transition cursor-pointer ${
                            preset.s === 2000 && preset.e === 2300
                              ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold hover:bg-blue-100'
                              : 'bg-slate-100 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 text-slate-700 border-slate-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        loadStationYearRange(selectedStation.id, rangeStartYear, rangeEndYear, injectErrors);
                        setShowCustomYearModal(false);
                      }}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Layers className="w-4 h-4" />
                      <span>{lang === 'ms' ? `Muat & Jana Julat ${Math.min(rangeStartYear, rangeEndYear)} - ${Math.max(rangeStartYear, rangeEndYear)} (${Math.abs(rangeEndYear - rangeStartYear) + 1} Tahun)` : 'Load Multi-Year Range'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SEMUA TAHUN */}
              {yearModalTab === 'all' && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-indigo-50/80 border border-indigo-100 rounded-lg text-xs font-mono text-indigo-900 leading-relaxed">
                    <p className="font-bold text-indigo-950 mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>Mod Paparan Semua Tahun (All Years Active)</span>
                    </p>
                    {lang === 'ms' 
                      ? 'Memilih pilihan ini membolehkan paparan jadual, carta pasang surut, dan eksport data memproses keseluruhan rekod dari semua tahun yang ada serentak.' 
                      : 'Selecting this option enables the table, chart, and export views to display and process data across all available years.'}
                  </div>

                  <div>
                    <span className="block text-[11px] font-mono text-slate-500 uppercase tracking-wider mb-2 font-bold">
                      {lang === 'ms' ? 'Tahun-tahun sedia ada dalam memori:' : 'Available years in memory:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-lg">
                      {availableYears.map(yr => (
                        <span key={`avail-${yr}`} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-xs font-mono text-slate-700 font-semibold shadow-2xs">
                          {yr}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedYear('ALL');
                        setShowCustomYearModal(false);
                      }}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{lang === 'ms' ? 'Aktifkan Paparan Semua Tahun' : 'Activate All Years View'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loadStationYear(selectedStation.id, 'ALL', injectErrors);
                        setShowCustomYearModal(false);
                      }}
                      className="py-2.5 px-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer flex items-center gap-1.5"
                      title="Jana semula data sintetik untuk semua tahun"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Jana Semua</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: MASUKKAN TAHUN DATA PENGGUNA */}
              {yearModalTab === 'single' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-700 font-bold mb-1.5">
                      {lang === 'ms' ? 'Taip / Masukkan Tahun Data Pengguna (1800 - 3000):' : 'Enter User Data Year (1800 - 3000):'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1800"
                        max="3000"
                        value={customYearInput}
                        onChange={(e) => setCustomYearInput(e.target.value)}
                        placeholder="Contoh: 2000, 2026, 2100, 2300..."
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCustomYearSubmit(e);
                        }}
                        className="flex-grow bg-slate-50 border border-slate-300 focus:border-blue-500 focus:bg-white text-slate-800 font-mono font-bold text-sm rounded-lg px-3 py-2 outline-none"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleCustomYearSubmit(e)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer"
                      >
                        {lang === 'ms' ? 'Tetapkan' : 'Set Year'}
                      </button>
                    </div>
                  </div>

                  {/* Dual Action Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCustomYearSubmit()}
                      className="p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 rounded-lg text-left transition cursor-pointer shadow-2xs"
                    >
                      <div className="font-bold text-xs flex items-center gap-1.5">
                        <span>⚡ Tetapkan & Muat Stesen</span>
                      </div>
                      <p className="text-[10px] text-blue-700 font-mono mt-1 leading-snug">
                        Menjana dan memuatkan data pasang surut stesen bagi tahun yang dimasukkan.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRetagCurrentDataYear()}
                      className="p-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 rounded-lg text-left transition cursor-pointer shadow-2xs"
                    >
                      <div className="font-bold text-xs flex items-center gap-1.5">
                        <span>🏷️ Labelkan Data Semasa</span>
                      </div>
                      <p className="text-[10px] text-indigo-700 font-mono mt-1 leading-snug">
                        Mengekalkan titik cerapan yang sedang disunting dan menukar label tahunnya ke tahun ini.
                      </p>
                    </button>
                  </div>

                  <div>
                    <span className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">
                      {lang === 'ms' ? 'Pilihan Pantas Tahun:' : 'Quick Select Year:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[1980, 1990, 2000, 2010, 2020, 2024, 2025, 2026, 2030, 2050, 2100, 2200, 2300].map(yr => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => {
                            if (!availableYears.includes(yr)) {
                              setAvailableYears(prev => [...prev, yr].sort((a, b) => a - b));
                            }
                            setSelectedYear(yr);
                            setQuickYearInput(yr.toString());
                            ensureYearLoaded(yr);
                            setShowCustomYearModal(false);
                          }}
                          className={`px-2.5 py-1 text-xs font-mono rounded border transition cursor-pointer ${
                            selectedYear === yr
                              ? 'bg-blue-600 text-white border-blue-600 font-bold'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {yr}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg text-[11px] text-blue-800 leading-relaxed font-mono">
                💡 {lang === 'ms' 
                  ? 'Anda juga boleh terus memuat naik / heret fail SHD atau menegak JUPEM sebarang tahun atau banyak tahun sekaligus; sistem akan mengesan semua tahun secara automatik.' 
                  : 'You can also directly upload / drag & drop SHD or JUPEM files for any single or multiple years; the system will detect all years automatically.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* JUPEM Annual Publication PDF Preview Modal */}
      {isPublishOpen && (
        <JupemPublishModal 
          isOpen={isPublishOpen} 
          onClose={() => setIsPublishOpen(false)} 
          points={points} 
          station={selectedStation} 
          lang={lang} 
        />
      )}

      {/* Multi-Format Tide Data Converter & JUPEM MSL Chart/Report Modal */}
      <TideConverterModal
        isOpen={isConverterOpen}
        onClose={() => setIsConverterOpen(false)}
        points={points}
        station={selectedStation}
        selectedYear={selectedYear}
        onApplyFullYearToWorkspace={(completedPoints, yr, summaryLabel) => {
          setSelectedYear(yr);
          setQuickYearInput(yr.toString());
          setRawTextScope('year');
          setRawText(formatToJupem(completedPoints, exportDateFormat));
          updateDataState(
            completedPoints,
            summaryLabel,
            `Melengkapkan data setahun penuh (${completedPoints.length} jam) bagi tahun ${yr}`,
            false,
            true
          );
        }}
        onOpenPublishBook={() => {
          setIsConverterOpen(false);
          setIsPublishOpen(true);
        }}
      />

      {/* SHD Format & Data Quality Inspector Modal */}
      <ShdValidationModal
        isOpen={isShdModalOpen}
        onClose={() => setIsShdModalOpen(false)}
        report={currentHealth.shdReport || validateShdFormat(rawText, points)}
        rawText={rawText}
        points={points}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onCompleteFullYear={(mode) => handleCompleteFullYearData(mode)}
        onImportVerifiedText={(text) => handleFileImport(text, 'overwrite')}
        onFocusIssuePoint={(day, hour, msg) => {
          setSelectedDay(day);
          setGraphViewMode('day');
          notify(`🎯 Memfokuskan Hari ${day} jam ${String(hour).padStart(2, '0')}:00 (${msg})`, 'info');
        }}
      />

      {/* FOOTER copyright bar */}
      <footer className="bg-slate-100 border-t border-slate-200 py-3.5 text-center text-[10px] font-mono text-slate-500">
        <p>© 2026 Jabatan Ukur dan Pemetaan Malaysia (JUPEM) • Sistem Kawalan Mutu Cerapan Hidrografi Automatik Pintar</p>
      </footer>

      {/* Floating Notification Toast */}
      {toast && (
        <div 
          role="alert"
          className={`fixed bottom-6 right-6 z-50 max-w-md p-4 rounded-xl shadow-2xl border text-xs font-mono flex items-start gap-3 transition-all animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-100 border-rose-700 shadow-rose-950/50'
              : toast.type === 'success'
              ? 'bg-emerald-950 text-emerald-100 border-emerald-700 shadow-emerald-950/50'
              : 'bg-slate-900 text-slate-100 border-slate-700 shadow-slate-950/50'
          }`}
        >
          <div className="flex-1 whitespace-pre-line leading-relaxed">
            {toast.message}
          </div>
          <button 
            type="button"
            onClick={() => setToast(null)}
            className="text-white/60 hover:text-white cursor-pointer ml-2 p-0.5 rounded hover:bg-white/10"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

    </div>
  );
}
