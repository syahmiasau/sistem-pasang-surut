import React, { useState } from 'react';
import {
  BookOpen,
  Upload,
  Printer,
  Settings,
  BarChart3,
  FileSpreadsheet,
  Waves,
  Download,
  Building2,
  ChevronDown,
  FileDown,
  Loader2,
  Library,
} from 'lucide-react';
import { PageNumberControl } from '../../../lib/pageNumbering.tsx';
import { StationYearData, BookSettings, PdfExportMode } from '../types/tide.ts';

interface HeaderNavbarProps {
  stations: StationYearData[];
  settings: BookSettings;
  activeStationKey: string;
  onSelectStation: (stationKey: string) => void;
  activeView: 'hourly' | 'daily-monthly' | 'chart' | 'book-preview';
  onViewChange: (view: 'hourly' | 'daily-monthly' | 'chart' | 'book-preview') => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  onOpenStationManager: () => void;
  onExportCsv: () => void;
  onDirectDownloadPdf: (mode?: PdfExportMode) => void;
  onPrint: () => void;
  isGeneratingPdf: boolean;
}

export const HeaderNavbar: React.FC<HeaderNavbarProps> = ({
  stations,
  settings,
  activeStationKey,
  onSelectStation,
  activeView,
  onViewChange,
  onOpenUpload,
  onOpenSettings,
  onOpenStationManager,
  onExportCsv,
  onDirectDownloadPdf,
  onPrint,
  isGeneratingPdf,
}) => {
  const [isStationMenuOpen, setIsStationMenuOpen] = useState(false);
  const [isPdfMenuOpen, setIsPdfMenuOpen] = useState(false);

  return (
    <header className="no-print bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between py-2 sm:py-0 sm:h-16 gap-2">
          {/* Logo & Agency Info & Station Quick Switcher */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-inner text-white flex-shrink-0">
              <Waves className="w-5 h-5" />
            </div>

            {/* Station dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsStationMenuOpen(!isStationMenuOpen)}
                className="text-left flex items-center gap-1.5 p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                title="Tukar stesen pasang surut"
              >
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm sm:text-base tracking-wide text-white">
                      Buku Rekod Pasang Surut
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-blue-400 font-medium">
                    <span className="font-bold text-white">{settings.stationName}</span>
                    <span className="text-slate-400 font-mono">({settings.stationId})</span>
                    <span className="text-slate-400">• {settings.year}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
                  </div>
                </div>
              </button>

              {/* Station dropdown menu */}
              {isStationMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsStationMenuOpen(false)}
                  />
                  <div className="absolute left-0 top-full mt-2 w-80 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden text-xs py-1.5">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700/60 flex items-center justify-between">
                      <span>Pilih Stesen ({stations.length})</span>
                      <button
                        onClick={() => {
                          setIsStationMenuOpen(false);
                          onOpenStationManager();
                        }}
                        className="text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
                      >
                        Urus Semua
                      </button>
                    </div>

                    <div className="max-h-72 overflow-y-auto py-1">
                      {stations.map((stn) => {
                        const isCurrent = stn.stationKey === activeStationKey;
                        return (
                          <button
                            key={stn.stationKey}
                            onClick={() => {
                              onSelectStation(stn.stationKey);
                              setIsStationMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 flex items-center justify-between transition cursor-pointer ${
                              isCurrent
                                ? 'bg-blue-600 text-white font-bold'
                                : 'text-slate-200 hover:bg-slate-700/70'
                            }`}
                          >
                            <div>
                              <div className="font-semibold">{stn.stationName}</div>
                              <div
                                className={`text-[10px] font-mono ${
                                  isCurrent ? 'text-blue-100' : 'text-slate-400'
                                }`}
                              >
                                No. {stn.stationId} • {stn.year}
                                {stn.ymsl !== null ? ` • YMSL ${stn.ymsl.toFixed(1)} cm` : ''}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono opacity-80">
                              {stn.validDays} hari
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-2 border-t border-slate-700/60 bg-slate-800/80">
                      <button
                        onClick={() => {
                          setIsStationMenuOpen(false);
                          onOpenUpload();
                        }}
                        className="w-full py-1.5 px-2 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold rounded text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-400" />
                        Muat Naik Stesen Tambahan
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center space-x-1 bg-slate-800/80 p-1 rounded-lg border border-slate-700/60" aria-label="Pandangan Utama">
            <button
              onClick={() => onViewChange('hourly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === 'hourly'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Jadual Jam (Hourly)
            </button>
            <button
              onClick={() => onViewChange('daily-monthly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === 'daily-monthly'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Min Harian &amp; Bulanan
            </button>
            <button
              onClick={() => onViewChange('chart')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === 'chart'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Keluk &amp; Statistik
            </button>
            <button
              onClick={() => onViewChange('book-preview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === 'book-preview'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              Pratonton Cetakan
            </button>
          </nav>

          {/* Quick Actions */}
          <div className="flex items-center space-x-2">
            {/* Station Manager Drawer Trigger */}
            <button
              onClick={onOpenStationManager}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-md border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
              title="Urus dan lihat senarai semua stesen tolok pasang surut"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Stesen ({stations.length})</span>
            </button>

            {/* Upload SHD */}
            <button
              onClick={onOpenUpload}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-md border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
              title="Muat Naik Fail SHD atau Tampal Teks"
            >
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">Tambah SHD</span>
            </button>

            {/* Export CSV */}
            <button
              onClick={onExportCsv}
              className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-md border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
              title="Eksport data stesen semasa ke CSV / Excel"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden lg:inline">CSV</span>
            </button>

            {/* Settings */}
            <button
              onClick={onOpenSettings}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md border border-slate-700 transition cursor-pointer"
              title="Tetapan Stesen & Format Buku"
              aria-label="Buka tetapan stesen"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Nombor halaman output */}
            <PageNumberControl mod="rekod" className="[&_label]:text-slate-300" />

            {/* PDF Dropdown Button */}
            <div className="relative">
              <div className="inline-flex rounded-md shadow-sm">
                <button
                  onClick={() => onDirectDownloadPdf('tables-only')}
                  disabled={isGeneratingPdf}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-l-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Muat Turun PDF Jadual Rasmi (13 Halaman: 12 Jadual Jam & Aras Laut Min)"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>{isGeneratingPdf ? 'Menjana PDF...' : 'Muat Turun PDF'}</span>
                </button>
                <button
                  onClick={() => setIsPdfMenuOpen(!isPdfMenuOpen)}
                  className="px-1.5 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-r-md border-l border-blue-500 transition cursor-pointer"
                  title="Pilihan Format PDF & Cetakan"
                  aria-label="Pilihan cetakan"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* PDF Menu */}
              {isPdfMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsPdfMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden text-xs py-1.5">
                    <button
                      onClick={() => {
                        setIsPdfMenuOpen(false);
                        onDirectDownloadPdf('tables-only');
                      }}
                      className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-700 flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">Jadual Stesen Semasa (13 Hal)</div>
                        <div className="text-[10px] text-slate-400">
                          12 Jadual Ketinggian Jam + Aras Laut Min
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsPdfMenuOpen(false);
                        onDirectDownloadPdf('all-stations-tables');
                      }}
                      className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-700 flex items-center gap-2.5 border-t border-slate-700/60 cursor-pointer"
                    >
                      <Library className="w-4 h-4 text-amber-400 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">
                          Semua {stations.length} Stesen (Jadual Sahaja)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          13 halaman jadual bagi setiap stesen ({stations.length * 13} hal)
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsPdfMenuOpen(false);
                        onViewChange('book-preview');
                      }}
                      className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-700 flex items-center gap-2.5 border-t border-slate-700/60 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-sky-400 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">Buka Pratonton Cetakan (13 Hal)</div>
                        <div className="text-[10px] text-slate-400">
                          Lihat susun atur jadual Potret A4
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsPdfMenuOpen(false);
                        onPrint();
                      }}
                      className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-700 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-slate-300 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">Cetak Pelayar (Print Dialog)</div>
                        <div className="text-[10px] text-slate-400">
                          Gunakan dialog Print / Save to PDF
                        </div>
                      </div>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile View Switcher: Hourly first, then Daily/Monthly */}
        <div className="lg:hidden flex items-center space-x-1 py-2 border-t border-slate-800 overflow-x-auto">
          <button
            onClick={() => onViewChange('hourly')}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap font-medium ${
              activeView === 'hourly' ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            Jadual Jam
          </button>
          <button
            onClick={() => onViewChange('daily-monthly')}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap font-medium ${
              activeView === 'daily-monthly' ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            Min Harian
          </button>
          <button
            onClick={() => onViewChange('chart')}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap font-medium ${
              activeView === 'chart' ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            Keluk & Statistik
          </button>
          <button
            onClick={() => onViewChange('book-preview')}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap font-medium ${
              activeView === 'book-preview' ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            Pratonton Cetakan
          </button>
        </div>
      </div>
    </header>
  );
};
