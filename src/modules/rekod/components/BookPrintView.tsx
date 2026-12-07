import React from 'react';
import { BookPageTitle } from '../../../components/BookPageTitle.tsx';
import { StationYearData, BookSettings, PdfExportMode } from '../types/tide.ts';
import { MONTH_ABBR_PDF, MONTH_NAMES_ENGLISH } from '../utils/shdParser.ts';
import { Printer, ArrowLeft, BookOpen, FileDown } from 'lucide-react';
import { usePageNumbering, PageNumberControl, PageNumberFooter } from '../../../lib/pageNumbering.tsx';

interface BookPrintViewProps {
  data: StationYearData;
  settings: BookSettings;
  onExit: () => void;
  onPrint: () => void;
  onDownloadPdf?: (mode: PdfExportMode) => void;
  isGeneratingPdf?: boolean;
}

export const BookPrintView: React.FC<BookPrintViewProps> = ({
  data,
  settings,
  onExit,
  onPrint,
  onDownloadPdf,
  isGeneratingPdf = false,
}) => {
  const daysList = Array.from({ length: 31 }, (_, i) => i + 1);
  const pn = usePageNumbering('rekod');
  const PX_PER_MM = 850 / 210;

  return (
    <div className="bg-slate-100 min-h-screen py-4 sm:py-8 text-slate-900">
      {/* Floating Action Bar for Print Preview */}
      <div className="no-print max-w-4xl mx-auto px-4 mb-6">
        <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex flex-wrap items-center justify-between gap-3 border border-slate-700">
          <div className="flex items-center space-x-3">
            <button
              onClick={onExit}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              title="Kembali ke Paparan Utama"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="text-sm font-bold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-400" />
                Pratonton Cetakan Jadual Rasmi (13 Halaman Potret A4)
              </div>
              <p className="text-[11px] text-slate-400">
                12 Jadual Ketinggian Setiap Jam (Jan–Dis) + 1 Jadual Aras Laut Min Harian &amp; Bulanan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <PageNumberControl mod="rekod" className="[&_label]:text-slate-300" />
            {onDownloadPdf && (
              <button
                type="button"
                onClick={() => onDownloadPdf('tables-only')}
                disabled={isGeneratingPdf}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileDown className="w-4 h-4" />
                {isGeneratingPdf ? 'Menjana...' : 'Muat Turun PDF (13 Jadual)'}
              </button>
            )}

            <button
              type="button"
              onClick={onPrint}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Pelayar
            </button>
          </div>
        </div>
      </div>

      {/* 13 Portrait A4 Table Pages Only */}
      <div className="max-w-[850px] mx-auto space-y-10 print:space-y-0 print:max-w-none print:w-full">
        {/* PAGES 1-12: JADUAL KETINGGIAN SETIAP JAM / TABLE OF HOURLY HEIGHTS */}
        {Array.from({ length: 12 }, (_, mIdx) => {
          const monthNum = mIdx + 1;
          const monthRecord = data.months[monthNum];
          const monthEng = MONTH_NAMES_ENGLISH[mIdx];

          return (
            <section
              key={`hourly-${monthNum}`}
              className={`relative bg-white py-8 pl-12 pr-5 sm:pt-10 sm:pb-[160px] sm:pl-[117px] sm:pr-[47px] rounded-xl shadow-md border border-slate-300 min-h-[1120px] flex flex-col justify-between text-black page-break print:shadow-none print:border-none print:m-0 print:p-0 print:w-full ${pn.enabled ? 'print:min-h-[277mm] print:pb-[34mm]' : 'print:min-h-0 print:pb-[24mm]'}`}
            >
              <div className="flex-1 flex flex-col">
                {/* Tajuk halaman gaya HARMONIC ANALYSIS */}
                <BookPageTitle title="TABLE OF HOURLY HEIGHTS" contentTopMm={10.5} />

                {/* Left Station Name & Right Month Year */}
                <div className="flex items-center justify-between font-mono-tide text-xs sm:text-[13px] font-bold uppercase text-black mb-3">
                  <span>{settings.stationName}</span>
                  <span>
                    {monthEng} {settings.year}
                  </span>
                </div>

                {/* Crisp Boxed Table of 24 Hours in Portrait */}
                <table className="flex-1 w-full text-center border-collapse border-2 border-black text-[8px] leading-none font-sans tabular-nums">
                  <thead>
                    <tr className="bg-white font-bold text-black border-b-2 border-black">
                      <th className="py-1 px-0 text-center border border-black w-7 font-bold">
                        DAY
                      </th>
                      {Array.from({ length: 24 }, (_, i) => (
                        <th key={i} className="py-1 px-0 font-bold border border-black">
                          {i}
                        </th>
                      ))}
                      <th className="py-1 px-0 text-center font-bold border border-black w-11">
                        MEAN
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthRecord?.days.map((dayRec) => (
                      <tr key={dayRec.day} className="bg-white">
                        <td className="py-[3px] px-0 text-center font-bold text-black border border-black">
                          {dayRec.day}
                        </td>

                        {dayRec.hours.map((val, hIdx) => {
                          const isExtrema = dayRec.isHW[hIdx] || dayRec.isLW[hIdx];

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
                            >
                              {val}
                            </td>
                          );
                        })}

                        <td className="py-[3px] px-0 text-center font-bold text-black border border-black">
                          {dayRec.mean !== null ? dayRec.mean.toFixed(1) : <span className="font-normal text-slate-400">-</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Centered MMSL Summary Box & Monospace Footnotes */}
                <div className="mt-4 space-y-3">
                  <div className="py-1.5 px-3 bg-slate-50 border border-slate-300 text-center font-bold text-[10px] sm:text-[11px] text-black">
                    Monthly Mean Sea Level ={' '}
                    {monthRecord?.mmsl !== null
                      ? `${monthRecord.mmsl.toFixed(2)} ${settings.unit}`
                      : '---'}
                  </div>

                  <div className="font-mono-tide text-[8.5px] text-slate-600 space-y-0.5 leading-relaxed pt-1">
                    <div>NOTE: All values are in centimeters above Zero of Tide Gauge</div>
                    <div>Underlined values denote High water or Low water</div>
                  </div>
                </div>
              </div>
              {pn.enabled && <PageNumberFooter n={pn.start + mIdx} pxPerMm={PX_PER_MM} />}
            </section>
          );
        })}

        {/* PAGE 13: ARAS LAUT MIN HARIAN DAN BULANAN / DAILY AND MONTHLY MEAN SEA LEVELS */}
        <section
          key="daily-monthly-mean"
          className={`relative bg-white py-8 pl-12 pr-5 sm:pt-10 sm:pb-[160px] sm:pl-[117px] sm:pr-[47px] rounded-xl shadow-md border border-slate-300 min-h-[1120px] flex flex-col justify-between text-black page-break print:shadow-none print:border-none print:m-0 print:p-0 print:w-full ${pn.enabled ? 'print:min-h-[277mm] print:pb-[34mm]' : 'print:min-h-0 print:pb-[24mm]'}`}
        >
          <div>
            {/* Tajuk halaman gaya HARMONIC ANALYSIS */}
            <BookPageTitle title="DAILY AND MONTHLY MEAN SEA LEVELS" contentTopMm={10.5} />

            {/* Left Station Name & Right Year */}
            <div className="flex items-center justify-between font-mono-tide text-xs sm:text-[13px] font-bold uppercase text-black mb-3">
              <span>{settings.stationName}</span>
              <span>{settings.year}</span>
            </div>

            {/* Boxed Grid Table with Pure White Cells & Crisp Black Borders */}
            <table className="w-full text-center border-collapse border-2 border-black text-[9.5px] font-sans tabular-nums">
              <thead>
                <tr className="bg-white font-bold text-black border-b-2 border-black">
                  <th className="py-1.5 px-1 text-center font-bold border border-black w-11">
                    DAY
                  </th>
                  {MONTH_ABBR_PDF.map((m) => (
                    <th key={m} className="py-1.5 px-1 font-bold border border-black text-black">
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {daysList.map((dayNum) => (
                  <tr key={dayNum} className="bg-white">
                    <td className="py-1 px-1 text-center font-bold text-black border border-black">
                      {dayNum}
                    </td>
                    {MONTH_ABBR_PDF.map((_, mIdx) => {
                      const monthNum = mIdx + 1;
                      const daysInMonth = new Date(settings.year, monthNum, 0).getDate();
                      if (dayNum > daysInMonth) {
                        return (
                          <td key={monthNum} className="py-1 px-1 border border-black bg-white" />
                        );
                      }

                      const dayRec = data.months[monthNum]?.days.find((d) => d.day === dayNum);
                      if (!dayRec || !dayRec.isValid || dayRec.mean === null) {
                        return (
                          <td key={monthNum} className="py-1 px-1 border border-black bg-white text-slate-400 font-normal">
                            -
                          </td>
                        );
                      }

                      return (
                        <td
                          key={monthNum}
                          className="py-1 px-1 border border-black text-black font-normal"
                        >
                          {dayRec.mean.toFixed(1)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-white font-bold text-black border-t-2 border-black">
                  <td className="py-1.5 px-1 text-center border border-black font-bold">
                    MMSL
                  </td>
                  {MONTH_ABBR_PDF.map((_, mIdx) => {
                    const mNum = mIdx + 1;
                    const mRec = data.months[mNum];
                    if (!mRec || mRec.mmsl === null) {
                      return <td key={mNum} className="py-1.5 px-1 border border-black font-normal text-slate-400">-</td>;
                    }
                    const daysInMonth = new Date(settings.year, mNum, 0).getDate();
                    const isPartial = mRec.validDaysCount < daysInMonth;
                    return (
                      <td
                        key={mNum}
                        className="py-1.5 px-1 border border-black text-black font-bold"
                      >
                        {isPartial ? `(${mRec.mmsl.toFixed(1)})` : mRec.mmsl.toFixed(1)}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>

            {/* Bottom YMSL Box flush below MMSL matching exact reference */}
            <div className="py-5 px-6 bg-slate-50 border-2 border-t-0 border-black flex items-baseline justify-center gap-2.5">
              <span className="font-mono-tide text-xs sm:text-[13px] text-slate-700">
                Yearly Mean Sea Level (YMSL)
              </span>
              <span className="font-sans text-base sm:text-[17px] font-extrabold text-black tracking-tight">
                {data.ymsl !== null ? `${data.ymsl.toFixed(1)} ${settings.unit}` : '---'}
              </span>
            </div>
          </div>
          {pn.enabled && <PageNumberFooter n={pn.start + 12} pxPerMm={PX_PER_MM} />}
        </section>
      </div>
    </div>
  );
};
