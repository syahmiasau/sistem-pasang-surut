import React, { useState, useEffect } from 'react';
import { YearDataset, MonthSummary } from '../types/tide';
import { X, Settings2, RotateCcw, Check } from 'lucide-react';
import { MALAY_MONTH_NAMES } from '../utils/tideStations';

interface TideEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  yearData: YearDataset;
  stationName: string;
  onSaveAdjustments: (updatedYearData: YearDataset, updatedStationName: string) => void;
}

export const TideEditorModal: React.FC<TideEditorModalProps> = ({
  isOpen,
  onClose,
  yearData,
  stationName,
  onSaveAdjustments
}) => {
  const [editedStationName, setEditedStationName] = useState(stationName);
  const [editedMonths, setEditedMonths] = useState<MonthSummary[]>(yearData.monthlySummaries);

  // Setiap kali dibuka: ambil nama stesen & data tahun SEMASA.
  // Dahulu nilai awal (contoh Langkawi 2022) kekal, jadi Simpan menimpa data fail baharu.
  useEffect(() => {
    if (isOpen) {
      setEditedStationName(stationName);
      setEditedMonths(yearData.monthlySummaries);
    }
  }, [isOpen, stationName, yearData]);

  if (!isOpen) return null;

  const handleMonthChange = (
    index: number,
    field: keyof MonthSummary,
    value: any
  ) => {
    const updated = [...editedMonths];
    updated[index] = {
      ...updated[index],
      [field]: value
    };
    setEditedMonths(updated);
  };

  const handleSave = () => {
    // Recalculate annual statistics based on edited months
    const validMonthlyMeans = editedMonths
      .map(ms => ms.meanM)
      .filter((m): m is number => m !== null);

    const annualMeanM = validMonthlyMeans.length > 0
      ? Number((validMonthlyMeans.reduce((acc, v) => acc + v, 0) / validMonthlyMeans.length).toFixed(3))
      : null;

    let annualHighestM: number | null = null;
    let annualHighestMonth: number | null = null;
    let annualLowestM: number | null = null;
    let annualLowestMonth: number | null = null;

    for (const ms of editedMonths) {
      if (ms.highestM !== null) {
        if (annualHighestM === null || ms.highestM > annualHighestM) {
          annualHighestM = ms.highestM;
          annualHighestMonth = ms.month;
        }
      }
      if (ms.lowestM !== null) {
        if (annualLowestM === null || ms.lowestM < annualLowestM) {
          annualLowestM = ms.lowestM;
          annualLowestMonth = ms.month;
        }
      }
    }

    const updatedDataset: YearDataset = {
      ...yearData,
      stationName: editedStationName.trim().toUpperCase(),
      monthlySummaries: editedMonths,
      annualMeanM,
      annualHighestM,
      annualHighestMonth,
      annualLowestM,
      annualLowestMonth
    };

    onSaveAdjustments(updatedDataset, editedStationName.trim().toUpperCase());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Ubah Suai & Penentukuran Data Pembukuan
              </h2>
              <p className="text-xs text-slate-500">
                Laraskan nama stesen, nilai bulanan, atau tanda kurungan data tidak lengkap
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Station Name Setting */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Nama Stesen Tolok Air (Paparan Tajuk Laporan)
            </label>
            <input
              type="text"
              value={editedStationName}
              onChange={(e) => setEditedStationName(e.target.value)}
              className="w-full max-w-md px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              placeholder="cth: PULAU LANGKAWI"
            />
            <p className="text-[11px] text-slate-500">
              Kod Stesen Mentah: <span className="font-mono font-bold text-slate-700">{yearData.stationId}</span> · Tahun: <span className="font-bold text-slate-700">{yearData.year}</span>
            </p>
          </div>

          {/* Monthly Values Table Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Jadual Nilai Bulanan ({yearData.year})
              </h3>
              <span className="text-[11px] text-slate-500">
                Peringatan: Nilai dalam sentimeter (cm), sama seperti buku. Tandakan 'Tidak Lengkap' untuk meletakkan kurungan ( ).
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Bulan</th>
                    <th className="py-2.5 px-3">Tertinggi (cm)</th>
                    <th className="py-2.5 px-3">Terendah (cm)</th>
                    <th className="py-2.5 px-3">Min Bulanan (cm)</th>
                    <th className="py-2.5 px-3 text-center">Tanda Tidak Lengkap ( )</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {editedMonths.map((m, idx) => (
                    <tr key={m.month} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-800">
                        {MALAY_MONTH_NAMES[idx]}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="1"
                          value={m.highestM !== null ? Number((m.highestM * 100).toFixed(0)) : ''}
                          onChange={(e) =>
                            handleMonthChange(
                              idx,
                              'highestM',
                              e.target.value === '' ? null : Number((parseFloat(e.target.value) / 100).toFixed(2))
                            )
                          }
                          className="w-24 px-2 py-1 text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="1"
                          value={m.lowestM !== null ? Number((m.lowestM * 100).toFixed(0)) : ''}
                          onChange={(e) =>
                            handleMonthChange(
                              idx,
                              'lowestM',
                              e.target.value === '' ? null : Number((parseFloat(e.target.value) / 100).toFixed(2))
                            )
                          }
                          className="w-24 px-2 py-1 text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="0.1"
                          value={m.meanM !== null ? Number((m.meanM * 100).toFixed(1)) : ''}
                          onChange={(e) =>
                            handleMonthChange(
                              idx,
                              'meanM',
                              e.target.value === '' ? null : Number((parseFloat(e.target.value) / 100).toFixed(3))
                            )
                          }
                          className="w-28 px-2 py-1 text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={m.isIncomplete}
                            onChange={(e) =>
                              handleMonthChange(idx, 'isIncomplete', e.target.checked)
                            }
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-[11px] text-slate-600">
                            {m.isIncomplete ? 'Kurungan (Aktif)' : 'Biasa'}
                          </span>
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={() => {
              setEditedStationName(yearData.stationName);
              setEditedMonths(yearData.monthlySummaries);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Set Semula ke Nilai Asal
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Simpan & Kemas Kini Laporan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
