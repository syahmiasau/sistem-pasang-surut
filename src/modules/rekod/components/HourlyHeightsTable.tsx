import React, { useState } from 'react';
import { BookPageTitle } from '../../../components/BookPageTitle.tsx';
import { StationYearData, BookSettings } from '../types/tide.ts';
import { MONTH_ABBR_PDF, MONTH_NAMES_MALAY, MONTH_NAMES_ENGLISH } from '../utils/shdParser.ts';
import { ChevronLeft, ChevronRight, Calendar, Maximize2, Minimize2 } from 'lucide-react';
import { TableZoomControl, tableZoomStyle } from './TableZoomControl.tsx';

interface HourlyHeightsTableProps {
  data: StationYearData;
  settings: BookSettings;
  selectedMonth?: number;
  onMonthChange?: (month: number) => void;
  /** Saiz jadual di skrin (1 = 100%) */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

export const HourlyHeightsTable: React.FC<HourlyHeightsTableProps> = ({
  data,
  settings,
  selectedMonth: controlledMonth,
  onMonthChange,
  zoom = 1,
  onZoomChange,
}) => {
  const [internalMonth, setInternalMonth] = useState<number>(1);
  const currentMonth = controlledMonth !== undefined ? controlledMonth : internalMonth;
  const [isPortraitFrame, setIsPortraitFrame] = useState<boolean>(true);

  const handleSelectMonth = (m: number) => {
    if (onMonthChange) {
      onMonthChange(m);
    } else {
      setInternalMonth(m);
    }
  };

  const monthRecord = data.months[currentMonth];
  const monthAbbr = MONTH_ABBR_PDF[currentMonth - 1];
  const monthEng = MONTH_NAMES_ENGLISH[currentMonth - 1];

  return (
    <div className="space-y-4">
      {/* Month Selector Bar & Orientation Controls */}
      <div className="no-print bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Pilih Bulan:
          </span>
        </div>

        {/* Month Buttons */}
        <div className="flex items-center space-x-1 overflow-x-auto py-1">
          {MONTH_ABBR_PDF.map((abbr, idx) => {
            const mNum = idx + 1;
            const isSelected = mNum === currentMonth;
            const hasData = (data.months[mNum]?.validDaysCount || 0) > 0;

            return (
              <button
                key={abbr}
                onClick={() => handleSelectMonth(mNum)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : hasData
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                }`}
                title={`${MONTH_NAMES_MALAY[idx]} ${settings.year} (${data.months[mNum]?.validDaysCount || 0} hari sah)`}
              >
                {abbr}
              </button>
            );
          })}
        </div>

        {/* Prev / Next & Mode Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {onZoomChange && <TableZoomControl zoom={zoom} onZoomChange={onZoomChange} />}
          <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              onClick={() => handleSelectMonth(currentMonth > 1 ? currentMonth - 1 : 12)}
              className="p-1 rounded hover:bg-white text-slate-600 transition cursor-pointer"
              title="Bulan sebelumnya"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-800 min-w-[72px] text-center">
              {monthAbbr} {settings.year}
            </span>
            <button
              onClick={() => handleSelectMonth(currentMonth < 12 ? currentMonth + 1 : 1)}
              className="p-1 rounded hover:bg-white text-slate-600 transition cursor-pointer"
              title="Bulan seterusnya"
              aria-label="Bulan seterusnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setIsPortraitFrame(!isPortraitFrame)}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium border border-slate-200 transition flex items-center gap-1 cursor-pointer"
            title={isPortraitFrame ? 'Tukar ke Skrin Lebar' : 'Tukar ke Format Lembaran Potret A4'}
          >
            {isPortraitFrame ? (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">Skrin Lebar</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">Format Potret A4</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Portrait Document Outer Wrapper matching exact reference layout */}
      <div className="flex justify-center">
        <div
          style={tableZoomStyle(zoom)}
          className={`table-zoom-frame bg-white shadow-lg border border-slate-300 transition-all text-black ${
            isPortraitFrame
              ? 'w-full max-w-[820px] py-8 pl-12 pr-5 sm:py-10 sm:pl-[117px] sm:pr-[47px] min-h-[1120px] flex flex-col print:p-0 print:shadow-none print:border-none'
              : 'w-full p-4 sm:p-6 md:p-8'
          }`}
        >
          {/* Tajuk halaman gaya HARMONIC ANALYSIS */}
          <BookPageTitle title="TABLE OF HOURLY HEIGHTS" contentTopMm={10.5} />

          {/* Left Station Name & Right Full Month Year */}
          <div className="flex items-center justify-between font-mono-tide text-xs sm:text-[13px] font-bold uppercase text-black mb-3">
            <span>{settings.stationName}</span>
            <span>{monthEng} {settings.year}</span>
          </div>

          {/* Crisp Black Boxed Grid Table */}
          <div className="overflow-x-auto flex-1 flex flex-col">
            <table className="flex-1 w-full text-center border-collapse border-2 border-black text-[9.5px] sm:text-[10px] leading-none select-text font-sans tabular-nums">
              <thead>
                <tr className="bg-white font-bold text-black border-b-2 border-black">
                  <th className="py-1 px-0 text-center border border-black w-8 font-bold">
                    DAY
                  </th>
                  {Array.from({ length: 24 }, (_, i) => (
                    <th
                      key={i}
                      className="py-1 px-0 font-bold border border-black min-w-[18px]"
                    >
                      {i}
                    </th>
                  ))}
                  <th className="py-1 px-0 text-center font-bold border border-black w-12">
                    MEAN
                  </th>
                </tr>
              </thead>
              <tbody>
                {monthRecord?.days.map((dayRec) => {
                  const isAllZeros = dayRec.hours.every((v) => v === 0);

                  return (
                    <tr key={dayRec.day} className="bg-white hover:bg-slate-50/70">
                      {/* Bold DAY Cell */}
                      <td className="py-[3px] px-0 text-center font-bold text-black border border-black">
                        {dayRec.day}
                      </td>

                      {/* Hourly Cells (0 to 23) */}
                      {dayRec.hours.map((val, hIdx) => {
                        const isHigh = dayRec.isHW[hIdx];
                        const isLow = dayRec.isLW[hIdx];
                        const isExtrema = isHigh || isLow;

                        if (val === 0 && isAllZeros) {
                          return (
                            <td
                              key={hIdx}
                              className="py-[3px] px-0 text-slate-400 border border-black font-normal"
                            >
                              -
                            </td>
                          );
                        }

                        if (val === 0) {
                          return (
                            <td
                              key={hIdx}
                              className="py-[3px] px-0 text-slate-400 border border-black font-normal"
                            >
                              -
                            </td>
                          );
                        }

                        return (
                          <td
                            key={hIdx}
                            className={`py-[3px] px-0 border border-black text-black ${
                              isExtrema ? 'tide-extrema font-bold' : 'font-normal'
                            }`}
                            title={
                              isHigh
                                ? `Hari ${dayRec.day}, Jam ${hIdx}:00 - Air Pasang (HW): ${val} cm`
                                : isLow
                                ? `Hari ${dayRec.day}, Jam ${hIdx}:00 - Air Surut (LW): ${val} cm`
                                : `Hari ${dayRec.day}, Jam ${hIdx}:00: ${val} cm`
                            }
                          >
                            {val}
                          </td>
                        );
                      })}

                      {/* Bold Daily Mean Cell */}
                      <td className="py-[3px] px-0.5 text-center font-bold text-black border border-black">
                        {dayRec.mean !== null ? dayRec.mean.toFixed(1) : <span className="font-normal text-slate-400">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Centered MMSL Summary Box & Monospace Footnotes matching exact reference */}
          <div className="mt-4 space-y-3">
            <div className="py-1.5 px-3 bg-slate-50 border border-slate-300 text-center font-bold text-[10px] sm:text-[11px] text-black">
              Monthly Mean Sea Level ={' '}
              {monthRecord?.mmsl !== null ? `${monthRecord.mmsl.toFixed(2)} ${settings.unit}` : '---'}
            </div>

            <div className="font-mono-tide text-[8.5px] sm:text-[9px] text-slate-600 space-y-0.5 leading-relaxed pt-1">
              <div>NOTE: All values are in centimeters above Zero of Tide Gauge</div>
              <div>Underlined values denote High water or Low water</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
