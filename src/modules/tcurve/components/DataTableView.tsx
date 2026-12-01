import React, { useState } from 'react';
import { MonthlyTideDataset } from '../types';
import { Download, Search, Table, FileSpreadsheet } from 'lucide-react';

interface DataTableViewProps {
  monthlyDatasets: MonthlyTideDataset[];
  selectedYear: number;
}

export const DataTableView: React.FC<DataTableViewProps> = ({
  monthlyDatasets,
  selectedYear,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [searchFilter, setSearchFilter] = useState<string>('');

  const monthsForYear = monthlyDatasets.filter(m => m.year === selectedYear);
  const currentMonthData = monthsForYear.find(m => m.month === selectedMonth) || monthsForYear[0];

  const allRecords = currentMonthData
    ? currentMonthData.records.filter((r): r is NonNullable<typeof r> => r !== null)
    : [];

  const filteredRecords = allRecords.filter(r =>
    r.dateStr.includes(searchFilter) || String(r.day).includes(searchFilter)
  );

  const handleExportCsv = () => {
    if (!currentMonthData) return;

    let csvContent = 'Date,Hour,Height_M,Height_CM,Valid\n';
    currentMonthData.allHourlyPoints.forEach(pt => {
      const dateStr = `${currentMonthData.year}-${String(currentMonthData.month).padStart(2, '0')}-${String(pt.day).padStart(2, '0')}`;
      csvContent += `${dateStr},${pt.hour},${pt.heightM.toFixed(2)},${pt.heightCm},${pt.isValid ? 1 : 0}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Tide_Data_${currentMonthData.year}_${currentMonthData.monthName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white border border-[#cbd5e1] rounded-xs shadow-none p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#cbd5e1] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#0f172a] uppercase tracking-wider flex items-center gap-2 font-mono">
            <Table className="w-4 h-4 text-[#0f172a]" />
            Hydrographic Data Table (24-Hour Matrix)
          </h3>
          <p className="text-xs text-[#64748b] font-serif italic mt-0.5">
            Standard 24-hour tidal observation records per station datum
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 text-xs font-mono font-bold bg-[#f8fafc] border border-[#cbd5e1] rounded-xs text-[#0f172a]"
          >
            {monthsForYear.map(m => (
              <option key={m.month} value={m.month}>
                {m.monthFullName} {m.year}
              </option>
            ))}
          </select>

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xs bg-[#0f172a] text-white hover:bg-[#1e293b] transition-colors flex items-center gap-1.5 border border-[#0f172a]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 max-w-sm">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#94a3b8]" />
          <input
            type="text"
            placeholder="Search date or day index..."
            value={searchFilter}
            onChange={e => setSearchFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-[#f8fafc]"
          />
        </div>
      </div>

      {/* Responsive Table in Geometric Balance style */}
      <div className="overflow-x-auto border border-[#cbd5e1] rounded-xs">
        <table className="w-full text-xs text-left font-mono">
          <thead className="bg-[#f8fafc] text-[#0f172a] uppercase font-bold text-[10px] tracking-wider border-b border-[#cbd5e1]">
            <tr>
              <th className="px-3 py-2.5 sticky left-0 bg-[#f8fafc] border-r border-[#cbd5e1]">Date</th>
              <th className="px-2 py-2.5 text-center">Min (m)</th>
              <th className="px-2 py-2.5 text-center">Max (m)</th>
              <th className="px-2 py-2.5 text-center">Range</th>
              <th className="px-2 py-2.5 text-center border-r border-[#cbd5e1]">Mean</th>
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} className="px-1.5 py-2.5 text-center text-[10px] text-[#64748b]">
                  {String(h).padStart(2, '0')}h
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#cbd5e1] font-mono">
            {filteredRecords.length > 0 ? (
              filteredRecords.map(rec => (
                <tr key={rec.dateStr} className="hover:bg-[#f8fafc]">
                  <td className="px-3 py-2 font-bold text-[#0f172a] sticky left-0 bg-white border-r border-[#cbd5e1] whitespace-nowrap">
                    {rec.dateStr}
                  </td>
                  <td className="px-2 py-2 text-center text-rose-600 font-bold">
                    {rec.minM > 0 ? rec.minM.toFixed(2) : '-'}
                  </td>
                  <td className="px-2 py-2 text-center text-emerald-600 font-bold">
                    {rec.maxM > 0 ? rec.maxM.toFixed(2) : '-'}
                  </td>
                  <td className="px-2 py-2 text-center text-[#64748b]">
                    {rec.rangeM > 0 ? rec.rangeM.toFixed(2) : '-'}
                  </td>
                  <td className="px-2 py-2 text-center text-[#0f172a] border-r border-[#cbd5e1] font-bold">
                    {rec.meanM > 0 ? rec.meanM.toFixed(2) : '-'}
                  </td>
                  {rec.hourlyValues.map(hPt => (
                    <td
                      key={hPt.hour}
                      className={`px-1.5 py-2 text-center text-[10px] ${
                        hPt.isValid
                          ? 'text-[#0f172a] font-medium'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      {hPt.isValid ? hPt.heightM.toFixed(2) : '0.00'}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={29} className="px-4 py-8 text-center text-[#94a3b8] font-sans">
                  No records matching the filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
