import React, { useState } from 'react';
import { StationYearData, BookSettings } from '../types/tide.ts';
import { MONTH_ABBR_PDF, MONTH_NAMES_MALAY } from '../utils/shdParser.ts';
import { Activity, ArrowUpCircle, ArrowDownCircle, ShieldCheck } from 'lucide-react';

interface TidalHydrographProps {
  data: StationYearData;
  settings: BookSettings;
}

export const TidalHydrograph: React.FC<TidalHydrographProps> = ({
  data,
  settings,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(6); // June
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [hoveredPoint, setHoveredPoint] = useState<{ hour: number; val: number; isHW: boolean; isLW: boolean } | null>(null);

  const monthRec = data.months[selectedMonth];
  const daysInMonth = new Date(settings.year, selectedMonth, 0).getDate();
  const clampedDay = Math.min(selectedDay, daysInMonth);
  const currentDayRec = monthRec?.days.find((d) => d.day === clampedDay);

  // SVG dimensions for 24-hour day chart
  const width = 800;
  const height = 320;
  const padLeft = 50;
  const padRight = 30;
  const padTop = 30;
  const padBottom = 40;

  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  // Find min and max for scaling
  const validHours = currentDayRec?.hours.filter((v) => v > 0) || [];
  const minVal = validHours.length > 0 ? Math.max(0, Math.min(...validHours) - 30) : 100;
  const maxVal = validHours.length > 0 ? Math.max(...validHours) + 30 : 400;

  const getX = (hour: number) => padLeft + (hour / 23) * chartW;
  const getY = (val: number) => padTop + chartH - ((val - minVal) / (maxVal - minVal)) * chartH;

  // Build SVG path
  let pathD = '';
  if (currentDayRec && validHours.length > 0) {
    currentDayRec.hours.forEach((val, h) => {
      const x = getX(h);
      const y = getY(val);
      if (h === 0) pathD += `M ${x} ${y}`;
      else pathD += ` L ${x} ${y}`;
    });
  }

  // Monthly summary stats
  const mmsl = monthRec?.mmsl;
  const maxDayVal = validHours.length > 0 ? Math.max(...validHours) : 0;
  const minDayVal = validHours.length > 0 ? Math.min(...validHours) : 0;
  const tidalRange = maxDayVal - minDayVal;

  return (
    <div className="space-y-6 max-w-6xl mx-auto my-4">
      {/* Top Annual Hydrographic Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Aras Laut Min Tahunan (YMSL)
            </p>
            <h3 className="text-2xl font-bold text-blue-700 mt-1">
              {data.ymsl !== null ? `${data.ymsl.toFixed(1)} cm` : '---'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Purata 12 bulan ({settings.year})
            </p>
          </div>
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ketinggian Tertinggi (HAT)
            </p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">
              {data.maxHeight ? `${data.maxHeight.value} cm` : '---'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {data.maxHeight ? `${data.maxHeight.date} (Jam ${data.maxHeight.hour}:00)` : ''}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ketinggian Terendah (LAT)
            </p>
            <h3 className="text-2xl font-bold text-teal-600 mt-1">
              {data.minHeight ? `${data.minHeight.value} cm` : '---'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {data.minHeight ? `${data.minHeight.date} (Jam ${data.minHeight.hour}:00)` : ''}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
            <ArrowDownCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Integriti Data SHD
            </p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {((data.validDays / (data.totalDays || 1)) * 100).toFixed(1)}%
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {data.validDays} daripada {data.totalDays} hari sah direkod
            </p>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Hydrograph Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              Keluk Pasang Surut Harian (Tidal Wave Hydrograph)
            </h2>
            <p className="text-xs text-slate-500">
              Analisis osilasi air pasang puncak dan surut mengikut data per jam SHD
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Month select */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-600">Bulan:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                aria-label="Pilih Bulan"
                className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-slate-800 font-medium focus:ring-1 focus:ring-blue-500"
              >
                {MONTH_ABBR_PDF.map((abbr, i) => (
                  <option key={abbr} value={i + 1}>
                    {abbr} ({MONTH_NAMES_MALAY[i]})
                  </option>
                ))}
              </select>
            </div>

            {/* Day select */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-600">Hari:</span>
              <select
                value={clampedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
                aria-label="Pilih Hari"
                className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-slate-800 font-medium focus:ring-1 focus:ring-blue-500"
              >
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Hari {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Chart Info Header */}
        <div className="flex flex-wrap items-center justify-between text-xs py-3 px-2 text-slate-600">
          <div>
            <span className="font-bold text-slate-800">Tarikh: </span>
            {clampedDay} {MONTH_NAMES_MALAY[selectedMonth - 1]} {settings.year}
            {currentDayRec?.mean !== null && (
              <span className="ml-3 font-semibold text-blue-700">
                Min Harian: {currentDayRec?.mean?.toFixed(1)} cm
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              Air Pasang (High Water - Nilai Bergaris)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
              Air Surut (Low Water - Nilai Bergaris)
            </span>
            {mmsl && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-500"></span>
                MMSL ({mmsl.toFixed(1)} cm)
              </span>
            )}
          </div>
        </div>

        {/* SVG Curve */}
        <div className="relative w-full overflow-x-auto bg-slate-50/50 rounded-lg p-2 border border-slate-100">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[650px]">
            {/* Grid Lines */}
            {Array.from({ length: 5 }, (_, i) => {
              const val = minVal + ((maxVal - minVal) / 4) * i;
              const y = getY(val);
              return (
                <g key={i}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray={i === 0 ? undefined : '3,3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif"
                  >
                    {Math.round(val)}
                  </text>
                </g>
              );
            })}

            {/* Hour X-Axis Marks */}
            {Array.from({ length: 24 }, (_, h) => {
              const x = getX(h);
              return (
                <g key={h}>
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={height - padBottom}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={height - padBottom + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif"
                  >
                    {h}
                  </text>
                </g>
              );
            })}

            {/* MMSL dashed line */}
            {mmsl && mmsl >= minVal && mmsl <= maxVal && (
              <line
                x1={padLeft}
                y1={getY(mmsl)}
                x2={width - padRight}
                y2={getY(mmsl)}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="5,5"
              />
            )}

            {/* Tidal Wave Area & Line */}
            {pathD && (
              <>
                <defs>
                  <linearGradient id="tideGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path
                  d={`${pathD} L ${getX(23)} ${height - padBottom} L ${getX(0)} ${height - padBottom} Z`}
                  fill="url(#tideGrad)"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* Points & Extrema Markers */}
            {currentDayRec?.hours.map((val, h) => {
              if (val <= 0) return null;
              const x = getX(h);
              const y = getY(val);
              const isHigh = currentDayRec.isHW[h];
              const isLow = currentDayRec.isLW[h];

              return (
                <g key={h} className="cursor-pointer">
                  {/* Outer glow circle for extrema */}
                  {isHigh && (
                    <circle cx={x} cy={y} r="8" fill="#f43f5e" opacity="0.25" />
                  )}
                  {isLow && (
                    <circle cx={x} cy={y} r="8" fill="#14b8a6" opacity="0.25" />
                  )}

                  {/* Main Point */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHigh || isLow ? 4.5 : 3}
                    fill={isHigh ? '#e11d48' : isLow ? '#0d9488' : '#2563eb'}
                    stroke="white"
                    strokeWidth="1.5"
                    onMouseEnter={() => setHoveredPoint({ hour: h, val, isHW: isHigh, isLW: isLow })}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />

                  {/* Top value tag for extrema */}
                  {(isHigh || isLow) && (
                    <text
                      x={x}
                      y={isHigh ? y - 10 : y + 16}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="bold"
                      fill={isHigh ? '#be123c' : '#0f766e'}
                      fontFamily="'ReportCalibri', Calibri, Carlito, sans-serif"
                    >
                      {val}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hover / Point Details */}
        <div className="mt-4 p-3 bg-slate-50 rounded-lg flex flex-wrap items-center justify-between text-xs text-slate-700">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-800">
              Julat Pasang Surut Harian:
            </span>
            <span className="font-bold text-slate-900">
              {tidalRange > 0 ? `${tidalRange} cm` : 'Tiada Data'}
            </span>
            <span className="text-slate-400">|</span>
            <span>Maks: {maxDayVal} cm</span>
            <span className="text-slate-400">|</span>
            <span>Min: {minDayVal} cm</span>
          </div>

          {hoveredPoint && (
            <div className="font-mono text-blue-800 font-bold bg-blue-100 px-2 py-0.5 rounded">
              Jam {hoveredPoint.hour}:00 ➔ {hoveredPoint.val} cm
              {hoveredPoint.isHW ? ' (Air Pasang)' : hoveredPoint.isLW ? ' (Air Surut)' : ''}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
