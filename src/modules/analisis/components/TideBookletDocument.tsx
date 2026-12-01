import React from 'react';
import { YearDataset } from '../types/tide';
import { MonthlyVariationChart } from './MonthlyVariationChart';

interface TideBookletDocumentProps {
  yearData: YearDataset;
  customStationName?: string;
  onEditStationName?: () => void;
  documentRef?: React.RefObject<HTMLDivElement | null>;
}

function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const TideBookletDocument: React.FC<TideBookletDocumentProps> = ({
  yearData,
  customStationName,
  documentRef
}) => {
  const stationDisplayName = (customStationName || yearData.stationName).trim().toUpperCase();
  const tableStationUpper =
    stationDisplayName === 'PULAU LANGKAWI' ? 'LANGKAWI' : stationDisplayName;
  const tableStationTitle = toTitleCase(tableStationUpper);
  const months = yearData.monthlySummaries;

  return (
    <div
      ref={documentRef}
      id="tide-publication-document"
      className="mx-auto w-full max-w-[900px] shadow-xl relative overflow-hidden font-calibri print:shadow-none print:border-none print:w-full print:max-w-none print:m-0"
      style={{
        minHeight: '1240px',
        backgroundColor: '#ffffff',
        color: '#000000',
        borderColor: '#e2e8f0',
        borderWidth: '1px',
        borderStyle: 'solid'
      }}
    >
      {/* Document Content with clean A4 publication margins */}
      <div
        className="pt-14 pb-16 relative z-10 flex flex-col space-y-16"
        style={{ paddingLeft: `${(30 / 210) * 100}%`, paddingRight: `${(12 / 210) * 100}%` }} /* margin jilidan buku: kiri 30 mm, kanan 12 mm */
      >
        {/* Main Station Header */}
        <div className="text-center">
          <h1
            className="text-2xl sm:text-[30px] font-bold tracking-wide uppercase"
            style={{ color: '#000000' }}
          >
            {stationDisplayName}
          </h1>
        </div>

        {/* SECTION 1: ARAS LAUT TERTINGGI DAN TERENDAH SETIAP BULAN */}
        <section className="space-y-4">
          {/* Unboxed Section Title */}
          <div className="w-full text-center pb-2">
            <h2
              className="text-[15px] sm:text-[16.5px] font-bold leading-tight tracking-wide uppercase"
              style={{ color: '#1a2b44' }}
            >
              ARAS LAUT TERTINGGI DAN TERENDAH SETIAP BULAN
            </h2>
            <p
              className="text-[12px] sm:text-[13px] italic font-normal uppercase tracking-wide leading-tight mt-0.5"
              style={{ color: '#334155' }}
            >
              Monthly Highest And Lowest Sea Level
            </p>
          </div>

          {/* Subheader Metadata */}
          <div
            className="flex items-end justify-between text-[12px] sm:text-[13px]"
            style={{ color: '#000000' }}
          >
            <div className="font-bold uppercase">
              TAHUN/YEAR: <span className="tabular-nums">{yearData.year}</span>
            </div>
            <div className="text-right text-[11px] sm:text-[11.5px] leading-tight">
              <div className="font-bold uppercase tracking-wide">(UNIT DALAM METER)</div>
              <div className="italic font-normal uppercase">(UNIT IN METRES)</div>
            </div>
          </div>

          {/* Table 1: Tertinggi & Terendah */}
          <div
            className="overflow-x-auto"
            style={{
              borderColor: '#000000',
              borderWidth: '1px',
              borderStyle: 'solid'
            }}
          >
            <table className="w-full min-w-[680px] sm:min-w-0 text-center border-collapse text-[11.5px] sm:text-[12.5px] sm:table-fixed">
              <thead>
                <tr
                  className="font-bold"
                  style={{
                    backgroundColor: '#d9e2f3',
                    color: '#000000',
                    borderBottom: '1px solid #000000'
                  }}
                >
                  <th
                    className="py-2 px-2 w-[150px] sm:w-[165px] uppercase text-[11px] sm:text-[12px]"
                    colSpan={2}
                    style={{ borderRight: '1px solid #000000' }}
                  >
                    STESEN/STATION
                  </th>
                  {months.map((m, idx) => (
                    <th
                      key={m.month}
                      className="py-2 px-0.5 font-bold uppercase text-[11px] sm:text-[12px]"
                      style={
                        idx < months.length - 1
                          ? { borderRight: '1px solid #000000' }
                          : undefined
                      }
                    >
                      {m.monthNameMs}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody style={{ color: '#000000' }}>
                {/* Row 1: Highest (Tertinggi) */}
                <tr style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #000000' }}>
                  {/* Station Name cell spanning 2 rows */}
                  <td
                    rowSpan={2}
                    className="py-2.5 px-1.5 font-bold uppercase text-[11px] sm:text-[12px] align-middle leading-snug"
                    style={{
                      backgroundColor: '#d9e2f3',
                      color: '#000000',
                      borderRight: '1px solid #000000'
                    }}
                  >
                    {tableStationUpper}
                  </td>
                  <td
                    className="py-2 px-1.5 font-normal w-[76px]"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#000000',
                      borderRight: '1px solid #000000'
                    }}
                  >
                    Tertinggi
                  </td>
                  {months.map((m, idx) => (
                    <td
                      key={m.month}
                      className="py-2 px-1 tabular-nums font-normal"
                      style={
                        idx < months.length - 1
                          ? { borderRight: '1px solid #000000' }
                          : undefined
                      }
                    >
                      {m.highestM !== null ? m.highestM.toFixed(2) : '-'}
                    </td>
                  ))}
                </tr>

                {/* Row 2: Lowest (Terendah) */}
                <tr style={{ backgroundColor: '#ffffff' }}>
                  <td
                    className="py-2 px-1.5 font-normal"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#000000',
                      borderRight: '1px solid #000000'
                    }}
                  >
                    Terendah
                  </td>
                  {months.map((m, idx) => (
                    <td
                      key={m.month}
                      className="py-2 px-1 tabular-nums font-normal"
                      style={
                        idx < months.length - 1
                          ? { borderRight: '1px solid #000000' }
                          : undefined
                      }
                    >
                      {m.lowestM !== null ? m.lowestM.toFixed(2) : '-'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 2: ARAS LAUT MIN BULANAN DAN TAHUNAN */}
        <section className="space-y-4">
          {/* Unboxed Section Title */}
          <div className="w-full text-center pb-2">
            <h2
              className="text-[15px] sm:text-[16.5px] font-bold leading-tight tracking-wide uppercase"
              style={{ color: '#1a2b44' }}
            >
              ARAS LAUT MIN BULANAN DAN TAHUNAN
            </h2>
            <p
              className="text-[12px] sm:text-[13px] italic font-normal uppercase tracking-wide leading-tight mt-0.5"
              style={{ color: '#334155' }}
            >
              Monthly And Annual Mean Sea Levels
            </p>
          </div>

          {/* Subheader Metadata */}
          <div
            className="flex items-end justify-between text-[12px] sm:text-[13px]"
            style={{ color: '#000000' }}
          >
            <div className="font-bold uppercase">
              TAHUN/YEAR: <span className="tabular-nums">{yearData.year}</span>
            </div>
            <div className="text-right text-[11px] sm:text-[11.5px] leading-tight">
              <div className="font-bold uppercase tracking-wide">(UNIT DALAM METER)</div>
              <div className="italic font-normal uppercase">(UNIT IN METRES)</div>
            </div>
          </div>

          {/* Table 2: Means with MIN column */}
          <div
            className="overflow-x-auto"
            style={{
              borderColor: '#000000',
              borderWidth: '1px',
              borderStyle: 'solid'
            }}
          >
            <table className="w-full min-w-[680px] sm:min-w-0 text-center border-collapse text-[11.5px] sm:text-[12px] sm:table-fixed">
              <thead>
                <tr
                  className="font-bold"
                  style={{
                    backgroundColor: '#d9e2f3',
                    color: '#000000',
                    borderBottom: '1px solid #000000'
                  }}
                >
                  <th
                    className="py-2 px-2 w-[128px] sm:w-[138px] uppercase text-[11px] sm:text-[11.5px]"
                    style={{ borderRight: '1px solid #000000' }}
                  >
                    STESEN/STATION
                  </th>
                  {months.map((m) => (
                    <th
                      key={m.month}
                      className="py-2 px-0.5 font-bold uppercase text-[11px] sm:text-[11.5px]"
                      style={{ borderRight: '1px solid #000000' }}
                    >
                      {m.monthNameMs}
                    </th>
                  ))}
                  <th
                    className="py-2 px-0.5 font-bold uppercase text-[11px] sm:text-[11.5px]"
                    style={{
                      backgroundColor: '#d9e2f3',
                      color: '#000000'
                    }}
                  >
                    MIN
                  </th>
                </tr>
              </thead>
              <tbody style={{ color: '#000000' }}>
                <tr style={{ backgroundColor: '#ffffff' }}>
                  <td
                    className="py-2.5 px-2 font-normal text-[11.5px] sm:text-[12px] text-center"
                    style={{
                      backgroundColor: '#d9e2f3',
                      color: '#000000',
                      borderRight: '1px solid #000000'
                    }}
                  >
                    {tableStationTitle}
                  </td>
                  {months.map((m) => (
                    <td
                      key={m.month}
                      className="py-2.5 px-0.5 tabular-nums font-normal text-[11px] sm:text-[11.5px]"
                      style={{ borderRight: '1px solid #000000' }}
                    >
                      {m.meanM !== null ? (
                        m.isIncomplete ? (
                          `(${m.meanM.toFixed(3)})`
                        ) : (
                          m.meanM.toFixed(3)
                        )
                      ) : (
                        '-'
                      )}
                    </td>
                  ))}
                  {/* MIN column (Annual Mean) */}
                  <td
                    className="py-2.5 px-0.5 tabular-nums font-normal text-[11px] sm:text-[11.5px]"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#000000'
                    }}
                  >
                    {yearData.annualMeanM !== null ? yearData.annualMeanM.toFixed(3) : '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 3: PERUBAHAN-PERUBAHAN ARAS LAUT MIN BULANAN */}
        <section className="space-y-4">
          {/* Unboxed Section Title */}
          <div className="w-full text-center pb-2">
            <h2
              className="text-[15px] sm:text-[16.5px] font-bold leading-tight tracking-wide uppercase"
              style={{ color: '#1a2b44' }}
            >
              PERUBAHAN-PERUBAHAN ARAS LAUT MIN BULANAN
            </h2>
            <p
              className="text-[12px] sm:text-[13px] italic font-normal uppercase tracking-wide leading-tight mt-0.5"
              style={{ color: '#334155' }}
            >
              Monthly Mean Sea Level Variations
            </p>
          </div>

          {/* Subheader Year Centered */}
          <div
            className="text-center font-bold text-[12px] sm:text-[13px] tracking-wide"
            style={{ color: '#1a2b44' }}
          >
            TAHUN / YEAR : <span className="tabular-nums">{yearData.year}</span>
          </div>

          {/* Vector SVG Line Chart */}
          <div className="px-2 pt-3">
            <MonthlyVariationChart
              stationName={tableStationUpper}
              monthlySummaries={months}
              annualMeanM={yearData.annualMeanM}
              year={yearData.year}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
