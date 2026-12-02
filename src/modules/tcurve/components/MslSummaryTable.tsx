import React from 'react';
import { StationTideData, ChartConfig } from '../types';
import { computeMslSummaryForYear } from '../utils/mslCalculator';
import { exportTideDataToPdf } from '../utils/pdfExport';
import { readPageNumbering } from '../../../lib/pageNumbering.tsx';
import { FileText, HelpCircle, Printer, Download } from 'lucide-react';

interface MslSummaryTableProps {
  stationData: StationTideData;
  selectedYear: number;
  customStationName?: string;
  config?: ChartConfig;
}

export const MslSummaryTable: React.FC<MslSummaryTableProps> = ({
  stationData,
  selectedYear,
  customStationName,
  config,
}) => {
  const stationDisplayName = customStationName || stationData.stationName;
  const mslSummary = computeMslSummaryForYear(
    selectedYear,
    stationDisplayName,
    stationData.monthlyData
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    if (config) {
      exportTideDataToPdf(
        stationDisplayName,
        selectedYear,
        stationData.monthlyData,
        config,
        readPageNumbering('tcurve')
      );
    }
  };

  return (
    <div className="bg-white border border-[#cbd5e1] rounded-xs shadow-none p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#cbd5e1] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#0f172a] uppercase tracking-wider flex items-center gap-2 font-mono">
            <FileText className="w-4 h-4 text-[#0f172a]" />
            ARAS LAUT MIN BULANAN DAN TAHUNAN (MONTHLY & ANNUAL MEAN SEA LEVELS)
          </h3>
          <p className="text-xs text-[#64748b] font-serif italic mt-0.5">
            Jadual rumusan rasmi purata aras laut (MSL) mengikut standard JUPEM / NHC (Unit dalam Meter)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold bg-[#f8fafc] border border-[#cbd5e1] text-[#0f172a] px-3 py-1.5 rounded-xs">
            TAHUN / YEAR: {selectedYear}
          </span>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs border border-[#cbd5e1] bg-white text-[#0f172a] hover:bg-[#f1f5f9] transition-colors flex items-center gap-1.5 font-mono"
          >
            <Printer className="w-3.5 h-3.5 text-[#64748b]" />
            Print
          </button>
          {config && (
            <button
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs bg-[#0f172a] text-white hover:bg-[#1e293b] transition-colors flex items-center gap-1.5 border border-[#0f172a] font-mono"
            >
              <Download className="w-3.5 h-3.5 text-red-400" />
              Export Vector PDF (3-Page)
            </button>
          )}
        </div>
      </div>

      {/* Official Table Format Matching Document Layout */}
      <div className="overflow-x-auto border border-[#cbd5e1] rounded-xs">
        <table className="w-full text-xs text-center font-serif">
          <thead className="bg-[#f8fafc] text-[#0f172a] uppercase font-bold text-[11px] tracking-wider border-b border-[#cbd5e1]">
            <tr>
              <th className="px-3 py-3 text-left border-r border-[#cbd5e1] bg-[#f1f5f9] sticky left-0 min-w-[140px] font-sans">
                Stesen / Station
              </th>
              {mslSummary.monthlyEntries.map(m => (
                <th key={m.label} className="px-2.5 py-3 border-r border-[#cbd5e1] font-sans">
                  {m.label}
                </th>
              ))}
              <th className="px-3 py-3 bg-[#f1f5f9] font-extrabold text-[#0f172a] min-w-[90px] font-sans">
                MIN
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#cbd5e1]">
            <tr className="hover:bg-[#f8fafc]/60">
              <td className="px-3 py-3 text-left font-bold text-[#0f172a] border-r border-[#cbd5e1] bg-white sticky left-0 uppercase font-sans">
                {stationDisplayName}
              </td>
              {mslSummary.monthlyEntries.map(m => (
                <td
                  key={m.label}
                  className={`px-2.5 py-3 border-r border-[#cbd5e1] font-mono text-xs ${
                    m.status === 'complete'
                      ? 'font-bold text-[#0f172a]'
                      : m.status === 'partial'
                      ? 'font-bold text-sky-700'
                      : 'text-[#94a3b8]'
                  }`}
                >
                  {m.formattedValue}
                </td>
              ))}
              <td className="px-3 py-3 font-mono font-extrabold text-[#0f172a] bg-[#f8fafc]">
                {mslSummary.formattedAnnualValue}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Official Footnotes / Nota Piawai JUPEM/NHC */}
      <div className="p-4 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs space-y-2 text-xs font-mono text-[#334155]">
        <div className="font-bold text-[11px] uppercase tracking-wider text-[#0f172a] flex items-center gap-1.5 border-b border-[#cbd5e1] pb-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-[#64748b]" />
          <span>Nota Penjelasan Format Standard / Standard Notes:</span>
        </div>
        <ul className="space-y-2 text-[11.5px] leading-relaxed font-serif">
          <li className="flex items-start gap-2.5">
            <strong className="text-[#0f172a] shrink-0 font-mono font-bold">( )</strong>
            <div>
              <span className="font-bold text-[#0f172a]">Aras laut min harian tidak diperolehi kurang daripada 10 hari / Aras laut Min bulanan tidak diperolehi kurang daripada 3 bulan</span>
              <span className="block text-[#64748b] italic text-[11px]">
                (Daily mean sea level unobtainable for less than 10 days / Monthly mean sea level unobtainable for less than 3 months)
              </span>
            </div>
          </li>
          <li className="flex items-start gap-2.5">
            <strong className="text-[#0f172a] shrink-0 font-mono font-bold">-</strong>
            <div>
              <span className="font-bold text-[#0f172a]">Aras laut min harian tidak diperolehi selama 10 hari atau lebih / Aras laut min bulanan tidak diperolehi selama 3 bulan atau lebih</span>
              <span className="block text-[#64748b] italic text-[11px]">
                (Daily mean sea level unobtainable for 10 days or more / Monthly mean sea level unobtainable for 3 months or more)
              </span>
            </div>
          </li>
        </ul>
      </div>

      {/* Monthly Breakdown Grid with exact 3-decimal precision */}
      <div className="border border-[#cbd5e1] rounded-xs p-4 bg-white space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono">
          Perincian Statistik Bulanan ({selectedYear})
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {mslSummary.monthlyEntries.map(m => {
            return (
              <div
                key={m.month}
                className="p-2.5 rounded-xs border border-[#cbd5e1] bg-[#f8fafc] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#64748b] font-mono">
                  <span>{m.label}</span>
                  <span className="text-[10px] text-[#94a3b8]">{m.validDaysCount}/{m.daysCount}d</span>
                </div>
                <div className="text-lg font-bold font-mono text-[#0f172a] my-1">
                  {m.formattedValue}
                </div>
                <div className="text-[10px] font-mono text-[#64748b] border-t border-dashed border-[#cbd5e1] pt-1">
                  {m.status === 'complete' ? 'Lengkap (30-31h)' : m.status === 'partial' ? 'Data Separa (<10h missing)' : 'Tiada Data (≥10h missing)'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
