import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Printer, 
  Info, 
  Sparkles, 
  Compass, 
  Download, 
  Settings, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  FileText, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Eye, 
  BookOpen, 
  Layers, 
  BarChart2, 
  Calendar, 
  RefreshCw,
  Waves,
  Table as TableIcon
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { TidePoint, Station, Language } from '../types';
import { MALAYSIA_STATIONS, generateMonthData } from '../data/samples';
import { downloadSvgAsFile } from '../utils/pdfGenerator';

interface JupemPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: TidePoint[];
  station: Station;
  lang: Language;
}

// Lunar and Declination events for each month in 2026 to render JUPEM style symbols
interface LunarEvent {
  day: number;
  char?: 'N' | 'E' | 'S';
  symbol?: '○' | '●' | '🌗' | '🌓';
}

const LUNAR_EVENTS_2026: Record<number, LunarEvent[]> = {
  1: [
    { day: 3, symbol: '○' },
    { day: 7, char: 'N' },
    { day: 10, symbol: '🌗', char: 'E' },
    { day: 14, char: 'S' },
    { day: 18, symbol: '●' },
    { day: 21, char: 'E' },
    { day: 26, symbol: '🌓' }
  ],
  2: [
    { day: 1, symbol: '○' },
    { day: 4, char: 'N' },
    { day: 9, symbol: '🌗', char: 'E' },
    { day: 13, char: 'S' },
    { day: 17, symbol: '●' },
    { day: 20, char: 'E' },
    { day: 25, symbol: '🌓' }
  ],
  3: [
    { day: 3, symbol: '○' },
    { day: 6, char: 'N' },
    { day: 11, symbol: '🌗', char: 'E' },
    { day: 15, char: 'S' },
    { day: 19, symbol: '●' },
    { day: 22, char: 'E' },
    { day: 26, symbol: '🌓' }
  ],
  4: [
    { day: 2, symbol: '○' },
    { day: 5, char: 'N' },
    { day: 9, symbol: '🌗', char: 'E' },
    { day: 13, char: 'S' },
    { day: 17, symbol: '●' },
    { day: 20, char: 'E' },
    { day: 25, symbol: '🌓' }
  ],
  5: [
    { day: 1, symbol: '○' },
    { day: 4, char: 'N' },
    { day: 9, symbol: '🌗', char: 'E' },
    { day: 13, char: 'S' },
    { day: 17, symbol: '●' },
    { day: 20, char: 'E' },
    { day: 24, symbol: '🌓' },
    { day: 31, symbol: '○' }
  ],
  6: [
    { day: 3, char: 'N' },
    { day: 8, symbol: '🌗', char: 'E' },
    { day: 12, char: 'S' },
    { day: 15, symbol: '●' },
    { day: 18, char: 'E' },
    { day: 22, symbol: '🌓' },
    { day: 29, symbol: '○' }
  ],
  7: [
    { day: 3, char: 'N' },
    { day: 7, symbol: '🌗', char: 'E' },
    { day: 11, char: 'S' },
    { day: 14, symbol: '●' },
    { day: 18, char: 'E' },
    { day: 21, symbol: '🌓' },
    { day: 29, symbol: '○' }
  ],
  8: [
    { day: 2, char: 'N' },
    { day: 6, symbol: '🌗', char: 'E' },
    { day: 10, char: 'S' },
    { day: 13, symbol: '●' },
    { day: 17, char: 'E' },
    { day: 20, symbol: '🌓' },
    { day: 28, symbol: '○' }
  ],
  9: [
    { day: 1, char: 'N' },
    { day: 4, symbol: '🌗', char: 'E' },
    { day: 8, char: 'S' },
    { day: 11, symbol: '●' },
    { day: 15, char: 'E' },
    { day: 18, symbol: '🌓' },
    { day: 26, symbol: '○' }
  ],
  10: [
    { day: 4, symbol: '🌗', char: 'E' },
    { day: 8, char: 'S' },
    { day: 11, symbol: '●' },
    { day: 15, char: 'E' },
    { day: 18, symbol: '🌓' },
    { day: 26, symbol: '○' }
  ],
  11: [
    { day: 3, symbol: '🌗', char: 'E' },
    { day: 7, char: 'S' },
    { day: 10, symbol: '●' },
    { day: 14, char: 'E' },
    { day: 17, symbol: '🌓' },
    { day: 24, symbol: '○' }
  ],
  12: [
    { day: 2, symbol: '🌗', char: 'E' },
    { day: 6, char: 'S' },
    { day: 10, symbol: '●' },
    { day: 14, char: 'E' },
    { day: 16, symbol: '🌓' },
    { day: 24, symbol: '○' }
  ]
};

const LUNAR_EVENTS_BY_YEAR: Record<number, Record<number, LunarEvent[]>> = {
  2023: {
    1: [{ day: 7, symbol: '○', char: 'N' }, { day: 15, symbol: '●', char: 'E' }, { day: 22, symbol: '🌓', char: 'S' }, { day: 29, symbol: '○', char: 'E' }],
    2: [{ day: 5, symbol: '○', char: 'N' }, { day: 13, symbol: '●', char: 'E' }, { day: 20, symbol: '🌓', char: 'S' }, { day: 27, symbol: '○', char: 'E' }],
    3: [{ day: 7, symbol: '○', char: 'N' }, { day: 15, symbol: '●', char: 'E' }, { day: 21, symbol: '🌓', char: 'S' }, { day: 29, symbol: '○', char: 'E' }],
    4: [{ day: 6, symbol: '○', char: 'N' }, { day: 13, symbol: '●', char: 'E' }, { day: 20, symbol: '🌓', char: 'S' }, { day: 27, symbol: '○', char: 'E' }],
    5: [{ day: 5, symbol: '○', char: 'N' }, { day: 12, symbol: '●', char: 'E' }, { day: 19, symbol: '🌓', char: 'S' }, { day: 27, symbol: '○', char: 'E' }],
    6: [{ day: 4, symbol: '○', char: 'N' }, { day: 11, symbol: '●', char: 'E' }, { day: 18, symbol: '🌓', char: 'S' }, { day: 26, symbol: '○', char: 'E' }],
    7: [{ day: 3, symbol: '○', char: 'N' }, { day: 10, symbol: '●', char: 'E' }, { day: 17, symbol: '🌓', char: 'S' }, { day: 25, symbol: '○', char: 'E' }],
    8: [{ day: 2, symbol: '○', char: 'N' }, { day: 9, symbol: '●', char: 'E' }, { day: 16, symbol: '🌓', char: 'S' }, { day: 24, symbol: '○', char: 'E' }, { day: 31, symbol: '○' }],
    9: [{ day: 7, symbol: '●', char: 'E' }, { day: 15, symbol: '🌓', char: 'S' }, { day: 22, symbol: '○', char: 'E' }, { day: 29, symbol: '○', char: 'N' }],
    10: [{ day: 6, symbol: '●', char: 'E' }, { day: 14, symbol: '🌓', char: 'S' }, { day: 21, symbol: '○', char: 'E' }, { day: 29, symbol: '○', char: 'N' }],
    11: [{ day: 5, symbol: '●', char: 'E' }, { day: 13, symbol: '🌓', char: 'S' }, { day: 20, symbol: '○', char: 'E' }, { day: 27, symbol: '○', char: 'N' }],
    12: [{ day: 5, symbol: '●', char: 'E' }, { day: 13, symbol: '🌓', char: 'S' }, { day: 20, symbol: '○', char: 'E' }, { day: 27, symbol: '○', char: 'N' }]
  },
  2024: {
    1: [{ day: 11, symbol: '●', char: 'E' }, { day: 18, symbol: '🌓', char: 'S' }, { day: 25, symbol: '○', char: 'E' }],
    2: [{ day: 10, symbol: '●', char: 'E' }, { day: 17, symbol: '🌓', char: 'S' }, { day: 24, symbol: '○', char: 'E' }],
    3: [{ day: 10, symbol: '●', char: 'E' }, { day: 17, symbol: '🌓', char: 'S' }, { day: 25, symbol: '○', char: 'E' }],
    4: [{ day: 8, symbol: '●', char: 'E' }, { day: 15, symbol: '🌓', char: 'S' }, { day: 23, symbol: '○', char: 'E' }],
    5: [{ day: 8, symbol: '●', char: 'E' }, { day: 15, symbol: '🌓', char: 'S' }, { day: 23, symbol: '○', char: 'E' }],
    6: [{ day: 6, symbol: '●', char: 'E' }, { day: 14, symbol: '🌓', char: 'S' }, { day: 22, symbol: '○', char: 'E' }],
    7: [{ day: 6, symbol: '●', char: 'E' }, { day: 14, symbol: '🌓', char: 'S' }, { day: 21, symbol: '○', char: 'E' }],
    8: [{ day: 4, symbol: '●', char: 'E' }, { day: 12, symbol: '🌓', char: 'S' }, { day: 19, symbol: '○', char: 'E' }],
    9: [{ day: 3, symbol: '●', char: 'E' }, { day: 11, symbol: '🌓', char: 'S' }, { day: 18, symbol: '○', char: 'E' }],
    10: [{ day: 3, symbol: '●', char: 'E' }, { day: 11, symbol: '🌓', char: 'S' }, { day: 17, symbol: '○', char: 'E' }],
    11: [{ day: 1, symbol: '●', char: 'E' }, { day: 9, symbol: '🌓', char: 'S' }, { day: 15, symbol: '○', char: 'E' }],
    12: [{ day: 1, symbol: '●', char: 'E' }, { day: 8, symbol: '🌓', char: 'S' }, { day: 15, symbol: '○', char: 'E' }, { day: 30, symbol: '●' }]
  },
  2025: {
    1: [{ day: 7, symbol: '🌓', char: 'S' }, { day: 14, symbol: '○', char: 'E' }, { day: 29, symbol: '●', char: 'E' }],
    2: [{ day: 5, symbol: '🌓', char: 'S' }, { day: 12, symbol: '○', char: 'E' }, { day: 28, symbol: '●', char: 'E' }],
    3: [{ day: 7, symbol: '🌓', char: 'S' }, { day: 14, symbol: '○', char: 'E' }, { day: 29, symbol: '●', char: 'E' }],
    4: [{ day: 5, symbol: '🌓', char: 'S' }, { day: 13, symbol: '○', char: 'E' }, { day: 28, symbol: '●', char: 'E' }],
    5: [{ day: 5, symbol: '🌓', char: 'S' }, { day: 12, symbol: '○', char: 'E' }, { day: 27, symbol: '●', char: 'E' }],
    6: [{ day: 3, symbol: '🌓', char: 'S' }, { day: 11, symbol: '○', char: 'E' }, { day: 25, symbol: '●', char: 'E' }],
    7: [{ day: 2, symbol: '🌓', char: 'S' }, { day: 10, symbol: '○', char: 'E' }, { day: 24, symbol: '●', char: 'E' }],
    8: [{ day: 1, symbol: '🌓', char: 'S' }, { day: 9, symbol: '○', char: 'E' }, { day: 23, symbol: '●', char: 'E' }],
    9: [{ day: 7, symbol: '○', char: 'E' }, { day: 21, symbol: '●', char: 'E' }, { day: 29, symbol: '🌓', char: 'S' }],
    10: [{ day: 7, symbol: '○', char: 'E' }, { day: 21, symbol: '●', char: 'E' }, { day: 29, symbol: '🌓', char: 'S' }],
    11: [{ day: 5, symbol: '○', char: 'E' }, { day: 20, symbol: '●', char: 'E' }, { day: 28, symbol: '🌓', char: 'S' }],
    12: [{ day: 5, symbol: '○', char: 'E' }, { day: 20, symbol: '●', char: 'E' }, { day: 27, symbol: '🌓', char: 'S' }]
  }
};

