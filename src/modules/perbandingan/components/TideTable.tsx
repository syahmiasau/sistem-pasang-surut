import React, { useRef } from 'react';
import { TidePoint, Language, TRANSLATIONS } from '../types';

interface TideTableProps {
  points: TidePoint[];
  lang: Language;
  onPointsUpdated: (updated: TidePoint[], actionName: string, details: string) => void;
  selectedMonth: number;
  selectedYear?: number | 'ALL';
}

export default function TideTable({ points, lang, onPointsUpdated, selectedMonth, selectedYear = 2026 }: TideTableProps) {
  const t = TRANSLATIONS[lang];
  const isMs = lang === 'ms';
  const gridRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Detect available years in points
  const yearsInPoints = React.useMemo(() => {
    const set = new Set<number>();
    points.forEach(p => {
      if (p.y) set.add(p.y);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [points]);

  const [tableYear, setTableYear] = React.useState<number>(() => {
    if (typeof selectedYear === 'number') return selectedYear;
    return yearsInPoints[0] || 2026;
  });

  React.useEffect(() => {
    if (typeof selectedYear === 'number') {
      setTableYear(selectedYear);
    } else if (yearsInPoints.length > 0 && !yearsInPoints.includes(tableYear)) {
      setTableYear(yearsInPoints[0]);
    }
  }, [selectedYear, yearsInPoints]);

  // Group tide points by day for the specific year and month
  const days: { [day: number]: TidePoint[] } = {};
  points.forEach(p => {
    if (p.m === selectedMonth && (p.y === tableYear || yearsInPoints.length <= 1)) {
      if (!days[p.d]) days[p.d] = [];
      days[p.d].push(p);
    }
  });

  const sortedDays = Object.keys(days).map(Number).sort((a, b) => a - b);

  const handleCellChange = (dayNum: number, hour: number, valStr: string) => {
    const trimmed = valStr.trim();
    let cleanVal: number | null = null;
    
    if (trimmed !== "") {
      const rawVal = parseInt(trimmed);
      cleanVal = isNaN(rawVal) ? null : Math.max(-100, Math.min(500, rawVal));
    }

    // Find the actual point index in the main array
    const mainIdx = points.findIndex(p => 
      p.m === selectedMonth && 
      p.d === dayNum && 
      p.h === hour && 
      (p.y === tableYear || yearsInPoints.length <= 1)
    );
    if (mainIdx !== -1) {
      const updatedPoints = [...points];
      updatedPoints[mainIdx] = {
        ...updatedPoints[mainIdx],
        val: cleanVal
      };

      const displayVal = cleanVal !== null ? `${cleanVal} cm` : "N/A";
      onPointsUpdated(updatedPoints, "Suntik Jadual", `Ubah nilai Tahun ${tableYear} Bulan ${selectedMonth} Hari ${dayNum} Jam ${String(hour).padStart(2, '0')}:00 kepada ${displayVal}`);
    }
  };

  // Keyboard Arrow Navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, dayNum: number, hour: number) => {
    let targetDay = dayNum;
    let targetHour = hour;

    if (e.key === 'ArrowUp') {
      targetDay = Math.max(1, dayNum - 1);
    } else if (e.key === 'ArrowDown') {
      targetDay = Math.min(sortedDays.length, dayNum + 1);
    } else if (e.key === 'ArrowLeft') {
      if (hour === 0) {
        if (dayNum > 1) {
          targetDay = dayNum - 1;
          targetHour = 23;
        }
      } else {
        targetHour = hour - 1;
      }
    } else if (e.key === 'ArrowRight') {
      if (hour === 23) {
        if (dayNum < sortedDays.length) {
          targetDay = dayNum + 1;
          targetHour = 0;
        }
      } else {
        targetHour = hour + 1;
      }
    } else {
      return; // Do nothing for other keys
    }

    e.preventDefault();
    const targetKey = `${targetDay}-${targetHour}`;
    const targetInput = gridRefs.current[targetKey];
    if (targetInput) {
      targetInput.focus();
      targetInput.select();
    }
  };

  if (sortedDays.length === 0) {
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500 font-mono text-xs">
        Pilih bulan spesifik di bahagian atas untuk memaparkan lembaran jadual suntingan manual.
      </div>
    );
  }

  return (
    <div className="w-full bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col text-slate-700">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
        <span className="font-sans font-semibold text-slate-800 tracking-wide text-base">
          {t.manualEditTable}
        </span>
        {yearsInPoints.length > 1 && (
          <div className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 text-xs font-mono">
            <span className="text-slate-500 font-bold">Tahun:</span>
            {yearsInPoints.map(yr => (
              <button
                key={`tbl-yr-${yr}`}
                onClick={() => setTableYear(yr)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition cursor-pointer ${
                  tableYear === yr ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        )}
        <span className="text-slate-400 text-xs font-mono ml-auto font-medium hidden md:inline">
          *Guna kekunci anak panah (↑ ↓ ← →) untuk navigasi sel dengan pantas
        </span>
      </div>

      {/* Grid Container */}
      <div className="w-full overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-left min-w-[1200px]">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-mono font-bold text-slate-600">
              <th className="py-2.5 px-2 text-center border-r border-slate-200 sticky left-0 bg-slate-100 z-10 w-12 text-slate-700">Hari</th>
              {Array.from({ length: 24 }).map((_, h) => (
                <th key={`th-h-${h}`} className="py-2.5 text-center border-r border-slate-200/80 w-11">
                  {String(h).padStart(2, '0')}
                </th>
              ))}
              <th className="py-2.5 px-2 text-center border-r border-slate-200 bg-slate-100/60 w-16">Jumlah</th>
              <th className="py-2.5 px-2 text-center bg-slate-100/60 w-18">Purata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs font-mono text-slate-700">
            {sortedDays.map((dayNum) => {
              const dayPoints = days[dayNum].sort((a, b) => a.h - b.h);
              
              // Pad values to ensure 24 length
              const readings = Array(24).fill(null);
              const preds: (number | null)[] = Array(24).fill(null);
              const anomalies = Array(24).fill(undefined);
              
              dayPoints.forEach(p => {
                if (p.h >= 0 && p.h < 24) {
                  readings[p.h] = p.val;
                  preds[p.h] = p.predVal;
                  anomalies[p.h] = p.anomaly;
                }
              });

              const validReadings = readings.filter(v => v !== null) as number[];
              const sum = validReadings.reduce((a, b) => a + b, 0);
              const avg = validReadings.length > 0 ? sum / validReadings.length : 0;

              return (
                <tr key={`tr-day-${dayNum}`} className="hover:bg-slate-50/50 transition">
                  {/* Day Number Column (sticky left) */}
                  <td className="py-1 px-1 text-center font-bold text-blue-600 bg-slate-100 border-r border-slate-200 sticky left-0 z-10">
                    {dayNum}
                  </td>

                  {/* 24 Hour Input Cells */}
                  {readings.map((val, hour) => {
                    const cellAnomaly = anomalies[hour];
                    const predVal = preds[hour];
                    
                    // Choose cell color matching anomaly severities
                    let cellBg = "bg-transparent";
                    let textClass = "text-slate-800";
                    let tooltipMsg = val !== null 
                      ? (predVal !== null ? `Ramalan: ${predVal} cm • Beza: ${val - predVal} cm` : `Cerapan: ${val} cm (Tiada Ramalan)`)
                      : (predVal !== null ? `Ramalan: ${predVal} cm (Tiada Cerapan)` : `Tiada Data`);

                    if (val === null || cellAnomaly === 'missing') {
                      cellBg = "bg-purple-50/60";
                      textClass = "text-purple-600 font-bold placeholder:text-purple-400 italic";
                    } else if (cellAnomaly === 'spike') {
                      cellBg = "bg-rose-50";
                      textClass = "text-rose-600 font-bold border-rose-200";
                    } else if (cellAnomaly === 'flatline') {
                      cellBg = "bg-amber-50";
                      textClass = "text-amber-600 font-bold border-amber-200";
                    } else if (cellAnomaly === 'outOfBounds') {
                      cellBg = "bg-red-50";
                      textClass = "text-red-600 font-extrabold border-red-200 animate-pulse";
                    } else if (cellAnomaly === 'deviation') {
                      cellBg = "bg-indigo-50";
                      textClass = "text-indigo-600 border-indigo-200";
                    }

                    return (
                      <td 
                        key={`cell-${dayNum}-${hour}`} 
                        className={`p-0.5 border-r border-slate-200/60 ${cellBg}`}
                        title={tooltipMsg}
                      >
                        <input
                          ref={(el) => { gridRefs.current[`${dayNum}-${hour}`] = el; }}
                          type="text"
                          value={val !== null ? val : ""}
                          placeholder={val === null ? "—" : ""}
                          onChange={(e) => handleCellChange(dayNum, hour, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, dayNum, hour)}
                          className={`w-full h-7 bg-transparent border-none text-center focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-blue-50/50 rounded transition ${textClass}`}
                        />
                      </td>
                    );
                  })}

                  {/* Daily Calculations Sum and Average */}
                  <td className="py-1.5 px-1 text-center border-r border-slate-200 text-slate-500 font-bold bg-slate-50/80">
                    {sum}
                  </td>
                  <td className="py-1.5 px-1 text-center text-blue-600 font-bold bg-slate-50/80">
                    {avg.toFixed(3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend & Guide Table */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <h4 className="text-xs font-sans font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
          {isMs ? "Panduan Kod Warna & Tindakan Pembetulan Manual" : "Color Coding Guide & Manual Correction Actions"}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Spike Row */}
          <div className="border border-rose-100 bg-rose-50/30 rounded-lg p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-200 text-rose-700 font-mono text-[10px] font-bold">
                  SPIKE
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {isMs ? "Lonjakan Aras" : "Level Spike"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal">
                {isMs 
                  ? "Ralat elektrikal atau ombak ekstrem di mana aras berubah > 50 cm dalam masa sejam." 
                  : "Electrical noise or extreme waves causing sudden water level changes > 50 cm within an hour."}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-rose-100/60 text-[10px] text-slate-500 italic leading-snug">
              <strong className="text-rose-700 not-italic font-bold">{isMs ? "Tindakan: " : "Action: "}</strong>
              {isMs 
                ? "Gunakan fungsi 'Ratakan Lonjakan' atau taip nilai purata di sel merah jambu." 
                : "Use 'Smooth Spikes' or manually type an average value in the pink cell."}
            </div>
          </div>

          {/* Stuck Row */}
          <div className="border border-amber-100 bg-amber-50/30 rounded-lg p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-200 text-amber-700 font-mono text-[10px] font-bold">
                  STUCK
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {isMs ? "Sensor Pegun" : "Flatline / Stuck"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal">
                {isMs 
                  ? "Sensor rosak/tersumbat menyebabkan nilai bacaan terapung statik selama ≥ 4 jam." 
                  : "Blocked sensor tube or system crash causing frozen readings for 4 or more consecutive hours."}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-amber-100/60 text-[10px] text-slate-500 italic leading-snug">
              <strong className="text-amber-700 not-italic font-bold">{isMs ? "Tindakan: " : "Action: "}</strong>
              {isMs 
                ? "Gunakan butang 'Interpolasi Garis Lurus' untuk menjana tren menaik/menurun." 
                : "Use 'Linear Interpolation' to generate a natural rising/falling wave trend."}
            </div>
          </div>

          {/* Limit Row */}
          <div className="border border-red-100 bg-red-50/30 rounded-lg p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded bg-red-100 border border-red-200 text-red-700 font-mono text-[10px] font-bold animate-pulse">
                  LIMIT
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {isMs ? "Luar Had Selamat" : "Out of Bounds"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal">
                {isMs 
                  ? "Nilai tidak masuk akal (negatif di bawah Chart Datum atau terlalu tinggi melepasi had)." 
                  : "Physically impossible values (negative values below Chart Datum or exceeding high-tide ceiling)."}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-red-100/60 text-[10px] text-slate-500 italic leading-snug">
              <strong className="text-red-700 not-italic font-bold">{isMs ? "Tindakan: " : "Action: "}</strong>
              {isMs 
                ? "Gunakan pintasan 'Ikut Pasang Ramalan' atau betulkan terus ke aras sihat stesen." 
                : "Use 'Snap to Prediction' or manually rectify to a safe, healthy station level."}
            </div>
          </div>

          {/* Deviation Row */}
          <div className="border border-indigo-100 bg-indigo-50/30 rounded-lg p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded bg-indigo-100 border border-indigo-200 text-indigo-700 font-mono text-[10px] font-bold">
                  DEVIATION
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {isMs ? "Sisihan Cuaca" : "Meteorological Dev"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal">
                {isMs 
                  ? "Beza antara cerapan dan ramalan astronomi > 80 cm akibat limpahan ribut / monsun." 
                  : "Tide height deviates from astronomical prediction by > 80 cm due to storm surge or monsoon."}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-indigo-100/60 text-[10px] text-slate-500 italic leading-snug">
              <strong className="text-indigo-700 not-italic font-bold">{isMs ? "Tindakan: " : "Action: "}</strong>
              {isMs 
                ? "Dikekalkan jika gelombang natural. Jika ralat instrumen, tambah/tolak 'Offset Ramalan'." 
                : "Retain if wave shape is natural. If system-wide drift, apply a custom correction offset."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
