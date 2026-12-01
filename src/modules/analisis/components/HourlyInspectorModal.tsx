import React, { useState, useMemo } from 'react';
import { YearDataset } from '../types/tide';
import { MALAY_MONTH_NAMES } from '../utils/tideStations';
import { X, Calendar, Search, AlertCircle, CheckCircle2 } from 'lucide-react';

interface HourlyInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  yearData: YearDataset;
}

export const HourlyInspectorModal: React.FC<HourlyInspectorModalProps> = ({
  isOpen,
  onClose,
  yearData
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedDayNumber, setSelectedDayNumber] = useState<number | null>(null);

  // Days in selected month
  const monthDays = useMemo(() => {
    return yearData.days
      .filter(d => d.month === selectedMonth)
      .sort((a, b) => a.day - b.day);
  }, [yearData.days, selectedMonth]);

  // Selected day record (default to first day of month if available)
  const activeDay = useMemo(() => {
    if (selectedDayNumber !== null) {
      const found = monthDays.find(d => d.day === selectedDayNumber);
      if (found) return found;
    }
    return monthDays[0] || null;
  }, [monthDays, selectedDayNumber]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Semakan Data Mentah Harian (24 Jam)
              </h2>
              <p className="text-xs text-slate-500">
                Stesen: {yearData.stationName} · Tahun {yearData.year} · {yearData.totalDaysRecorded} hari direkodkan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Semakan Data"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Tabs Bar */}
        <div className="flex items-center gap-1 px-6 py-2.5 bg-slate-100 border-b border-slate-200 overflow-x-auto">
          {MALAY_MONTH_NAMES.map((name, idx) => {
            const mNum = idx + 1;
            const count = yearData.days.filter(d => d.month === mNum).length;
            const isActive = selectedMonth === mNum;

            return (
              <button
                key={name}
                onClick={() => {
                  setSelectedMonth(mNum);
                  setSelectedDayNumber(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                {name} ({count})
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left Column: Days Grid for Selected Month */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Senarai Hari ({MALAY_MONTH_NAMES[selectedMonth - 1]} {yearData.year})
              </h3>
              <span className="text-[11px] text-slate-500">
                {monthDays.length} Rekod Harian
              </span>
            </div>

            {monthDays.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm border border-dashed rounded-lg">
                Tiada rekod data bagi bulan ini.
              </div>
            ) : (
              <div className="max-h-[380px] overflow-y-auto pr-1 space-y-1.5 border border-slate-200 rounded-lg p-2 bg-slate-50">
                {monthDays.map((d) => {
                  const isSelected = activeDay?.day === d.day;
                  const hasZeros = d.hourlyLevelsCm.some(h => h === 0);

                  return (
                    <button
                      key={d.day}
                      onClick={() => setSelectedDayNumber(d.day)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-md border text-left transition-all ${
                        isSelected
                          ? 'bg-blue-50 border-blue-400 text-blue-900 font-semibold shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {d.isComplete ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        )}
                        <span>
                          Hari {d.day} ({d.year}-{String(d.month).padStart(2, '0')}-{String(d.day).padStart(2, '0')})
                        </span>
                      </div>
                      <div className="text-[11px] tabular-nums text-slate-500">
                        {d.validHoursCount}/24j · {(d.meanCm / 100).toFixed(2)}m
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: 24 Hours Breakdown Table */}
          <div className="md:col-span-7 space-y-3">
            {activeDay ? (
              <>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Bacaan Paras Jam: {activeDay.day} {MALAY_MONTH_NAMES[activeDay.month - 1]} {activeDay.year}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Jumlah: <span className="font-semibold text-slate-800">{activeDay.sumCm} cm</span> · 
                      Purata Harian: <span className="font-semibold text-blue-700">{(activeDay.meanCm / 100).toFixed(3)} m</span> ({activeDay.meanCm.toFixed(2)} cm)
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      activeDay.isComplete
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {activeDay.isComplete ? '24 Jam Lengkap' : `${activeDay.validHoursCount}/24 Jam Sah`}
                  </span>
                </div>

                {/* 24 Hours Grid */}
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                  {activeDay.hourlyLevelsCm.map((cm, hour) => {
                    const isZero = cm === 0;
                    const meter = (cm / 100).toFixed(2);

                    return (
                      <div
                        key={hour}
                        className={`p-2 rounded-lg border text-center ${
                          isZero
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-slate-500">
                          {String(hour).padStart(2, '0')}:00
                        </div>
                        <div className="text-xs font-bold tabular-nums mt-0.5">
                          {isZero ? '0.00 (Tiada)' : `${meter} m`}
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          {cm} cm
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeDay.rawSummaryLine && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-600">
                    <span className="font-bold text-slate-700">Baris Rumusan Mentah SHD:</span> {activeDay.rawSummaryLine}
                  </div>
                )}
              </>
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center text-slate-400 text-sm">
                Pilih satu hari dari senarai di sebelah kiri untuk melihat pecahan 24 jam.
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
