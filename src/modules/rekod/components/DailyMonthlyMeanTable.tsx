import React from 'react';
import { BookPageTitle } from '../../../components/BookPageTitle.tsx';
import { StationYearData, BookSettings } from '../types/tide.ts';
import { MONTH_ABBR_PDF, MONTH_NAMES_MALAY } from '../utils/shdParser.ts';
import { TableZoomControl, tableZoomStyle } from './TableZoomControl.tsx';

interface DailyMonthlyMeanTableProps {
  data: StationYearData;
  settings: BookSettings;
  /** Saiz jadual di skrin (1 = 100%) */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

export const DailyMonthlyMeanTable: React.FC<DailyMonthlyMeanTableProps> = ({
  data,
  settings,
  zoom = 1,
  onZoomChange,
}) => {
  const daysList = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      {onZoomChange && (
        <div className="no-print bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Saiz Jadual</span>
          <TableZoomControl zoom={zoom} onZoomChange={onZoomChange} />
        </div>
      )}
    <div className="flex justify-center my-4">
      {/* Portrait Document Outer Wrapper matching exact reference layout */}
      <div style={tableZoomStyle(zoom)} className="table-zoom-frame w-full max-w-[820px] bg-white shadow-lg border border-slate-300 py-8 pl-12 pr-5 sm:py-10 sm:pl-[117px] sm:pr-[47px] min-h-[1120px] text-black print:p-0 print:shadow-none print:border-none">
        {/* Tajuk halaman gaya HARMONIC ANALYSIS */}
        <BookPageTitle title="DAILY AND MONTHLY MEAN SEA LEVELS" contentTopMm={10.5} />

        {/* Left Station Name & Right Year */}
        <div className="flex items-center justify-between font-mono-tide text-xs sm:text-[13px] font-bold uppercase text-black mb-3">
          <span>{settings.stationName}</span>
          <span>{settings.year}</span>
        </div>

        {/* Boxed Grid Table with Pure White Cells & Crisp Black Borders */}
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse border-2 border-black text-[10px] sm:text-[11px] font-sans tabular-nums">
            <thead>
              <tr className="bg-white font-bold text-black border-b-2 border-black">
                <th className="py-1.5 px-1 text-center font-bold border border-black w-11">
                  DAY
                </th>
                {MONTH_ABBR_PDF.map((m, idx) => (
                  <th
                    key={m}
                    className="py-1.5 px-1 font-bold border border-black text-black"
                    title={MONTH_NAMES_MALAY[idx]}
                  >
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daysList.map((dayNum) => (
                <tr key={dayNum} className="bg-white hover:bg-slate-50/70">
                  {/* Bold DAY Column */}
                  <td className="py-1 px-1 text-center font-bold text-black border border-black">
                    {dayNum}
                  </td>

                  {/* Month Columns (JAN - DEC): Clean blank cells for invalid/non-existent days */}
                  {MONTH_ABBR_PDF.map((_, mIdx) => {
                    const monthNum = mIdx + 1;
                    const daysInMonth = new Date(settings.year, monthNum, 0).getDate();

                    if (dayNum > daysInMonth) {
                      return (
                        <td
                          key={monthNum}
                          className="py-1 px-1 border border-black bg-white"
                        />
                      );
                    }

                    const monthData = data.months[monthNum];
                    const dayRec = monthData?.days.find((d) => d.day === dayNum);

                    if (!dayRec || !dayRec.isValid || dayRec.mean === null) {
                      return (
                        <td
                          key={monthNum}
                          className="py-1 px-1 border border-black bg-white text-slate-400 font-normal"
                        >
                          -
                        </td>
                      );
                    }

                    return (
                      <td
                        key={monthNum}
                        className="py-1 px-1 text-black font-normal border border-black"
                        title={`${dayNum} ${MONTH_NAMES_MALAY[mIdx]}: Min ${dayRec.mean.toFixed(1)} ${settings.unit}`}
                      >
                        {dayRec.mean.toFixed(1)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>

            {/* Bold MMSL Footer Row */}
            <tfoot>
              <tr className="bg-white font-bold text-black border-t-2 border-black">
                <td className="py-1.5 px-1 text-center border border-black font-bold">
                  MMSL
                </td>
                {MONTH_ABBR_PDF.map((_, mIdx) => {
                  const monthNum = mIdx + 1;
                  const mRec = data.months[monthNum];

                  if (!mRec || mRec.mmsl === null) {
                    return (
                      <td
                        key={monthNum}
                        className="py-1.5 px-1 border border-black font-normal text-slate-400"
                      >
                        -
                      </td>
                    );
                  }

                  const daysInMonth = new Date(settings.year, monthNum, 0).getDate();
                  const isPartial = mRec.validDaysCount < daysInMonth;
                  const displayVal = isPartial
                    ? `(${mRec.mmsl.toFixed(1)})`
                    : mRec.mmsl.toFixed(1);

                  return (
                    <td
                      key={monthNum}
                      className="py-1.5 px-1 text-black font-bold border border-black"
                      title={`Aras Laut Min Bulanan ${MONTH_NAMES_MALAY[mIdx]}: ${displayVal} ${settings.unit}`}
                    >
                      {displayVal}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Bottom YMSL Box matching exact reference */}
        <div className="py-5 px-6 bg-slate-50 border-2 border-t-0 border-black flex items-baseline justify-center gap-2.5">
          <span className="font-mono-tide text-xs sm:text-[13px] text-slate-700">
            Yearly Mean Sea Level (YMSL)
          </span>
          <span className="font-sans text-base sm:text-[17px] font-extrabold text-black tracking-tight">
            {data.ymsl !== null ? `${data.ymsl.toFixed(1)} ${settings.unit}` : '---'}
          </span>
        </div>
      </div>
    </div>
    </div>
  );
};