const MONTH_NAMES = [
  "JANUARI", "FEBRUARI", "MAC", "APRIL", "MEI", "JUN", 
  "JULAI", "OGOS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DISEMBER"
];

const MONTH_NAMES_EN = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", 
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

export interface TideExtremum {
  time: string; // HH:MM
  height: number; // in meters
  type: 'HW' | 'LW';
}

export interface DayExtrema {
  day: number;
  hw1?: TideExtremum;
  lw1?: TideExtremum;
  hw2?: TideExtremum;
  lw2?: TideExtremum;
  lunar?: LunarEvent;
}

export default function JupemPublishModal({ isOpen, onClose, points, station, lang }: JupemPublishModalProps) {
  // Active Station and Year state (user can switch station and year directly inside the book preview)
  const initialYear = points[0]?.y || 2026;
  const [selectedStationId, setSelectedStationId] = useState<string>(station.id);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);

  // Sync when prop station changes
  React.useEffect(() => {
    if (isOpen) {
      setSelectedStationId(station.id);
      setSelectedYear(points[0]?.y || 2026);
    }
  }, [isOpen, station.id, points]);

  const activeStation = useMemo(() => {
    return MALAYSIA_STATIONS.find(s => s.id === selectedStationId) || station;
  }, [selectedStationId, station]);

  // Compute active dataset: if activeStation matches prop station and activeYear matches prop year, use points; else generate clean month data
  const bookPoints = useMemo(() => {
    if (selectedStationId === station.id && selectedYear === (points[0]?.y || 2026)) {
      return points;
    }
    // Generate synthesized standard points for the requested station & year
    const generated: TidePoint[] = [];
    for (let m = 1; m <= 12; m++) {
      const mData = generateMonthData(selectedStationId, selectedYear, m, false);
      generated.push(...mData.points);
    }
    return generated;
  }, [selectedStationId, selectedYear, station.id, points]);

  // View & Customization Settings
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(0.85); // 0.85 default fit
  const [lineColor, setLineColor] = useState<string>('#dc2626'); // Red classic JUPEM
  const [maxScaleY, setMaxScaleY] = useState<number | 'auto'>('auto');
  const [showMslLine, setShowMslLine] = useState<boolean>(true);
  const [showSpringAlertLine, setShowSpringAlertLine] = useState<boolean>(false);
  const [showLunarSymbols, setShowLunarSymbols] = useState<boolean>(true);
  const [showDeclinationChars, setShowDeclinationChars] = useState<boolean>(true);
  const [showBottomRuler, setShowBottomRuler] = useState<boolean>(true);

  // Included sections in the book
  const [includeCover, setIncludeCover] = useState<boolean>(true);
  const [includeDirectory, setIncludeDirectory] = useState<boolean>(true);
  const [includeCurvesJanApr, setIncludeCurvesJanApr] = useState<boolean>(true);
  const [includeCurvesMayAug, setIncludeCurvesMayAug] = useState<boolean>(true);
  const [includeCurvesSepDec, setIncludeCurvesSepDec] = useState<boolean>(true);
  const [includeHwLwTable, setIncludeHwLwTable] = useState<boolean>(true);
  const [includeHydroStats, setIncludeHydroStats] = useState<boolean>(true);

  // Month selector for HW/LW detailed table inspection
  const [hwLwMonth, setHwLwMonth] = useState<number>(1);

  // Direct PDF Export status
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>('');

  // Maximum water height detection
  const detectedMaxHeightM = useMemo(() => {
    let maxCm = 0;
    bookPoints.forEach(p => {
      if (p.val !== null && p.val > maxCm) maxCm = p.val;
    });
    if (maxCm === 0) return 4.0;
    const m = maxCm / 100;
    if (m <= 3.8) return 4.0;
    if (m <= 4.8) return 5.0;
    return 6.0;
  }, [bookPoints]);

  const effectiveMaxY = maxScaleY === 'auto' ? detectedMaxHeightM : maxScaleY;

  // Calculate High Water & Low Water daily extrema for a given month
  const calculateMonthExtrema = (monthNum: number): DayExtrema[] => {
    const monthPts = bookPoints.filter(p => p.m === monthNum);
    const totalDays = new Date(selectedYear, monthNum, 0).getDate();
    const result: DayExtrema[] = [];
    const events = LUNAR_EVENTS_BY_YEAR[selectedYear]?.[monthNum] || LUNAR_EVENTS_2026[monthNum] || [];

    for (let d = 1; d <= totalDays; d++) {
      const dayPts = monthPts.filter(p => p.d === d).sort((a, b) => a.h - b.h);
      const lunarEvent = events.find(e => e.day === d);
      if (dayPts.length < 5) {
        result.push({ day: d, lunar: lunarEvent });
        continue;
      }

      // Detect peaks (HW) and troughs (LW)
      const peaks: TideExtremum[] = [];
      const troughs: TideExtremum[] = [];

      for (let h = 0; h < dayPts.length; h++) {
        const prev = dayPts[h - 1]?.val ?? dayPts[h].val;
        const curr = dayPts[h].val;
        const next = dayPts[h + 1]?.val ?? dayPts[h].val;

        if (curr === null) continue;

        // Peak (High Water)
        if (curr >= (prev ?? curr) && curr >= (next ?? curr) && (curr > (prev ?? curr) || curr > (next ?? curr))) {
          // Sub-hour parabolic interpolation
          let deltaH = 0;
          const denom = ((prev ?? curr) - 2 * curr + (next ?? curr));
          if (denom !== 0 && prev !== null && next !== null) {
            deltaH = Math.max(-0.5, Math.min(0.5, (prev - next) / (2 * denom)));
          }
          const peakHour = Math.max(0, Math.min(23.9, h + deltaH));
          const hh = Math.floor(peakHour);
          const mm = Math.round((peakHour - hh) * 60);
          const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
          const heightM = Math.round(curr) / 100;
          peaks.push({ time: timeStr, height: heightM, type: 'HW' });
        }

        // Trough (Low Water)
        if (curr <= (prev ?? curr) && curr <= (next ?? curr) && (curr < (prev ?? curr) || curr < (next ?? curr))) {
          let deltaH = 0;
          const denom = ((prev ?? curr) - 2 * curr + (next ?? curr));
          if (denom !== 0 && prev !== null && next !== null) {
            deltaH = Math.max(-0.5, Math.min(0.5, (prev - next) / (2 * denom)));
          }
          const troughHour = Math.max(0, Math.min(23.9, h + deltaH));
          const hh = Math.floor(troughHour);
          const mm = Math.round((troughHour - hh) * 60);
          const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
          const heightM = Math.round(curr) / 100;
          troughs.push({ time: timeStr, height: heightM, type: 'LW' });
        }
      }

      result.push({
        day: d,
        hw1: peaks[0],
        lw1: troughs[0],
        hw2: peaks[1],
        lw2: troughs[1],
        lunar: lunarEvent
      });
    }

    return result;
  };

  // Hydrographic Datums Calculation
  const hydroStats = useMemo(() => {
    const validVals = bookPoints.map(p => p.val).filter((v): v is number => v !== null && v !== undefined);
    if (validVals.length === 0) {
      return {
        msl: 2.0,
        hat: 4.2,
        lat: 0.1,
        mhws: 3.8,
        mllw: 0.4,
        mhhw: 3.9,
        mlws: 0.3,
        mhwn: 2.8,
        mlwn: 1.2,
        rangeSpring: 3.5,
        rangeNeap: 1.6,
        totalHours: 0,
        validHours: 0,
        completenessPct: '0.0%'
      };
    }

    const totalCount = bookPoints.length;
    const validCount = validVals.length;
    const completeness = ((validCount / totalCount) * 100).toFixed(1) + '%';
    const sum = validVals.reduce((acc, v) => acc + v, 0);
    const msl = Math.round(sum / validCount) / 100;

    let maxValCm = -Infinity;
    let minValCm = Infinity;
    for (let i = 0; i < validVals.length; i++) {
      if (validVals[i] > maxValCm) maxValCm = validVals[i];
      if (validVals[i] < minValCm) minValCm = validVals[i];
    }
    const maxVal = (maxValCm === -Infinity ? 400 : maxValCm) / 100;
    const minVal = (minValCm === Infinity ? 0 : minValCm) / 100;

    const mhhw = (activeStation.mhhw || 380) / 100;
    const mllw = (activeStation.mllw || 40) / 100;
    const mhws = +(msl + (mhhw - msl) * 0.95).toFixed(2);
    const mlws = +(msl - (msl - mllw) * 0.95).toFixed(2);
    const mhwn = +(msl + (mhhw - msl) * 0.45).toFixed(2);
    const mlwn = +(msl - (msl - mllw) * 0.45).toFixed(2);

    return {
      msl,
      hat: maxVal,
      lat: minVal,
      mhws,
      mlws,
      mhwn,
      mlwn,
      mhhw,
      mllw,
      rangeSpring: +(mhws - mlws).toFixed(2),
      rangeNeap: +(mhwn - mlwn).toFixed(2),
      totalHours: totalCount,
      validHours: validCount,
      completenessPct: completeness
    };
  }, [bookPoints, activeStation]);

  // Native Browser Print (Ctrl+P)
  const handlePrint = () => {
    window.print();
  };

  // Direct High-Resolution Multi-Page PDF Download
  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    setExportProgress(lang === 'ms' ? 'Memulakan penjanaan fail PDF A4...' : 'Starting A4 PDF generation...');

    const printArea = document.getElementById('jupem-print-area');
    const originalTransform = printArea ? printArea.style.transform : '';

    try {
      // Temporarily remove CSS scale to avoid distortion during html2canvas rendering
      if (printArea) {
        printArea.style.transform = 'none';
      }

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pages = Array.from(document.querySelectorAll<HTMLElement>('.jupem-print-page'));
      const totalPages = pages.length;

      for (let i = 0; i < totalPages; i++) {
        setExportProgress(
          lang === 'ms' 
            ? `Menjana Halaman ${i + 1} daripada ${totalPages} (Resolusi Tinggi 300 DPI)...` 
            : `Generating Page ${i + 1} of ${totalPages} (High DPI 300)...`
        );

        const pageEl = pages[i];
        const canvas = await html2canvas(pageEl, {
          scale: 2.0, // crisp print DPI
          useCORS: true,
          logging: false,
          scrollX: 0,
          scrollY: 0,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      const fileName = `Buku_Pasang_Surut_JUPEM_${activeStation.name.replace(/\s+/g, '_')}_${selectedYear}.pdf`;
      pdf.save(fileName);
      setExportProgress(lang === 'ms' ? '✅ Selesai dimuat turun!' : '✅ Download complete!');
      setTimeout(() => setExportProgress(''), 3000);
    } catch (err) {
      console.error('PDF export error:', err);
      setExportProgress(
        lang === 'ms' 
          ? '⚠️ Ralat semasa menjana PDF. Anda boleh menggunakan butang Cetak (Ctrl+P).' 
          : '⚠️ PDF export error. You can use the Print button (Ctrl+P).'
      );
      setTimeout(() => setExportProgress(''), 6000);
    } finally {
      if (printArea) {
        printArea.style.transform = originalTransform;
      }
      setIsExportingPdf(false);
    }
  };

  // Render a single month strip SVG
  const renderMonthSVG = (monthNum: number, svgId?: string) => {
    const monthPoints = bookPoints.filter(p => p.m === monthNum);
    const mName = lang === 'ms' ? MONTH_NAMES[monthNum - 1] : MONTH_NAMES_EN[monthNum - 1];

    const width = 800;
    const height = 150;
    const leftPad = 48;
    const rightPad = 32;
    const topPad = 35;
    const bottomPad = 22;

    const plotW = width - leftPad - rightPad;
    const plotH = height - topPad - bottomPad;

    const totalDays = new Date(selectedYear, monthNum, 0).getDate();
    const totalHours = totalDays * 24;
    const maxY = effectiveMaxY;
    const maxValCm = maxY * 100;

    // Build SVG path
    let pathD = "";
    if (monthPoints.length > 0) {
      const coordSegments: string[][] = [];
      let currentSeg: string[] = [];

      monthPoints.forEach((p, idx) => {
        if (p.val === null) {
          if (currentSeg.length > 0) {
            coordSegments.push(currentSeg);
            currentSeg = [];
          }
          return;
        }
        const x = leftPad + (idx / Math.max(1, monthPoints.length - 1)) * plotW;
        const clampedVal = Math.max(0, Math.min(maxValCm, p.val));
        const y = topPad + plotH - (clampedVal / maxValCm) * plotH;
        currentSeg.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      });
      if (currentSeg.length > 0) coordSegments.push(currentSeg);

      pathD = coordSegments.map(seg => `M ${seg.join(" L ")}`).join(" ");
    }

    const mslVal = activeStation.msl || 200;
    const mslY = topPad + plotH - (Math.min(maxValCm, mslVal) / maxValCm) * plotH;

    const springAlertVal = (activeStation.mhhw || 380);
    const springAlertY = topPad + plotH - (Math.min(maxValCm, springAlertVal) / maxValCm) * plotH;

    const yTicks: number[] = [];
    for (let v = 0; v <= maxY; v += 1) {
      yTicks.push(v);
    }

    const dayTicks: number[] = [];
    for (let d = 1; d <= totalDays; d++) dayTicks.push(d);

    const events = LUNAR_EVENTS_BY_YEAR[selectedYear]?.[monthNum] || LUNAR_EVENTS_2026[monthNum] || [];

    return (
      <div className="relative w-full border-b border-black/40 pb-2.5 last:border-0" key={monthNum}>
        {/* Month and Year label top-left */}
        <div className="absolute left-[48px] top-[2px] flex items-baseline gap-4 select-none">
          <span className="text-[13px] font-black font-sans tracking-wider text-black">{mName}</span>
          <span className="text-[11px] font-sans font-bold text-slate-700">{selectedYear}</span>
          <span className="text-[9px] font-mono text-slate-500 uppercase">({totalDays} Hari)</span>
        </div>

        {/* Small "M" unit mark on top-left of axis */}
        <div className="absolute left-[24px] top-[15px] text-[10px] font-sans font-bold text-black select-none">
          M
        </div>

        <svg 
          id={svgId} 
          width="100%" 
          height={height} 
          viewBox={`0 0 ${width} ${height}`} 
          className="overflow-visible select-none"
        >
          {/* MSL Reference Line */}
          {showMslLine && (
            <g>
              <line 
                x1={leftPad} 
                y1={mslY} 
                x2={leftPad + plotW} 
                y2={mslY} 
                stroke="#000000" 
                strokeWidth="0.75" 
                strokeDasharray="4 2" 
              />
              <text 
                x={leftPad + plotW - 4} 
                y={mslY - 3} 
                textAnchor="end" 
                fontSize="8" 
                fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" 
                fill="#000000"
                fontWeight="bold"
              >
                MSL {(mslVal / 100).toFixed(2)}m
              </text>
            </g>
          )}

          {/* Spring High Alert Line */}
          {showSpringAlertLine && (
            <g>
              <line 
                x1={leftPad} 
                y1={springAlertY} 
                x2={leftPad + plotW} 
                y2={springAlertY} 
                stroke="#ea580c" 
                strokeWidth="0.75" 
                strokeDasharray="2 2" 
              />
              <text 
                x={leftPad + 8} 
                y={springAlertY - 3} 
                fontSize="7.5" 
                fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" 
                fill="#ea580c"
                fontWeight="bold"
              >
                MHWS {(springAlertVal / 100).toFixed(2)}m
              </text>
            </g>
          )}

          {/* Left Vertical Axis */}
          <line x1={leftPad} y1={topPad} x2={leftPad} y2={topPad + plotH} stroke="#000000" strokeWidth="1" />
          {/* Right Vertical Axis */}
          <line x1={leftPad + plotW} y1={topPad} x2={leftPad + plotW} y2={topPad + plotH} stroke="#000000" strokeWidth="0.8" />

          {/* Y Axis Ticks and Labels */}
          {yTicks.map(v => {
            const y = topPad + plotH - (v / maxY) * plotH;
            return (
              <g key={`y-${v}`}>
                <line x1={leftPad - 4} y1={y} x2={leftPad} y2={y} stroke="#000000" strokeWidth="1" />
                <line x1={leftPad + plotW} y1={y} x2={leftPad + plotW + 4} y2={y} stroke="#000000" strokeWidth="0.8" />
                <text 
                  x={leftPad - 10} 
                  y={y + 3.5} 
                  textAnchor="end" 
                  fontSize="10" 
                  fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" 
                  fontWeight="bold"
                  fill="#000000"
                >
                  {v}
                </text>
              </g>
            );
          })}

          {/* Top & Bottom Day Axis Lines */}
          <line x1={leftPad} y1={topPad} x2={leftPad + plotW} y2={topPad} stroke="#000000" strokeWidth="1" />
          <line x1={leftPad} y1={topPad + plotH} x2={leftPad + plotW} y2={topPad + plotH} stroke="#000000" strokeWidth="1" />

          {/* Day Ticks & Numbers & Lunar Symbols */}
          {dayTicks.map(d => {
            const x = leftPad + ((d - 1) * 24 / Math.max(1, totalHours - 1)) * plotW;
            const event = events.find(e => e.day === d);
            const isHighlightDay = d % 5 === 0 || d === 1;

            return (
              <g key={`d-${d}`}>
                <line x1={x} y1={topPad - 4} x2={x} y2={topPad + 4} stroke="#000000" strokeWidth="0.8" />
                <line x1={x} y1={topPad + plotH - 3} x2={x} y2={topPad + plotH + 4} stroke="#000000" strokeWidth="0.8" />

                {/* Day Number */}
                <text 
                  x={x} 
                  y={topPad - 8} 
                  textAnchor="middle" 
                  fontSize={isHighlightDay ? "9.5" : "8.5"} 
                  fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" 
                  fontWeight={isHighlightDay ? 'bold' : 'normal'}
                  fill="#000000"
                >
                  {d}
                </text>

                {/* Astronomical Lunar events */}
                {event && (
                  <g>
                    {showDeclinationChars && event.char && (
                      <text 
                        x={x} 
                        y={topPad + 13} 
                        textAnchor="middle" 
                        fontSize="9.5" 
                        fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" 
                        fontWeight="bold"
                        fill="#000000"
                      >
                        {event.char}
                      </text>
                    )}
                    {showLunarSymbols && event.symbol && (
                      <text 
                        x={x} 
                        y={event.char && showDeclinationChars ? topPad + 26 : topPad + 15} 
                        textAnchor="middle" 
                        fontSize="13" 
                        fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif"
                        fill="#000000"
                      >
                        {event.symbol}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* The Tidal Observation Wave */}
          {pathD && (
            <path 
              d={pathD} 
              fill="none" 
              stroke={lineColor} 
              strokeWidth="1.25" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>
    );
  };

  // Full Month Scale Ruler at the bottom of 4-month graph pages
  const renderBottomRuler = () => {
    if (!showBottomRuler) return null;
    const width = 800;
    const height = 20;
    const leftPad = 48;
    const rightPad = 32;
    const plotW = width - leftPad - rightPad;
    const totalDays = 31;
    const ticks: number[] = [];
    for (let d = 1; d <= totalDays; d++) ticks.push(d);

    return (
      <div className="relative w-full mt-3 border-t border-black/40 pt-1 select-none">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
          <line x1={leftPad} y1={5} x2={leftPad + plotW} y2={5} stroke="#000000" strokeWidth="1" />
          {ticks.map(d => {
            const x = leftPad + ((d - 1) / (totalDays - 1)) * plotW;
            const isMajor = d % 5 === 0 || d === 1;
            return (
              <g key={`ruler-tick-${d}`}>
                <line x1={x} y1={isMajor ? 1 : 3} x2={x} y2={isMajor ? 9 : 7} stroke="#000000" strokeWidth={isMajor ? "1" : "0.7"} />
                {isMajor && (
                  <text x={x} y={17} textAnchor="middle" fontSize="7.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fill="#000000" fontWeight="bold">
                    {d}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  if (!isOpen) return null;

  // Dipaparkan terus di <body> supaya cetakan (Print) hanya mengandungi halaman buku
  return createPortal(
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex flex-col z-50 overflow-hidden" id="jupem-publish-modal-container">
      
      {/* 1. TOP APP BAR & CONTROLS (NON-PRINTABLE) */}
      <div className="bg-slate-900 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg print:hidden shrink-0 border-b border-slate-800">
        
        {/* Left: Title & Metadata */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-amber-500 to-amber-700 rounded-lg text-white shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm tracking-wide font-sans text-white">
                {lang === 'ms' ? 'Penghasilan Buku Jadual Pasang Surut JUPEM (A4 PDF)' : 'JUPEM Official Tide Tables Publication Book (A4 PDF)'}
              </h3>
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold rounded border border-amber-500/30">
                A4 Rasmi
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              {activeStation.name} ({activeStation.state}) • {lang === 'ms' ? `Tahun ${selectedYear}` : `Year ${selectedYear}`} • {bookPoints.length} Cerapan Jam
            </p>
          </div>
        </div>

        {/* Center: Quick Selectors (Station & Year) */}
        <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-lg border border-slate-700">
          <div className="flex items-center gap-1.5 px-2">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <select
              value={selectedStationId}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="bg-slate-900 text-white text-xs rounded px-2 py-1 border border-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
            >
              {MALAYSIA_STATIONS.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.state})
                </option>
              ))}
            </select>
          </div>

          <div className="h-4 w-px bg-slate-700"></div>

          <div className="flex items-center gap-1.5 px-2">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="number"
              min="1900"
              max="2100"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value) || 2026)}
              className="w-16 bg-slate-900 text-white text-xs font-mono font-bold rounded px-1.5 py-1 border border-slate-600 text-center focus:outline-none focus:ring-1 focus:ring-amber-400"
              title="Tukar tahun penerbitan buku"
            />
          </div>
        </div>

        {/* Right: Actions (Settings, Zoom, Print, Direct PDF, Close) */}
        <div className="flex items-center gap-2">
          {/* Settings Toggle */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer border ${showSettings ? 'bg-amber-600 border-amber-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'}`}
            title="Buka panel tetapan & kustomisasi buku"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{lang === 'ms' ? 'Tetapan Buku' : 'Book Settings'}</span>
          </button>

          {/* Zoom controls */}
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setZoomLevel(prev => Math.max(0.5, prev - 0.1))}
              className="p-1.5 text-slate-400 hover:text-white transition cursor-pointer"
              title="Zoom Keluar (-)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono text-slate-300 px-1.5 font-bold">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel(prev => Math.min(1.4, prev + 0.1))}
              className="p-1.5 text-slate-400 hover:text-white transition cursor-pointer"
              title="Zoom Masuk (+)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoomLevel(0.85)}
              className="px-1.5 py-0.5 text-[9px] font-mono text-slate-400 hover:text-white transition cursor-pointer border-l border-slate-700"
              title="Padan Lebar"
            >
              Fit
            </button>
          </div>

          {/* Print / Save PDF Button */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold font-mono rounded-lg transition shadow-md cursor-pointer border border-slate-600"
            title="Cetak A4 melalui pelayar (Ctrl+P)"
          >
            <Printer className="w-4 h-4 text-slate-200" />
            <span>{lang === 'ms' ? 'Cetak Pelayar' : 'Print View'}</span>
          </button>

          {/* Direct PDF Export */}
          <button
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-bold font-mono rounded-lg transition shadow-md cursor-pointer disabled:opacity-50"
            title="Muat turun fail dokumen PDF A4 lengkap secara terus"
          >
            <Download className="w-4 h-4" />
            <span>{isExportingPdf ? (lang === 'ms' ? 'Menjana PDF...' : 'Generating...') : (lang === 'ms' ? 'Muat Turun PDF' : 'Download PDF')}</span>
          </button>

          {/* Close Modal */}
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. PROGRESS BAR & EXPORT STATUS */}
      {isExportingPdf && (
        <div className="bg-amber-600 text-white px-6 py-2 text-xs flex items-center justify-between font-mono animate-pulse print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="font-bold">{exportProgress}</span>
          </div>
          <span className="text-[11px] opacity-90">Sila tunggu sebentar sementara semua halaman A4 dirender ke fail PDF...</span>
        </div>
      )}

      {/* 3. SETTINGS & CUSTOMIZATION PANEL (COLLAPSIBLE) */}
      {showSettings && (
        <div className="bg-slate-850 border-b border-slate-700 px-6 py-3.5 text-white text-xs print:hidden shrink-0 shadow-inner">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* Section 1: Page Contents */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Kandungan Halaman Buku</span>
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-300 font-mono">
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={includeCover} onChange={e => setIncludeCover(e.target.checked)} className="rounded text-amber-500" />
                  <span>Muka Hadapan Rasmi (Cover Page)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={includeDirectory} onChange={e => setIncludeDirectory(e.target.checked)} className="rounded text-amber-500" />
                  <span>Direktori Stesen &amp; Tanda Garis (Directory)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={includeCurvesJanApr} onChange={e => setIncludeCurvesJanApr(e.target.checked)} className="rounded text-amber-500" />
                  <span>Graf Pasang Surut: Jan - Apr</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={includeCurvesMayAug} onChange={e => setIncludeCurvesMayAug(e.target.checked)} className="rounded text-amber-500" />
                  <span>Graf Pasang Surut: Mei - Ogo</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={includeCurvesSepDec} onChange={e => setIncludeCurvesSepDec(e.target.checked)} className="rounded text-amber-500" />
                  <span>Graf Pasang Surut: Sep - Dis</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white font-bold text-amber-300">
                  <input type="checkbox" checked={includeHwLwTable} onChange={e => setIncludeHwLwTable(e.target.checked)} className="rounded text-amber-500" />
                  <span>Jadual Air Pasang &amp; Surut Harian (HW/LW)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white font-bold text-amber-300">
                  <input type="checkbox" checked={includeHydroStats} onChange={e => setIncludeHydroStats(e.target.checked)} className="rounded text-amber-500" />
                  <span>Statistik Hidrografi &amp; Aras Pasang Surut</span>
                </label>
              </div>
            </div>

            {/* Section 2: Line & Wave Style */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5" />
                <span>Gaya Garisan Gelombang</span>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] text-slate-400 font-mono">Warna Garisan Cerapan:</div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setLineColor('#dc2626')}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 transition ${lineColor === '#dc2626' ? 'bg-red-700 text-white ring-2 ring-red-400' : 'bg-slate-800 text-slate-300'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 border border-white/50"></span>
                    <span>Merah JUPEM</span>
                  </button>
                  <button
                    onClick={() => setLineColor('#000000')}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 transition ${lineColor === '#000000' ? 'bg-black text-white ring-2 ring-slate-400' : 'bg-slate-800 text-slate-300'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-black border border-white"></span>
                    <span>Hitam Monokrom</span>
                  </button>
                  <button
                    onClick={() => setLineColor('#0284c7')}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 transition ${lineColor === '#0284c7' ? 'bg-sky-700 text-white ring-2 ring-sky-400' : 'bg-slate-800 text-slate-300'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 border border-white/50"></span>
                    <span>Biru Marin</span>
                  </button>
                </div>

                <div className="pt-2">
                  <div className="text-[11px] text-slate-400 font-mono mb-1">Skala Ketinggian Y:</div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { val: 'auto', label: `Auto (${detectedMaxHeightM}m)` },
                      { val: 4, label: '4.0m' },
                      { val: 5, label: '5.0m' },
                      { val: 6, label: '6.0m' }
                    ].map(opt => (
                      <button
                        key={String(opt.val)}
                        onClick={() => setMaxScaleY(opt.val as any)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${maxScaleY === opt.val ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Reference Marks & Astronomy */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Penunjuk &amp; Tanda Rujukan</span>
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-300 font-mono">
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={showMslLine} onChange={e => setShowMslLine(e.target.checked)} className="rounded text-amber-500" />
                  <span>Garisan Purata Aras Laut (MSL)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={showSpringAlertLine} onChange={e => setShowSpringAlertLine(e.target.checked)} className="rounded text-amber-500" />
                  <span>Garisan Paras Pasang Perbani (MHWS)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={showLunarSymbols} onChange={e => setShowLunarSymbols(e.target.checked)} className="rounded text-amber-500" />
                  <span>Simbol Fasa Bulan (○, ●, 🌓, 🌗)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={showDeclinationChars} onChange={e => setShowDeclinationChars(e.target.checked)} className="rounded text-amber-500" />
                  <span>Huruf Deklinasi Bulan (N, E, S)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                  <input type="checkbox" checked={showBottomRuler} onChange={e => setShowBottomRuler(e.target.checked)} className="rounded text-amber-500" />
                  <span>Pembaris Skala Hari di Bawah Halaman</span>
                </label>
              </div>
            </div>

            {/* Section 4: Quick Navigation to Section */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>Lompat Terus ke Halaman</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => document.getElementById('page-cover')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono cursor-pointer"
                >
                  Muka Depan
                </button>
                <button
                  onClick={() => document.getElementById('page-directory')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono cursor-pointer"
                >
                  Direktori Stesen
                </button>
                <button
                  onClick={() => document.getElementById('page-jan-apr')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono cursor-pointer"
                >
                  Graf Jan-Apr
                </button>
                <button
                  onClick={() => document.getElementById('page-may-aug')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono cursor-pointer"
                >
                  Graf Mei-Ogo
                </button>
                <button
                  onClick={() => document.getElementById('page-sep-dec')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono cursor-pointer"
                >
                  Graf Sep-Dis
                </button>
                <button
                  onClick={() => document.getElementById('page-hwlw-tables')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 rounded text-[10px] font-mono cursor-pointer border border-amber-500/40"
                >
                  Jadual Air Pasang HW/LW
                </button>
                <button
                  onClick={() => document.getElementById('page-hydro-stats')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 rounded text-[10px] font-mono cursor-pointer border border-amber-500/40"
                >
                  Statistik &amp; Aras Pasang Surut
                </button>
              </div>

              <div className="mt-3 p-2 bg-slate-900/60 rounded border border-slate-700/80 text-[10px] text-slate-400 font-mono leading-relaxed">
                💡 <strong>Tip Penerbitan:</strong> Untuk cetakan fizikal rasmi, tetapkan orientasi <em>Portrait</em>, saiz kertas <em>A4</em>, dan skala <em>100%</em>.
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. INSTRUCTION BANNER (NON-PRINTABLE) */}
      <div className="bg-slate-800 border-b border-slate-700 px-6 py-2 text-slate-300 text-xs flex items-center justify-between print:hidden shrink-0">
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            {lang === 'ms' 
              ? 'Pratonton Buku Penerbitan A4 Pasang Surut Malaysia mengikut piawaian rasmi JUPEM. Klik "Muat Turun PDF" untuk fail terus atau "Cetak Pelayar" untuk dialog cetak.' 
              : 'A4 Malaysia Tide Tables Publication Book preview according to official JUPEM standards. Click "Download PDF" for direct file or "Print View" for browser print.'
            }
          </span>
        </div>
        <div className="text-[11px] font-mono text-amber-400 font-semibold">
          {includeCover ? 1 : 0} Cover + {includeDirectory ? 1 : 0} Dir + {[includeCurvesJanApr, includeCurvesMayAug, includeCurvesSepDec].filter(Boolean).length} Graf + {includeHwLwTable ? 1 : 0} HW/LW + {includeHydroStats ? 1 : 0} Stats = {
            [includeCover, includeDirectory, includeCurvesJanApr, includeCurvesMayAug, includeCurvesSepDec, includeHwLwTable, includeHydroStats].filter(Boolean).length
          } Muka Surat
        </div>
      </div>

      {/* 5. THE PRINTABLE BOOK PAGES CONTAINER */}
      <div className="flex-grow overflow-y-auto bg-slate-900/90 p-8 flex flex-col items-center gap-8 print:bg-white print:p-0 print:overflow-visible">
        
        {/* Print Styles Injection */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            #root > div:not(#jupem-publish-modal-container) {
              display: none !important;
            }
            body, html, #root {
              height: auto !important;
              min-height: 100% !important;
              overflow: visible !important;
              position: static !important;
              background: white !important;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #jupem-publish-modal-container {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              height: auto !important;
              min-height: 100% !important;
              overflow: visible !important;
              background: white !important;
              display: block !important;
              z-index: 99999 !important;
            }
            #jupem-publish-modal-container > div:not(#jupem-print-area) {
              display: none !important;
            }
            #jupem-print-area {
              display: block !important;
              position: static !important;
              width: 210mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
              background: white !important;
              transform: none !important;
            }
            .jupem-print-page {
              display: flex !important;
              flex-direction: column !important;
              justify-content: space-between !important;
              width: 210mm !important;
              height: 297mm !important;
              page-break-after: always !important;
              page-break-inside: avoid !important;
              box-sizing: border-box !important;
              padding: 12mm 12mm 12mm 30mm !important; /* margin jilidan buku */
              background: white !important;
              color: black !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
            }
            @page {
              size: A4 portrait;
              margin: 0;
            }
          }
        `}} />

        {/* Scaled Printable Book Area */}
        <div 
          id="jupem-print-area" 
          className="flex flex-col gap-8 print:gap-0 transition-transform origin-top"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          
          {/* ======================================================== */}
          {/* PAGE 1: OFFICIAL COVER PAGE                              */}
          {/* ======================================================== */}
          {includeCover && (
            <div 
              id="page-cover"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[12mm] pl-[30mm] pr-[12mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div className="border-4 border-double border-slate-900 p-8 h-full flex flex-col justify-between">
                
                {/* Top Section */}
                <div className="text-center mt-6">
                  <p className="text-[13px] font-mono tracking-[4px] text-slate-700 font-bold uppercase mb-1">
                    MALAYSIA TIDE TABLES
                  </p>
                  <p className="text-[10px] font-mono tracking-[2px] text-slate-500 uppercase">
                    JABATAN UKUR DAN PEMETAAN MALAYSIA
                  </p>
                  <div className="h-[2px] bg-slate-900 w-32 mx-auto my-4"></div>
                  
                  <h1 className="text-[28px] font-sans font-black tracking-[4px] text-slate-900 leading-tight uppercase mt-2">
                    JADUAL PASANG SURUT
                  </h1>
                  <h2 className="text-[22px] font-sans font-bold tracking-[6px] text-slate-800 uppercase mt-1">
                    MALAYSIA
                  </h2>
                  <p className="text-[11px] font-mono tracking-[2px] text-slate-600 uppercase mt-2">
                    STESEN TOLOK AIR PASANG SURUT AUTOMATIK
                  </p>
                  
                  {/* Decorative Nautical Emblem */}
                  <div className="mt-12 flex justify-center">
                    <div className="border-2 border-slate-800 p-7 rounded-full inline-block bg-slate-50 relative shadow-inner">
                      <Compass className="w-24 h-24 text-slate-900 stroke-[1.25]" />
                      <div className="absolute inset-0 border border-slate-400 rounded-full scale-110"></div>
                      <div className="absolute inset-0 border border-dashed border-slate-300 rounded-full scale-120"></div>
                    </div>
                  </div>
                </div>

                {/* Center Station & Year */}
                <div className="text-center my-6">
                  <div className="text-[54px] font-sans font-black tracking-[12px] text-slate-900 leading-none">
                    {selectedYear}
                  </div>
                  <div className="mt-3">
                    <span className="inline-block px-4 py-1.5 border-2 border-slate-900 text-slate-900 text-[13px] font-mono font-bold tracking-[3px] uppercase">
                      STESEN: {activeStation.name.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-600 mt-2">
                    Kod Stesen: {activeStation.code || "-"} • No. Stesen: {activeStation.stationNo || 1} • Negeri: {activeStation.state.toUpperCase()}
                  </p>
                  <p className="text-[9.5px] font-mono text-slate-500">
                    Kedudukan Geografi: Lat {activeStation.latDMS || `${activeStation.latitude.toFixed(4)}°N`} • Long {activeStation.longDMS || `${activeStation.longitude.toFixed(4)}°E`}
                  </p>
                </div>

                {/* Bottom Authority & Metadata */}
                <div className="text-center mb-4">
                  <div className="h-[2px] bg-slate-900 w-48 mx-auto my-3"></div>
                  <p className="text-[11px] font-sans font-bold tracking-[1px] text-slate-900 uppercase">
                    DITERBITKAN OLEH JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)
                  </p>
                  <p className="text-[9px] font-mono text-slate-600 uppercase mt-1">
                    PUBLISHED UNDER THE AUTHORITY OF THE DIRECTOR GENERAL OF SURVEY AND MAPPING, MALAYSIA
                  </p>
                  <p className="text-[8px] font-mono text-slate-400 mt-2">
                    Hakcipta Terpelihara © JUPEM {selectedYear} • Mengandungi Ramalan Astronomi &amp; Data Cerapan Rasmi
                  </p>
                </div>

              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 2: NATIONAL TIDE STATION DIRECTORY TABLE           */}
          {/* ======================================================== */}
          {includeDirectory && (
            <div 
              id="page-directory"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[10mm] pl-[30mm] pr-[10mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Header */}
                <div className="text-center mb-3">
                  <h2 className="text-[11px] font-sans font-bold tracking-[2px] text-black uppercase leading-tight">
                    JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)
                  </h2>
                  <h1 className="text-[15px] font-sans font-black tracking-[3px] text-black uppercase mt-1">
                    DIREKTORI &amp; MAKLUMAT STESEN PASANG SURUT KEBANGSAAN
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-[1px]">
                    MALAYSIAN TIDE GAUGE STATIONS DIRECTORY &amp; BENCH MARK (T.G. NO. 1) REFERENCE
                  </p>
                  <div className="h-[1.5px] bg-black w-full mt-2"></div>
                </div>

                {/* Station Grid/Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-black text-[8px] font-sans leading-tight">
                    <thead>
                      <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                        <th className="border border-black px-0.5 py-1 w-[20px]">NO.</th>
                        <th className="border border-black px-1.5 py-1 text-left">STESEN (STATION)</th>
                        <th className="border border-black px-1.5 py-1 text-left w-[95px]">NEGERI</th>
                        <th className="border border-black px-0.5 py-1 w-[35px]">KOD</th>
                        <th className="border border-black px-0.5 py-1 w-[42px]">T.G. NO.1</th>
                        <th className="border border-black px-0.5 py-1 w-[35px]">DFT-1</th>
                        <th className="border border-black px-0.5 py-1 w-[35px]">DFT-3</th>
                        <th className="border border-black px-0.5 py-1 w-[35px]">DFT-4</th>
                        <th className="border border-black px-1 py-1 text-center w-[75px]">LAT (N)</th>
                        <th className="border border-black px-1 py-1 text-center w-[75px]">LONG (E)</th>
                        <th className="border border-black px-1 py-1 text-left">CATATAN TEKNIKAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MALAYSIA_STATIONS.map((stn, idx) => {
                        const isSelected = stn.id === activeStation.id;
                        return (
                          <tr 
                            key={stn.id} 
                            className={`border-b border-slate-300 text-center ${isSelected ? 'bg-amber-100 font-bold print:bg-amber-50' : idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}`}
                          >
                            <td className="border border-black py-0.5 px-0.5 font-mono font-bold">{stn.stationNo || idx + 1}</td>
                            <td className="border border-black py-0.5 px-1.5 text-left font-bold uppercase text-[8px]">
                              {stn.name} {isSelected && <span className="text-amber-700 text-[8px] font-bold ml-1">★ (Stesen Ini)</span>}
                            </td>
                            <td className="border border-black py-0.5 px-1.5 text-left uppercase text-slate-700 text-[8px]">{stn.state}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono font-bold text-slate-900 text-[8px]">{stn.code || "-"}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-slate-700 text-[8px]">{stn.id === 'pelabuhan_klang' ? '+4.82m' : stn.id === 'pulau_pinang' ? '+3.65m' : '-'}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-slate-800 text-[8px]">{stn.dft1 || "-"}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-slate-800 text-[8px]">{stn.dft3 || "-"}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-slate-800 text-[8px]">{stn.dft4 || "-"}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-[7.5px]">{stn.latDMS || "-"}</td>
                            <td className="border border-black py-0.5 px-0.5 font-mono text-[7.5px]">{stn.longDMS || "-"}</td>
                            <td className="border border-black py-0.5 px-1 text-left text-[7.5px] text-slate-600">
                              {stn.notes || (isSelected ? "Stesen Aktif Dipaparkan" : "Tolok Akustik / Radar")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Table metadata notes */}
                <div className="mt-3 border border-black p-2 bg-slate-50 text-[7.5px] leading-relaxed text-slate-800">
                  <span className="font-bold text-black uppercase">Nota Teknikal &amp; Panduan Penggunaan Buku Pasang Surut JUPEM:</span>
                  <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                    <li><strong>T.G. NO.1 (Tide Gauge Bench Mark No. 1):</strong> Tanda aras rujukan geodetik utama stesen pasang surut yang dipautkan ke Jaringan Kawalan Aras JUPEM.</li>
                    <li><strong>DFT-1, DFT-3 &amp; DFT-4:</strong> Kod pengenal fail format telemetri rasmi bagi penghantaran data cerapan tolok automatik ke Pusat Data Pasang Surut JUPEM.</li>
                    <li><strong>Aras Rujukan (Datum):</strong> Ketinggian yang dipaparkan adalah berpandukan kepada Sifor Carta (Chart Datum) tempatan stesen berkenaan.</li>
                    <li><strong>Waktu Piawai:</strong> Waktu yang digunakan dalam seluruh buku ini adalah Waktu Piawai Malaysia (WPM / UTC +08:00).</li>
                  </ul>
                </div>
              </div>

              {/* Bottom Footer */}
              <div className="w-full border-t border-black/40 pt-1 text-center text-[8px] font-mono text-black/60 flex justify-between px-2">
                <span>DIREKTORI STESEN PASANG SURUT JUPEM MALAYSIA</span>
                <span>Halaman Rujukan</span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 3: MONTHLY CONTINUOUS TIDAL CURVES (JAN - APR)      */}
          {/* ======================================================== */}
          {includeCurvesJanApr && (
            <div 
              id="page-jan-apr"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[12mm] pl-[30mm] pr-[12mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Station Name Centered */}
                <div className="text-center py-2 mb-1 border-b border-black/30">
                  <h1 className="text-[18px] font-sans font-black tracking-[6px] text-black uppercase">
                    {activeStation.name}
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-widest mt-0.5">
                    GRAF GELOMBANG CERAPAN PASANG SURUT • TAHUN {selectedYear} • BULAN 1 HINGGA 4
                  </p>
                </div>

                {/* Month Strips */}
                <div className="flex flex-col gap-4 mt-2">
                  {renderMonthSVG(1, "svg-month-1")}
                  {renderMonthSVG(2, "svg-month-2")}
                  {renderMonthSVG(3, "svg-month-3")}
                  {renderMonthSVG(4, "svg-month-4")}
                </div>
                
                {renderBottomRuler()}
              </div>

              {/* Bottom Footer */}
              <div className="w-full border-t border-black/40 pt-1.5 text-center text-[9px] font-mono text-black/60 flex justify-between px-2">
                <span>JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)</span>
                <span>Halaman 1 (Jan - Apr)</span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 4: MONTHLY CONTINUOUS TIDAL CURVES (MAY - AUG)      */}
          {/* ======================================================== */}
          {includeCurvesMayAug && (
            <div 
              id="page-may-aug"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[12mm] pl-[30mm] pr-[12mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Station Name Centered */}
                <div className="text-center py-2 mb-1 border-b border-black/30">
                  <h1 className="text-[18px] font-sans font-black tracking-[6px] text-black uppercase">
                    {activeStation.name}
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-widest mt-0.5">
                    GRAF GELOMBANG CERAPAN PASANG SURUT • TAHUN {selectedYear} • BULAN 5 HINGGA 8
                  </p>
                </div>

                {/* Month Strips */}
                <div className="flex flex-col gap-4 mt-2">
                  {renderMonthSVG(5, "svg-month-5")}
                  {renderMonthSVG(6, "svg-month-6")}
                  {renderMonthSVG(7, "svg-month-7")}
                  {renderMonthSVG(8, "svg-month-8")}
                </div>

                {renderBottomRuler()}
              </div>

              <div className="w-full border-t border-black/40 pt-1.5 text-center text-[9px] font-mono text-black/60 flex justify-between px-2">
                <span>JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)</span>
                <span>Halaman 2 (Mei - Ogo)</span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 5: MONTHLY CONTINUOUS TIDAL CURVES (SEP - DEC)      */}
          {/* ======================================================== */}
          {includeCurvesSepDec && (
            <div 
              id="page-sep-dec"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[12mm] pl-[30mm] pr-[12mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Station Name Centered */}
                <div className="text-center py-2 mb-1 border-b border-black/30">
                  <h1 className="text-[18px] font-sans font-black tracking-[6px] text-black uppercase">
                    {activeStation.name}
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-widest mt-0.5">
                    GRAF GELOMBANG CERAPAN PASANG SURUT • TAHUN {selectedYear} • BULAN 9 HINGGA 12
                  </p>
                </div>

                {/* Month Strips */}
                <div className="flex flex-col gap-4 mt-2">
                  {renderMonthSVG(9, "svg-month-9")}
                  {renderMonthSVG(10, "svg-month-10")}
                  {renderMonthSVG(11, "svg-month-11")}
                  {renderMonthSVG(12, "svg-month-12")}
                </div>

                {renderBottomRuler()}
              </div>

              <div className="w-full border-t border-black/40 pt-1.5 text-center text-[9px] font-mono text-black/60 flex justify-between px-2">
                <span>JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)</span>
                <span>Halaman 3 (Sep - Dis)</span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 6: DAILY HIGH & LOW WATER TIDE TABLES (HW / LW)     */}
          {/* ======================================================== */}
          {includeHwLwTable && (
            <div 
              id="page-hwlw-tables"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[10mm] pl-[30mm] pr-[10mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Title */}
                <div className="text-center mb-2.5">
                  <h2 className="text-[10.5px] font-sans font-bold tracking-[2px] text-black uppercase">
                    JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)
                  </h2>
                  <h1 className="text-[14px] font-sans font-black tracking-[4px] text-black uppercase mt-0.5">
                    JADUAL WAKTU AIR PASANG &amp; AIR SURUT HARIAN (HW / LW)
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-wide">
                    STESEN: {activeStation.name.toUpperCase()} • TAHUN: {selectedYear} • MASA (WPM UTC+8) &amp; KETINGGIAN (METER)
                  </p>
                  <div className="h-[1px] bg-black w-full mt-2"></div>
                </div>

                {/* Multi-month Side-by-Side HW/LW Tables (Months 1 & 2 or Selected Month pair) */}
                <div className="grid grid-cols-2 gap-3">
                  {[hwLwMonth, hwLwMonth < 12 ? hwLwMonth + 1 : 1].map((mIdx) => {
                    const daysExtrema = calculateMonthExtrema(mIdx);
                    const mName = lang === 'ms' ? MONTH_NAMES[mIdx - 1] : MONTH_NAMES_EN[mIdx - 1];

                    return (
                      <div key={`month-tbl-${mIdx}`} className="border border-black">
                        {/* Month Subheading */}
                        <div className="bg-slate-100 border-b border-black px-2 py-1 flex items-center justify-between">
                          <span className="font-bold text-[10px] uppercase font-sans tracking-wider">{mName} {selectedYear}</span>
                          <span className="text-[8px] font-mono text-slate-600">ARAS SIFOR CARTA (M)</span>
                        </div>

                        {/* Table */}
                        <table className="w-full text-center border-collapse text-[7.5px] font-mono leading-tight">
                          <thead>
                            <tr className="bg-slate-50 border-b border-black text-slate-800 font-bold">
                              <th className="border-r border-black py-0.5 w-[16px]">HB</th>
                              <th className="border-r border-black py-0.5 w-[18px]">FASA</th>
                              <th className="border-r border-black py-0.5" colSpan={2}>PASANG 1 (HW1)</th>
                              <th className="border-r border-black py-0.5" colSpan={2}>SURUT 1 (LW1)</th>
                              <th className="border-r border-black py-0.5" colSpan={2}>PASANG 2 (HW2)</th>
                              <th className="py-0.5" colSpan={2}>SURUT 2 (LW2)</th>
                            </tr>
                            <tr className="border-b border-black text-[6.5px] text-slate-600">
                              <th className="border-r border-black"></th>
                              <th className="border-r border-black"></th>
                              <th className="border-r border-slate-300">MASA</th>
                              <th className="border-r border-black">M</th>
                              <th className="border-r border-slate-300">MASA</th>
                              <th className="border-r border-black">M</th>
                              <th className="border-r border-slate-300">MASA</th>
                              <th className="border-r border-black">M</th>
                              <th className="border-r border-slate-300">MASA</th>
                              <th>M</th>
                            </tr>
                          </thead>
                          <tbody>
                            {daysExtrema.map((row) => {
                              const isWeekend = (new Date(selectedYear, mIdx - 1, row.day).getDay() === 0 || new Date(selectedYear, mIdx - 1, row.day).getDay() === 6);
                              return (
                                <tr 
                                  key={`m${mIdx}-d${row.day}`} 
                                  className={`border-b border-slate-200 ${isWeekend ? 'bg-amber-50/40' : ''}`}
                                >
                                  <td className="border-r border-black font-bold py-0.5">{row.day}</td>
                                  <td className="border-r border-black py-0.5 text-[8px]">{row.lunar?.symbol || row.lunar?.char || ""}</td>
                                  
                                  {/* HW1 */}
                                  <td className="border-r border-slate-200 py-0.5 text-slate-800">{row.hw1?.time || "--:--"}</td>
                                  <td className="border-r border-black py-0.5 font-bold text-red-700">{row.hw1 ? row.hw1.height.toFixed(2) : "-"}</td>

                                  {/* LW1 */}
                                  <td className="border-r border-slate-200 py-0.5 text-slate-800">{row.lw1?.time || "--:--"}</td>
                                  <td className="border-r border-black py-0.5 text-blue-800">{row.lw1 ? row.lw1.height.toFixed(2) : "-"}</td>

                                  {/* HW2 */}
                                  <td className="border-r border-slate-200 py-0.5 text-slate-800">{row.hw2?.time || "--:--"}</td>
                                  <td className="border-r border-black py-0.5 font-bold text-red-700">{row.hw2 ? row.hw2.height.toFixed(2) : "-"}</td>

                                  {/* LW2 */}
                                  <td className="border-r border-slate-200 py-0.5 text-slate-800">{row.lw2?.time || "--:--"}</td>
                                  <td className="py-0.5 text-blue-800">{row.lw2 ? row.lw2.height.toFixed(2) : "-"}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>

                {/* Non-printable Month Switcher for inspection */}
                <div className="mt-2.5 p-2 bg-slate-50 border border-black/30 rounded flex items-center justify-between print:hidden">
                  <span className="text-[10px] font-mono text-slate-700 font-bold">Pilih Pasangan Bulan untuk Paparan Jadual HW/LW:</span>
                  <div className="flex gap-1">
                    {[1, 3, 5, 7, 9, 11].map(m => (
                      <button
                        key={m}
                        onClick={() => setHwLwMonth(m)}
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold cursor-pointer ${hwLwMonth === m ? 'bg-amber-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'}`}
                      >
                        {MONTH_NAMES[m - 1].substring(0, 3)} - {MONTH_NAMES[m].substring(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Explanatory footnote */}
                <div className="mt-2.5 border border-black p-2 bg-slate-50 text-[7px] leading-relaxed text-slate-800">
                  <strong>PANDUAN JADUAL AIR PASANG &amp; AIR SURUT:</strong>
                  <p className="mt-0.5">
                    HW (High Water) merujuk kepada waktu kemuncak air pasang dan ketinggian maksimumnya dari Sifor Carta. LW (Low Water) merujuk kepada waktu air surut terendah. 
                    Simbol astronomi: ○ Bulan Penuh, ● Bulan Baru, 🌓 Suku Pertama, 🌗 Suku Akhir. Huruf N/E/S merujuk kepada Deklinasi Bulan di Utara, Khatulistiwa (Equator), atau Selatan.
                  </p>
                </div>
              </div>

              {/* Bottom Footer */}
              <div className="w-full border-t border-black/40 pt-1 text-center text-[8.5px] font-mono text-black/60 flex justify-between px-2">
                <span>JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)</span>
                <span>Halaman Jadual Air Pasang &amp; Surut</span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PAGE 7: TIDAL DATUM LEVELS & HYDROGRAPHIC EXTREMES       */}
          {/* ======================================================== */}
          {includeHydroStats && (
            <div 
              id="page-hydro-stats"
              className="jupem-print-page bg-white w-[210mm] h-[297mm] shadow-2xl rounded-sm py-[12mm] pl-[30mm] pr-[12mm] flex flex-col justify-between text-black shrink-0 relative box-border border border-slate-300 print:border-0 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Header */}
                <div className="text-center mb-3">
                  <h2 className="text-[11px] font-sans font-bold tracking-[2px] text-black uppercase">
                    JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)
                  </h2>
                  <h1 className="text-[15px] font-sans font-black tracking-[3px] text-black uppercase mt-1">
                    ARAS PASANG SURUT &amp; STATISTIK HIDROGRAFI RASMI
                  </h1>
                  <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-wide">
                    STESEN: {activeStation.name.toUpperCase()} • TAHUN TERBITAN: {selectedYear} • MERUJUK KEPADA SIFOR CARTA (CHART DATUM)
                  </p>
                  <div className="h-[1.5px] bg-black w-full mt-2"></div>
                </div>

                {/* Grid: Datum Levels and Visual Diagram */}
                <div className="grid grid-cols-12 gap-5 mt-3">
                  
                  {/* Left Column: Official Datum Levels Table */}
                  <div className="col-span-7 space-y-3">
                    <div className="border border-black">
                      <div className="bg-slate-100 border-b border-black px-2.5 py-1 text-[10px] font-bold uppercase font-sans tracking-wider">
                        Nilai Aras Pasang Surut Standard (Tidal Datums)
                      </div>
                      <table className="w-full text-left border-collapse text-[8.5px] font-mono">
                        <tbody>
                          <tr className="border-b border-slate-300 bg-red-50/30">
                            <td className="px-2 py-1 font-bold">HAT (Highest Astronomical Tide)</td>
                            <td className="px-2 py-1 text-right font-bold text-red-700">{hydroStats.hat.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300">
                            <td className="px-2 py-1">MHWS (Mean High Water Springs)</td>
                            <td className="px-2 py-1 text-right font-bold">{hydroStats.mhws.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300">
                            <td className="px-2 py-1">MHWN (Mean High Water Neaps)</td>
                            <td className="px-2 py-1 text-right">{hydroStats.mhwn.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300 bg-slate-100/70 font-bold">
                            <td className="px-2 py-1">MSL (Mean Sea Level / Purata Aras Laut)</td>
                            <td className="px-2 py-1 text-right font-bold text-slate-900">{hydroStats.msl.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300">
                            <td className="px-2 py-1">MLWN (Mean Low Water Neaps)</td>
                            <td className="px-2 py-1 text-right">{hydroStats.mlwn.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300">
                            <td className="px-2 py-1">MLWS (Mean Low Water Springs)</td>
                            <td className="px-2 py-1 text-right font-bold">{hydroStats.mlws.toFixed(2)} m</td>
                          </tr>
                          <tr className="border-b border-slate-300 bg-blue-50/30">
                            <td className="px-2 py-1 font-bold">LAT (Lowest Astronomical Tide)</td>
                            <td className="px-2 py-1 text-right font-bold text-blue-700">{hydroStats.lat.toFixed(2)} m</td>
                          </tr>
                          <tr className="bg-slate-50">
                            <td className="px-2 py-1 text-slate-600">Sifor Carta (Chart Datum / CD)</td>
                            <td className="px-2 py-1 text-right font-bold text-slate-600">0.00 m</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Spring vs Neap Ranges */}
                    <div className="border border-black p-2 bg-slate-50 text-[8px] font-mono space-y-1">
                      <div className="flex justify-between border-b border-slate-300 pb-0.5">
                        <span className="font-bold">Julat Pasang Perbani (Spring Tidal Range):</span>
                        <span className="font-bold text-slate-900">{hydroStats.rangeSpring.toFixed(2)} meter</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-300 pb-0.5">
                        <span className="font-bold">Julat Pasang Anak (Neap Tidal Range):</span>
                        <span className="font-bold text-slate-900">{hydroStats.rangeNeap.toFixed(2)} meter</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold">Peratusan Kelengkapan Cerapan:</span>
                        <span className="font-bold text-emerald-800">{hydroStats.completenessPct} ({hydroStats.validHours} / {hydroStats.totalHours} jam)</span>
                      </div>
                    </div>

                    {/* Bench Mark Reference Offset */}
                    <div className="border border-black p-2 bg-white text-[7.5px] leading-relaxed text-slate-800">
                      <strong>PENANDA ARAS GEODETIK (T.G. NO. 1):</strong>
                      <p className="mt-0.5">
                        Tanda Garis No. 1 (T.G. NO. 1) bagi stesen {activeStation.name} terletak pada ketinggian tetap di atas Sifor Carta. 
                        Sebarang penentuan aras datum ukur kejuruteraan darat (LSD / Land Survey Datum) boleh diselaraskan menggunakan pemalar perbezaan rasmi JUPEM.
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Visual Tidal Datum Vertical Diagram */}
                  <div className="col-span-5 border border-black p-3 bg-white flex flex-col justify-between">
                    <div className="text-[9.5px] font-bold uppercase font-sans tracking-wide text-center border-b border-black pb-1 mb-2">
                      Rajah Skematik Aras Pasang Surut
                    </div>
                    
                    <svg viewBox="0 0 240 320" className="w-full h-auto select-none">
                      {/* Vertical Datum Ruler Bar */}
                      <rect x="50" y="20" width="16" height="270" fill="#f1f5f9" stroke="#000000" strokeWidth="1" />
                      
                      {/* HAT Line */}
                      <line x1="40" y1="35" x2="160" y2="35" stroke="#dc2626" strokeWidth="1.5" />
                      <text x="165" y="38" fontSize="8" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fontWeight="bold" fill="#dc2626">HAT {hydroStats.hat.toFixed(2)}m</text>

                      {/* MHWS Line */}
                      <line x1="45" y1="65" x2="155" y2="65" stroke="#000000" strokeWidth="1" />
                      <text x="165" y="68" fontSize="7.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fill="#000000">MHWS {hydroStats.mhws.toFixed(2)}m</text>

                      {/* MHWN Line */}
                      <line x1="45" y1="105" x2="155" y2="105" stroke="#000000" strokeWidth="1" strokeDasharray="3 2" />
                      <text x="165" y="108" fontSize="7.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fill="#000000">MHWN {hydroStats.mhwn.toFixed(2)}m</text>

                      {/* MSL Line (Thicker) */}
                      <line x1="30" y1="150" x2="175" y2="150" stroke="#000000" strokeWidth="2" />
                      <text x="180" y="153" fontSize="8.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fontWeight="bold" fill="#000000">MSL {hydroStats.msl.toFixed(2)}m</text>

                      {/* MLWN Line */}
                      <line x1="45" y1="195" x2="155" y2="195" stroke="#000000" strokeWidth="1" strokeDasharray="3 2" />
                      <text x="165" y="198" fontSize="7.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fill="#000000">MLWN {hydroStats.mlwn.toFixed(2)}m</text>

                      {/* MLWS Line */}
                      <line x1="45" y1="235" x2="155" y2="235" stroke="#000000" strokeWidth="1" />
                      <text x="165" y="238" fontSize="7.5" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fill="#000000">MLWS {hydroStats.mlws.toFixed(2)}m</text>

                      {/* LAT Line */}
                      <line x1="40" y1="265" x2="160" y2="265" stroke="#0284c7" strokeWidth="1.5" />
                      <text x="165" y="268" fontSize="8" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fontWeight="bold" fill="#0284c7">LAT {hydroStats.lat.toFixed(2)}m</text>

                      {/* Chart Datum Base */}
                      <line x1="30" y1="290" x2="175" y2="290" stroke="#000000" strokeWidth="1.5" />
                      <text x="180" y="293" fontSize="8" fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif" fontWeight="bold" fill="#000000">CD 0.00m</text>
                    </svg>

                    <div className="text-center text-[7px] text-slate-500 font-mono italic mt-1">
                      Kedudukan aras nisbi di atas Sifor Carta (Chart Datum)
                    </div>
                  </div>

                </div>

                {/* Monthly Summary Statistics Grid (12 Months Table) */}
                <div className="mt-4 border border-black">
                  <div className="bg-slate-100 border-b border-black px-2.5 py-1 text-[9.5px] font-bold uppercase font-sans tracking-wider">
                    Ringkasan Statistik Bulanan {selectedYear}
                  </div>
                  <table className="w-full text-center border-collapse text-[7.5px] font-mono leading-tight">
                    <thead>
                      <tr className="bg-slate-50 border-b border-black text-slate-800 font-bold">
                        <th className="border-r border-black py-1 px-1">PARAMETER</th>
                        {MONTH_NAMES.map((m, i) => (
                          <th key={m} className={`border-r border-black py-1 px-0.5 ${i === 11 ? 'border-r-0' : ''}`}>
                            {m.substring(0, 3)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-300">
                        <td className="border-r border-black text-left px-1.5 py-1 font-bold">Maksimum (m)</td>
                        {Array.from({ length: 12 }).map((_, i) => {
                          const mPts = bookPoints.filter(p => p.m === i + 1 && p.val !== null && !isNaN(p.val as number));
                          let maxStr = "-";
                          if (mPts.length > 0) {
                            let mx = -Infinity;
                            for (let p of mPts) {
                              if ((p.val as number) > mx) mx = p.val as number;
                            }
                            if (mx !== -Infinity) maxStr = (mx / 100).toFixed(2);
                          }
                          return <td key={i} className="border-r border-black py-1 text-red-700 font-bold">{maxStr}</td>;
                        })}
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="border-r border-black text-left px-1.5 py-1 font-bold">Purata MSL (m)</td>
                        {Array.from({ length: 12 }).map((_, i) => {
                          const mPts = bookPoints.filter(p => p.m === i + 1 && p.val !== null && !isNaN(p.val as number));
                          let avgStr = "-";
                          if (mPts.length > 0) {
                            const sum = mPts.reduce((acc, p) => acc + (p.val as number), 0);
                            avgStr = (sum / mPts.length / 100).toFixed(2);
                          }
                          return <td key={i} className="border-r border-black py-1 font-bold">{avgStr}</td>;
                        })}
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="border-r border-black text-left px-1.5 py-1 font-bold">Minimum (m)</td>
                        {Array.from({ length: 12 }).map((_, i) => {
                          const mPts = bookPoints.filter(p => p.m === i + 1 && p.val !== null && !isNaN(p.val as number));
                          let minStr = "-";
                          if (mPts.length > 0) {
                            let mn = Infinity;
                            for (let p of mPts) {
                              if ((p.val as number) < mn) mn = p.val as number;
                            }
                            if (mn !== Infinity) minStr = (mn / 100).toFixed(2);
                          }
                          return <td key={i} className="border-r border-black py-1 text-blue-700">{minStr}</td>;
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>

              </div>

              {/* Bottom Footer */}
              <div className="w-full border-t border-black/40 pt-1 text-center text-[8.5px] font-mono text-black/60 flex justify-between px-2">
                <span>JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)</span>
                <span>Halaman Statistik Hidrografi</span>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>,
    document.body
  );
}
