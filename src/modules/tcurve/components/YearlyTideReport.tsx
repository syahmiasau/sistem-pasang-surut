import React, { useState } from 'react';
import { StationTideData, ChartConfig } from '../types';
import { TideChartMonth } from './TideChartMonth';
import { exportTideDataToPdf } from '../utils/pdfExport';
import { MoonPhaseElement } from './MoonPhaseIcon';
import { Download, Printer, ChevronLeft, ChevronRight, Eye, Minus, Plus, Moon, Image as ImageIcon } from 'lucide-react';

interface YearlyTideReportProps {
  stationData: StationTideData;
  selectedYear: number;
  config: ChartConfig;
  onChangeConfig?: (newConfig: ChartConfig) => void;
}

export const YearlyTideReport: React.FC<YearlyTideReportProps> = ({
  stationData,
  selectedYear,
  config,
  onChangeConfig,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewAllPages, setViewAllPages] = useState<boolean>(true);

  const monthsForYear = stationData.monthlyData.filter(m => m.year === selectedYear);
  const monthsPerPage = 4;
  const chartPages = Math.ceil(monthsForYear.length / monthsPerPage) || 1;
  const totalPages = chartPages;

  const getMonthsForPage = (pageIndex: number) => {
    const start = (pageIndex - 1) * monthsPerPage;
    return monthsForYear.slice(start, start + monthsPerPage);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    exportTideDataToPdf(
      config.stationName || stationData.stationName,
      selectedYear,
      stationData.monthlyData,
      config
    );
  };

  const stationDisplayName = (config.stationName || stationData.stationName).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Control Bar (Hidden when printing) */}
      <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs shadow-none space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-[#0f172a] text-white px-2.5 py-1 rounded-xs text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-red-400 rotate-45 inline-block"></span>
              NHC / JUPEM REPORT
            </div>
            <span className="text-xs font-mono text-[#64748b]">
              Year: <strong className="text-[#0f172a]">{selectedYear}</strong> • Total {totalPages} Chart Sheets
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewAllPages(!viewAllPages)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs border transition-colors flex items-center gap-1.5 ${
                viewAllPages
                  ? 'bg-[#0f172a] text-white border-[#0f172a]'
                  : 'bg-white text-[#0f172a] border-[#cbd5e1] hover:bg-[#f1f5f9]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {viewAllPages ? `All Pages (1-${totalPages})` : 'Single Page Mode'}
            </button>

            {!viewAllPages && (
              <div className="flex items-center space-x-1 border border-[#cbd5e1] rounded-xs p-0.5 bg-[#f8fafc]">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="p-1 rounded-xs text-[#64748b] hover:bg-white hover:text-[#0f172a] disabled:opacity-30"
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold px-2 text-[#0f172a]">
                  PAGE {currentPage} / {totalPages}
                </span>
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="p-1 rounded-xs text-[#64748b] hover:bg-white hover:text-[#0f172a] disabled:opacity-30"
                  title="Halaman Seterusnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs border border-[#cbd5e1] bg-white text-[#0f172a] hover:bg-[#f1f5f9] transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-[#64748b]" />
              Print All Sheets
            </button>

            <button
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs bg-[#0f172a] text-white hover:bg-[#1e293b] transition-colors flex items-center gap-1.5 border border-[#0f172a]"
            >
              <Download className="w-3.5 h-3.5 text-red-400" />
              Export Vector PDF ({totalPages}-Page)
            </button>
          </div>
        </div>

        {/* Quick Moon Phase Style & Size Controls (Kept off the clean printable sheet) */}
        {config.showMoonPhases && onChangeConfig && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-dashed border-[#cbd5e1] text-[11px] font-mono">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-[#475569] uppercase">Gaya Fasa Bulan:</span>
                <div className="flex items-center bg-white border border-[#cbd5e1] rounded-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'colored' })}
                    className={`px-2 py-0.5 text-[10px] font-mono transition-colors flex items-center gap-1 cursor-pointer ${
                      (config.moonPhaseStyle || 'colored') === 'colored'
                        ? 'bg-[#0f172a] text-white font-bold'
                        : 'text-[#334155] hover:bg-[#f1f5f9]'
                    }`}
                    title="Emas & Biru Gelap (Standard Output Rasmi)"
                  >
                    <span className="text-amber-400 font-bold">●</span>
                    <span>Emas (Standard)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'hydrographic' })}
                    className={`px-2 py-0.5 text-[10px] font-mono border-l border-[#cbd5e1] transition-colors flex items-center gap-1 cursor-pointer ${
                      config.moonPhaseStyle === 'hydrographic'
                        ? 'bg-[#0f172a] text-white font-bold'
                        : 'text-[#334155] hover:bg-[#f1f5f9]'
                    }`}
                    title="Simbol Vektor Hitam-Putih JUPEM"
                  >
                    <Moon className="w-2.5 h-2.5" />
                    <span>Simbol</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'realistic' })}
                    className={`px-2 py-0.5 text-[10px] font-mono border-l border-[#cbd5e1] transition-colors flex items-center gap-1 cursor-pointer ${
                      config.moonPhaseStyle === 'realistic'
                        ? 'bg-[#0f172a] text-white font-bold'
                        : 'text-[#334155] hover:bg-[#f1f5f9]'
                    }`}
                    title="Gambar Kawah Realistik"
                  >
                    <ImageIcon className="w-2.5 h-2.5" />
                    <span>Realistik</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pl-2 border-l border-[#cbd5e1]">
                <span className="text-[10px] font-bold text-[#475569] uppercase">Saiz Bulan:</span>
                <div className="flex items-center bg-white border border-[#cbd5e1] rounded-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = config.moonPhaseSize ?? 5.5;
                      const next = Math.max(3.0, parseFloat((cur - 0.5).toFixed(1)));
                      onChangeConfig({ ...config, moonPhaseSize: next });
                    }}
                    className="px-1.5 py-0.5 hover:bg-[#f1f5f9] text-[#0f172a] transition-colors border-r border-[#cbd5e1] flex items-center justify-center cursor-pointer"
                    title="Kecilkan saiz simbol bulan (-0.5px)"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="px-2 text-[10px] font-mono font-bold text-[#0f172a] min-w-[32px] text-center">
                    {(config.moonPhaseSize ?? 5.5).toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = config.moonPhaseSize ?? 5.5;
                      const next = Math.min(10.0, parseFloat((cur + 0.5).toFixed(1)));
                      onChangeConfig({ ...config, moonPhaseSize: next });
                    }}
                    className="px-1.5 py-0.5 hover:bg-[#f1f5f9] text-[#0f172a] transition-colors border-l border-[#cbd5e1] flex items-center justify-center cursor-pointer"
                    title="Besarkan saiz simbol bulan (+0.5px)"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Printable / Viewable A4 Sheets */}
      <div className="flex flex-col gap-8 items-center">
        {(viewAllPages
          ? Array.from({ length: totalPages }, (_, i) => i + 1)
          : [currentPage]
        ).map(pageNo => {
          const pageMonths = getMonthsForPage(pageNo);

          return (
            <div
              key={`page-${pageNo}`}
              className="w-full max-w-[820px] bg-white rounded-xs border border-[#cbd5e1] px-8 py-10 sm:px-12 sm:py-12 print:p-4 print:border-none print:shadow-none print:w-full relative shadow-xs flex flex-col justify-between"
              style={{ minHeight: '1080px' }}
            >
              <div>
                {/* Clean Centered Station Title (No underline, no subtitle) */}
                <div className="text-center mb-6">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-wider text-[#0f172a] uppercase font-sans">
                    {stationDisplayName}
                  </h1>
                </div>

                {/* 4 Monthly subplots on clean white paper */}
                <div className="space-y-5">
                  {pageMonths.map(monthDataset => (
                    <div key={`${monthDataset.year}-${monthDataset.month}`}>
                      <TideChartMonth
                        data={monthDataset}
                        config={config}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Single-Line PETUNJUK / Legend at BOTTOM matching Page 1 reference */}
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 mt-6 pt-2 text-[10px] font-sans text-[#1e293b]">
                <div className="flex items-center gap-3.5">
                  <span className="font-bold uppercase tracking-wide text-[#334155]">PETUNJUK:</span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-[1.5px] inline-block"
                      style={{ backgroundColor: config.lineColor || '#dc2626' }}
                    ></span>
                    <span>Observation Data Tide</span>
                  </div>
                  {config.showMslLine !== false && (
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-5 h-0 inline-block border-t-[1.5px] border-dashed"
                        style={{ borderColor: config.mslLineColor || '#0284c7' }}
                      ></span>
                      <span style={{ color: config.mslLineColor || '#0284c7' }}>
                        MSL
                      </span>
                    </div>
                  )}
                </div>

                {config.showMoonPhases && (
                  <div className="flex items-center gap-3">
                    <span className="font-bold tracking-wide text-[#334155]">Moon Phase:</span>
                    <div className="flex items-center gap-1">
                      <MoonPhaseElement phase="new" size={9} style="hydrographic" />
                      <span>New Moon</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MoonPhaseElement phase="first_quarter" size={9} style="hydrographic" />
                      <span>Phase 2</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MoonPhaseElement phase="full" size={9} style="hydrographic" />
                      <span>Full Moon</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MoonPhaseElement phase="last_quarter" size={9} style="hydrographic" />
                      <span>Phase 4</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
