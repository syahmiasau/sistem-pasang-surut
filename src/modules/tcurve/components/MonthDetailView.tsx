import React, { useState } from 'react';
import { MonthlyTideDataset, ChartConfig, MoonPhaseStyle } from '../types';
import { TideChartMonth } from './TideChartMonth';
import { MoonPhaseElement, MOON_PHASE_STYLE_OPTIONS } from './MoonPhaseIcon';
import { ArrowUp, ArrowDown, Waves, Calendar, Clock, Activity, Minus, Plus, Image as ImageIcon, Moon } from 'lucide-react';

interface MonthDetailViewProps {
  monthlyDatasets: MonthlyTideDataset[];
  selectedYear: number;
  config: ChartConfig;
  stationName: string;
  onChangeConfig?: (newConfig: ChartConfig) => void;
}

export const MonthDetailView: React.FC<MonthDetailViewProps> = ({
  monthlyDatasets,
  selectedYear,
  config,
  stationName,
  onChangeConfig,
}) => {
  const monthsForYear = monthlyDatasets.filter(m => m.year === selectedYear);
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const currentMonth = monthsForYear[activeMonthIdx] || monthsForYear[0];

  if (!currentMonth) {
    return (
      <div className="p-8 text-center text-neutral-500 bg-white rounded-xl border border-neutral-200">
        Tiada data untuk tahun {selectedYear}
      </div>
    );
  }

  // Calculate monthly stats
  const validPoints = currentMonth.allHourlyPoints.filter(p => p.isValid);
  const maxPoint = validPoints.length > 0
    ? validPoints.reduce((max, p) => (p.heightM > max.heightM ? p : max), validPoints[0])
    : null;
  const minPoint = validPoints.length > 0
    ? validPoints.reduce((min, p) => (p.heightM < min.heightM ? p : min), validPoints[0])
    : null;

  const validDaysCount = currentMonth.records.filter(r => r !== null && r.hourlyValues.some(p => p.isValid)).length;
  const selectedDayRecord = selectedDay && currentMonth.records[selectedDay];

  return (
    <div className="space-y-6">
      {/* Month Selector Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-[#cbd5e1]">
        {monthsForYear.map((m, idx) => (
          <button
            key={m.month}
            onClick={() => {
              setActiveMonthIdx(idx);
              setSelectedDay(null);
            }}
            className={`px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-xs transition-all whitespace-nowrap border ${
              activeMonthIdx === idx
                ? 'bg-[#0f172a] text-white border-[#0f172a]'
                : 'bg-white text-[#64748b] hover:text-[#0f172a] hover:bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            {m.monthName} <span className="text-[10px] opacity-75 font-mono ml-1">{m.allHourlyPoints.filter(p => p.isValid).length > 0 ? '✓' : '—'}</span>
          </button>
        ))}
      </div>

      {/* Metric Cards in Geometric Balance styling */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs shadow-none flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
              Peak Water (Max)
            </span>
            <ArrowUp className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1.5">
            {maxPoint ? `${maxPoint.heightM.toFixed(2)}` : '-'} <span className="text-xs font-normal text-[#64748b]">m</span>
          </div>
          <div className="text-[11px] text-[#64748b] font-mono border-t border-dashed border-[#cbd5e1] pt-1.5 mt-2">
            {maxPoint ? `Day ${maxPoint.day} @ ${String(maxPoint.hour).padStart(2, '0')}:00` : '-'}
          </div>
        </div>

        <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs shadow-none flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
              Trough Water (Min)
            </span>
            <ArrowDown className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1.5">
            {minPoint ? `${minPoint.heightM.toFixed(2)}` : '-'} <span className="text-xs font-normal text-[#64748b]">m</span>
          </div>
          <div className="text-[11px] text-[#64748b] font-mono border-t border-dashed border-[#cbd5e1] pt-1.5 mt-2">
            {minPoint ? `Day ${minPoint.day} @ ${String(minPoint.hour).padStart(2, '0')}:00` : '-'}
          </div>
        </div>

        <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs shadow-none flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
              Monthly MSL (Min Bulanan)
            </span>
            <Waves className="w-3.5 h-3.5 text-sky-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1.5">
            {currentMonth.meanM > 0 ? `${currentMonth.meanM.toFixed(3)}` : '-'} <span className="text-xs font-normal text-[#64748b]">m</span>
          </div>
          <div className="text-[11px] text-[#64748b] italic font-serif border-t border-dashed border-[#cbd5e1] pt-1.5 mt-2">
            Purata Aras Laut Bulanan SHD (3 perpuluhan)
          </div>
        </div>

        <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs shadow-none flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
              Data Completeness
            </span>
            <Activity className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1.5">
            {Math.round((validDaysCount / currentMonth.daysCount) * 100)}<span className="text-xs font-normal text-[#64748b]">%</span>
          </div>
          <div className="text-[11px] text-[#64748b] font-mono border-t border-dashed border-[#cbd5e1] pt-1.5 mt-2">
            {validDaysCount} of {currentMonth.daysCount} Recorded Days
          </div>
        </div>
      </div>

      {/* Main Graph in Detailed Expanded Mode */}
      <div className="bg-white p-6 border border-[#cbd5e1] rounded-xs shadow-none space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cbd5e1] pb-3">
          <div>
            <h2 className="text-xl font-serif italic text-[#0f172a]">
              Monthly Tidal Waveform: {currentMonth.monthFullName} {currentMonth.year}
            </h2>
            <p className="text-xs font-mono text-[#64748b]">
              Continuous Hydrographic Projection • 24-Hour Resolution
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold bg-[#f8fafc] border border-[#cbd5e1] text-[#0f172a] px-2.5 py-1 rounded-xs">
              SKALA: {config.yMin}m — {config.yMax}m
            </span>
          </div>
        </div>

        {/* Petunjuk / Legend Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 px-3.5 mb-3 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs text-[11px] font-mono text-[#0f172a]">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="font-bold text-[10px] uppercase text-[#475569] tracking-wider border-r border-[#cbd5e1] pr-2.5">
              PETUNJUK:
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 inline-block" style={{ backgroundColor: config.lineColor || '#ef4444' }}></span>
              <span className="font-medium text-[10.5px]">Paras Cerapan (SHD)</span>
            </div>
            {config.showMslLine !== false && (
              <div className="flex items-center gap-1.5">
                <span
                  className="w-4 h-0.5 inline-block border-t-2 border-dashed"
                  style={{ borderColor: config.mslLineColor || '#0284c7' }}
                ></span>
                <span className="font-medium text-[10.5px] text-[#0284c7]">
                  Center Line MSL
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 inline-block bg-[#475569]"></span>
              <span className="text-[#64748b] text-[10.5px]">Datum Sifar (0.00m)</span>
            </div>
          </div>

          {config.showMoonPhases && (
            <div className="flex flex-wrap items-center gap-3 border-t sm:border-t-0 sm:border-l border-[#cbd5e1] pt-1.5 sm:pt-0 sm:pl-3">
              <span className="text-[10px] uppercase font-bold text-[#64748b]">Fasa Bulan:</span>
              
              {/* Ijtimak */}
              <div className="flex items-center gap-1.5" title="Ijtimak / Anak Bulan (New Moon)">
                <MoonPhaseElement phase="new" size={13} style={config.moonPhaseStyle || 'colored'} />
                <span className="text-[10px] text-[#334155]">Ijtimak</span>
              </div>

              {/* Suku Pertama */}
              <div className="flex items-center gap-1.5" title="Suku Pertama (First Quarter)">
                <MoonPhaseElement phase="first_quarter" size={13} style={config.moonPhaseStyle || 'colored'} />
                <span className="text-[10px] text-[#334155]">Suku 1</span>
              </div>

              {/* Bulan Penuh */}
              <div className="flex items-center gap-1.5" title="Bulan Penuh / Purnama (Full Moon)">
                <MoonPhaseElement phase="full" size={13} style={config.moonPhaseStyle || 'colored'} />
                <span className="text-[10px] text-[#334155]">Penuh</span>
              </div>

              {/* Suku Ketiga */}
              <div className="flex items-center gap-1.5" title="Suku Ketiga / Akhir (Last Quarter)">
                <MoonPhaseElement phase="last_quarter" size={13} style={config.moonPhaseStyle || 'colored'} />
                <span className="text-[10px] text-[#334155]">Suku 3</span>
              </div>

              {/* Style Switcher: Gambar Realistik vs Simbol Rasmi vs Astronomi */}
              {onChangeConfig && (
                <div className="flex items-center gap-1.5 pl-2 ml-1 border-l border-[#cbd5e1]">
                  <span className="text-[10px] font-bold text-[#475569] uppercase">Design:</span>
                  <div className="flex items-center bg-white border border-[#cbd5e1] rounded-xs shadow-2xs overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'realistic' })}
                      className={`px-2 py-0.5 text-[10px] font-mono transition-colors flex items-center gap-1 cursor-pointer ${
                        (config.moonPhaseStyle || 'colored') === 'realistic'
                          ? 'bg-[#0f172a] text-white font-bold'
                          : 'text-[#334155] hover:bg-[#f1f5f9]'
                      }`}
                      title="Gambar Realistik Bulan (Tekstur Kawah & 3D)"
                    >
                      <ImageIcon className="w-2.5 h-2.5" />
                      <span>Gambar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'hydrographic' })}
                      className={`px-2 py-0.5 text-[10px] font-mono border-l border-[#cbd5e1] transition-colors flex items-center gap-1 cursor-pointer ${
                        config.moonPhaseStyle === 'hydrographic'
                          ? 'bg-[#0f172a] text-white font-bold'
                          : 'text-[#334155] hover:bg-[#f1f5f9]'
                      }`}
                      title="Simbol Vektor Rasmi JUPEM / Nautika"
                    >
                      <Moon className="w-2.5 h-2.5" />
                      <span>Simbol</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onChangeConfig({ ...config, moonPhaseStyle: 'colored' })}
                      className={`px-2 py-0.5 text-[10px] font-mono border-l border-[#cbd5e1] transition-colors flex items-center gap-1 cursor-pointer ${
                        config.moonPhaseStyle === 'colored'
                          ? 'bg-[#0f172a] text-white font-bold'
                          : 'text-[#334155] hover:bg-[#f1f5f9]'
                      }`}
                      title="Astronomi Berwarna Emas & Perak"
                    >
                      <span className="text-amber-500 font-bold">●</span>
                      <span>Emas</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Button Adjust for Moon Phase Size */}
              {onChangeConfig && (
                <div className="flex items-center gap-1.5 pl-2 ml-1 border-l border-[#cbd5e1]">
                  <span className="text-[10px] font-bold text-[#475569] uppercase">Saiz:</span>
                  <div className="flex items-center bg-white border border-[#cbd5e1] rounded-xs shadow-2xs overflow-hidden">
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
              )}
            </div>
          )}
        </div>

        <TideChartMonth
          data={currentMonth}
          config={config}
          stationName={stationName}
          isDetailed={true}
        />

        {/* Lunar Events for the month */}
        {currentMonth.lunarEvents && currentMonth.lunarEvents.length > 0 && (
          <div className="pt-3 border-t border-[#cbd5e1] flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono flex items-center gap-1.5">
              <span className="text-amber-500 font-bold">●</span> Fasa Bulan {currentMonth.monthFullName}:
            </span>
            <div className="flex flex-wrap gap-2">
              {currentMonth.lunarEvents.map((evt, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedDay(evt.day)}
                  className="px-2.5 py-1 text-xs font-mono rounded-xs border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0f172a] flex items-center gap-2 transition-colors cursor-pointer"
                  title={`Klik untuk lihat hari ${evt.day}`}
                >
                  <MoonPhaseElement
                    phase={evt.phase || 'new'}
                    size={14}
                    style={config.moonPhaseStyle || 'colored'}
                  />
                  <span className="font-bold">
                    {evt.phaseLabel || evt.phase}
                  </span>
                  <span className="text-[#64748b]">
                    (Hari {evt.day}{evt.timeStr ? ` @ ${evt.timeStr}` : ''})
                  </span>
                  {evt.source === 'jupem_csv' && (
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1 rounded-xs">
                      AIMS
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Day Inspector Interactive Slider / Selector */}
      <div className="bg-white p-6 border border-[#cbd5e1] rounded-xs shadow-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#cbd5e1] pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f172a] flex items-center gap-2 font-mono">
            <Calendar className="w-4 h-4 text-[#64748b]" />
            Day & Hour Inspector (24h Station Registry)
          </h3>
          <span className="text-xs text-[#64748b] font-mono">
            Click day index to inspect 24-hr values
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: currentMonth.daysCount }, (_, i) => i + 1).map(day => {
            const hasData = currentMonth.records[day] && currentMonth.records[day]!.hourlyValues.some(p => p.isValid);
            const isSelected = selectedDay === day;

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`w-8 h-8 rounded-xs text-xs font-mono font-bold flex flex-col items-center justify-center transition-all border ${
                  isSelected
                    ? 'bg-[#0f172a] text-white border-[#0f172a]'
                    : hasData
                    ? 'bg-[#f8fafc] text-[#0f172a] hover:bg-[#e2e8f0] border-[#cbd5e1]'
                    : 'bg-[#f1f5f9] text-[#94a3b8] border-[#e2e8f0] opacity-50'
                }`}
              >
                <span>{day}</span>
              </button>
            );
          })}
        </div>

        {selectedDayRecord ? (
          <div className="mt-4 p-4 rounded-xs bg-[#f8fafc] border border-[#cbd5e1] space-y-3">
            <div className="flex flex-wrap items-center justify-between border-b border-[#cbd5e1] pb-2 gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a] flex items-center gap-2 font-mono">
                <Clock className="w-3.5 h-3.5 text-[#64748b]" />
                Date Observation: {selectedDayRecord.dateStr}
              </span>
              <div className="text-xs font-mono space-x-3 text-[#64748b]">
                <span>Min: <strong className="text-[#0f172a]">{selectedDayRecord.minM.toFixed(2)}m</strong></span>
                <span>Max: <strong className="text-[#0f172a]">{selectedDayRecord.maxM.toFixed(2)}m</strong></span>
                <span>Range: <strong className="text-[#0f172a]">{selectedDayRecord.rangeM.toFixed(2)}m</strong></span>
                <span>Mean: <strong className="text-[#0f172a]">{selectedDayRecord.meanM.toFixed(2)}m</strong></span>
              </div>
            </div>

            {/* Hourly 24 Grid in sharp geometric layout */}
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5 text-center text-xs">
              {selectedDayRecord.hourlyValues.map(hPt => (
                <div
                  key={hPt.hour}
                  className={`p-2 rounded-xs border font-mono ${
                    hPt.isValid
                      ? 'bg-white border-[#cbd5e1] text-[#0f172a]'
                      : 'bg-[#f1f5f9] border-[#e2e8f0] text-[#94a3b8]'
                  }`}
                >
                  <div className="text-[9px] text-[#64748b] uppercase tracking-wider font-bold">
                    {String(hPt.hour).padStart(2, '0')}:00
                  </div>
                  <div className="font-bold text-xs mt-0.5">
                    {hPt.isValid ? `${hPt.heightM.toFixed(2)}m` : '—'}
                  </div>
                  <div className="text-[9px] text-[#94a3b8] mt-0.5">
                    {hPt.heightCm}cm
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#64748b] italic font-serif">
            Select a day from the grid above to expand the 24-hour hydrographic reading table.
          </p>
        )}
      </div>
    </div>
  );
};
