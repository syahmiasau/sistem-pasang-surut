import React from 'react';
import { StationMslData } from '../data/defaultJupemMslData';
import { Activity, X, Download } from 'lucide-react';

interface AnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationMslData[];
  year: number;
}

export const AnalysisModal: React.FC<AnalysisModalProps> = ({
  isOpen,
  onClose,
  stations,
  year,
}) => {
  if (!isOpen) return null;

  const stationStats = stations.map((stn) => {
    const validMonths = stn.months.filter((m) => !m.isUnobtainable && m.value !== null);
    const validValues = validMonths.map((m) => m.value as number);
    const partialCount = stn.months.filter((m) => m.isMissingLessThan10).length;
    const missingCount = stn.months.filter((m) => m.isUnobtainable || m.value === null).length;

    let minVal: number | null = null;
    let minMonth: string = '-';
    let maxVal: number | null = null;
    let maxMonth: string = '-';
    let mean: number | null = stn.yearlyMean;

    if (validValues.length > 0) {
      minVal = Math.min(...validValues);
      maxVal = Math.max(...validValues);
      const minM = validMonths.find((m) => m.value === minVal);
      const maxM = validMonths.find((m) => m.value === maxVal);
      if (minM) minMonth = minM.monthCode;
      if (maxM) maxMonth = maxM.monthCode;
      if (mean === null) {
        mean = Number((validValues.reduce((a, b) => a + b, 0) / validValues.length).toFixed(3));
      }
    }

    const range = maxVal !== null && minVal !== null ? Number((maxVal - minVal).toFixed(3)) : null;
    const completeness = Math.round((validMonths.length / 12) * 100);

    return {
      name: stn.name,
      validCount: validMonths.length,
      partialCount,
      missingCount,
      completeness,
      mean,
      minVal,
      minMonth,
      maxVal,
      maxMonth,
      range,
    };
  });

  const totalValidMonths = stationStats.reduce((acc, s) => acc + s.validCount, 0);
  const totalPossibleMonths = stations.length * 12;
  const overallCompleteness = totalPossibleMonths > 0 ? Math.round((totalValidMonths / totalPossibleMonths) * 100) : 0;

  const handleExportCsv = () => {
    let csv = `STESEN,TAHUN,PURATA_TAHUNAN_M,MSL_MIN_M,BULAN_MIN,MSL_MAKS_M,BULAN_MAKS,JULAT_VARIASI_M,BULAN_LENGKAP,BULAN_PARSIAL,BULAN_HILANG,PERATUS_LENGKAP\n`;
    stationStats.forEach((s) => {
      csv += `"${s.name}",${year},${s.mean ?? '-'},${s.minVal ?? '-'},${s.minMonth},${s.maxVal ?? '-'},${s.maxMonth},${s.range ?? '-'},${s.validCount},${s.partialCount},${s.missingCount},${s.completeness}%\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JUPEM_MSL_STATISTIK_${year}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Analisis Statistik Aras Laut Min (MSL) JUPEM {year}</h2>
              <p className="text-xs text-stone-400">
                Ringkasan hidrografi, purata tahunan, variasi monsun, dan tahap kualiti data stesen.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-stone-50 border-b border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white rounded-lg border border-stone-200 shadow-xs">
            <span className="text-xs font-semibold text-stone-500 uppercase">Jumlah Stesen</span>
            <div className="text-2xl font-bold text-stone-900 mt-1">{stations.length}</div>
            <span className="text-xs text-stone-400">Stesen pasang surut</span>
          </div>

          <div className="p-4 bg-white rounded-lg border border-stone-200 shadow-xs">
            <span className="text-xs font-semibold text-stone-500 uppercase">Tahap Kelengkapan Data</span>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{overallCompleteness}%</div>
            <span className="text-xs text-stone-400">{totalValidMonths} / {totalPossibleMonths} bulan sah</span>
          </div>

          <div className="p-4 bg-white rounded-lg border border-stone-200 shadow-xs">
            <span className="text-xs font-semibold text-stone-500 uppercase">Purata MSL Kebangsaan</span>
            <div className="text-2xl font-bold text-blue-600 mt-1">
              {stationStats.filter((s) => s.mean !== null).length > 0
                ? (
                    stationStats
                      .filter((s) => s.mean !== null)
                      .reduce((acc, s) => acc + (s.mean || 0), 0) /
                    stationStats.filter((s) => s.mean !== null).length
                  ).toFixed(3)
                : '-'}{' '}
              <span className="text-sm font-normal text-stone-500">m</span>
            </div>
            <span className="text-xs text-stone-400">Merentasi semua stesen</span>
          </div>

          <div className="p-4 bg-white rounded-lg border border-stone-200 shadow-xs">
            <span className="text-xs font-semibold text-stone-500 uppercase">Bulan Hilang (&ge;10 Hari)</span>
            <div className="text-2xl font-bold text-amber-600 mt-1">
              {stationStats.reduce((acc, s) => acc + s.missingCount, 0)}
            </div>
            <span className="text-xs text-stone-400">Garis terputus (np.nan)</span>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-stone-800 uppercase tracking-wide">
              Perincian Statistik Mengikut Stesen
            </h3>
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-white rounded text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Eksport Jadual Statistik CSV
            </button>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100 text-stone-700 font-bold uppercase border-b border-stone-200">
                <tr>
                  <th className="px-3 py-2.5">Nama Stesen</th>
                  <th className="px-3 py-2.5 text-right">Purata Tahunan (m)</th>
                  <th className="px-3 py-2.5 text-right">Nilai Minima (m)</th>
                  <th className="px-3 py-2.5 text-right">Nilai Maksima (m)</th>
                  <th className="px-3 py-2.5 text-right">Julat Variasi (m)</th>
                  <th className="px-3 py-2.5 text-center">Bulan Lengkap</th>
                  <th className="px-3 py-2.5 text-center">Bulan Hilang</th>
                  <th className="px-3 py-2.5 text-center">Kelengkapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {stationStats.map((stn, idx) => (
                  <tr key={idx} className="hover:bg-stone-50">
                    <td className="px-3 py-2.5 font-bold text-stone-900">{stn.name}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-red-600">
                      {stn.mean !== null ? stn.mean.toFixed(3) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {stn.minVal !== null ? (
                        <span>
                          {stn.minVal.toFixed(3)} <span className="text-[10px] text-stone-400">({stn.minMonth})</span>
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {stn.maxVal !== null ? (
                        <span>
                          {stn.maxVal.toFixed(3)} <span className="text-[10px] text-stone-400">({stn.maxMonth})</span>
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-indigo-600">
                      {stn.range !== null ? `+${stn.range.toFixed(3)}` : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-emerald-700">
                      {stn.validCount} / 12
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-amber-700">
                      {stn.missingCount > 0 ? stn.missingCount : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          stn.completeness >= 90
                            ? 'bg-emerald-100 text-emerald-800'
                            : stn.completeness >= 70
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {stn.completeness}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-3 bg-stone-100 border-t border-stone-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
