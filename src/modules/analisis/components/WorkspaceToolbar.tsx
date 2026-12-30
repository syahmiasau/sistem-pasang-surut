import React from 'react';
import { JUPEM_STAPS } from '../utils/tideStations';
import { YearDataset } from '../types/tide';
import { Calendar, Download, Eye, Upload, FileSpreadsheet, Edit3 } from 'lucide-react';
import { PageNumberControl } from '../../../lib/pageNumbering.tsx';

interface WorkspaceToolbarProps {
  yearData: YearDataset;
  availableYears: number[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
  stationDisplayName: string;
  onOpenStationEditor: () => void;
  /** Pilih stesen daripada senarai 21 STAPS (nama buku bertukar serta-merta) */
  onSelectStation?: (name: string) => void;
  /** true jika stesen tidak dapat dikenal pasti secara automatik */
  stationUnknown?: boolean;
  onOpenImport: () => void;
  onOpenInspector: () => void;
  onExportCsv: () => void;
  onDownloadPdf: () => void;
  isExportingPdf: boolean;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  yearData,
  availableYears,
  selectedYear,
  onSelectYear,
  stationDisplayName,
  onOpenStationEditor,
  onSelectStation,
  stationUnknown = false,
  onOpenImport,
  onOpenInspector,
  onExportCsv,
  onDownloadPdf,
  isExportingPdf
}) => {
  const incompleteCount = yearData.monthlySummaries.filter(m => m.isIncomplete).length;

  return (
    <div className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5 print:hidden shadow-2xs">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left Side: Station & Year Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Station Badge with Edit */}
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/80">
            {onSelectStation ? (
              <select
                aria-label="Pilih stesen"
                title="Pilih stesen (21 STAPS)"
                value={JUPEM_STAPS.some(s => s.name === stationDisplayName.toUpperCase()) ? stationDisplayName.toUpperCase() : '__custom'}
                onChange={(e) => { if (e.target.value !== '__custom') onSelectStation(e.target.value); }}
                className={`text-xs font-bold tracking-wide uppercase bg-transparent outline-none cursor-pointer max-w-[200px] ${
                  stationUnknown ? 'text-rose-700' : 'text-slate-800'
                }`}
              >
                {!JUPEM_STAPS.some(s => s.name === stationDisplayName.toUpperCase()) && (
                  <option value="__custom">{stationDisplayName.toUpperCase()}{stationUnknown ? ' — sila pilih stesen' : ''}</option>
                )}
                {JUPEM_STAPS.map((s, i) => (
                  <option key={s.name} value={s.name}>{`${i + 1}. ${s.name}`}</option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-slate-800 tracking-wide uppercase">
                {stationDisplayName}
              </span>
            )}
            <span className="text-[11px] text-slate-500 font-mono">
              ({yearData.stationId})
            </span>
            <button
              onClick={onOpenStationEditor}
              title="Tukar nama stesen paparan"
              aria-label="Tukar nama stesen paparan"
              className="text-slate-400 hover:text-blue-700 ml-1 p-0.5 rounded transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Year selector pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 px-1.5 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" />
              Tahun:
            </span>
            {availableYears.map((yr) => (
              <button
                key={yr}
                onClick={() => onSelectYear(yr)}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all tabular-nums ${
                  selectedYear === yr
                    ? 'bg-[#0f3460] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/80'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>

          {/* Quick Metrics Text */}
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 ml-2">
            <span>{yearData.totalValidDays} Hari Sah</span>
            <span aria-hidden="true">·</span>
            <span>Purata Tahunan: <strong className="text-slate-800 tabular-nums">{yearData.annualMeanM !== null ? `${(yearData.annualMeanM * 100).toFixed(1)} cm` : '-'}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Tertinggi: <strong className="text-slate-800 tabular-nums">{yearData.annualHighestM !== null ? `${(yearData.annualHighestM * 100).toFixed(0)} cm` : '-'}</strong></span>
            {incompleteCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium">({incompleteCount} Bulan Data Separa)</span>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Quick Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onOpenImport}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            Tukar Data SHD
          </button>
          <button
            onClick={onOpenInspector}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            Semak 24 Jam
          </button>
          <button
            onClick={onExportCsv}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Eksport CSV
          </button>
          <PageNumberControl mod="analisis" />
          <button
            onClick={onDownloadPdf}
            disabled={isExportingPdf}
            className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {isExportingPdf ? 'Menjana...' : 'Muat Turun PDF (A4)'}
          </button>
        </div>
      </div>
    </div>
  );
};
