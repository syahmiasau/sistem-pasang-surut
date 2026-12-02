/**
 * Tajuk halaman buku seragam — gaya "HARMONIC ANALYSIS".
 *
 * Geometri (A4, mm dari tepi atas halaman), sama dengan tajuk PDF jsPDF:
 *  - tajuk Calibri tebal 20.16 pt (7.11 mm), garis dasar pada 21 mm
 *  - garis tebal 0.8 mm berpusat pada 27 mm
 *  - garis nipis 0.2 mm berpusat pada 28.2 mm
 *
 * `contentTopMm` = jarak (mm) dari tepi atas halaman ke permulaan kandungan
 * tempat komponen ini diletakkan, supaya tajuk jatuh pada kedudukan yang sama
 * pada setiap halaman.
 * `pxPerMm` — beri nilai apabila halaman dilukis pada lebar piksel tetap
 * (cth. 900 px = 210 mm untuk PDF html2canvas); jika tiada, unit CSS `mm` digunakan.
 */
import React from 'react';

const FONT_MM = (20.16 * 25.4) / 72; // 7.112 mm
const ASCENT = 0.75; // Calibri
const TITLE_TOP_MM = 21 - ASCENT * FONT_MM; // ~15.67 mm

interface BookPageTitleProps {
  title: string;
  contentTopMm?: number;
  pxPerMm?: number;
  /** Ruang selepas garis nipis sebelum kandungan seterusnya (mm) */
  gapAfterMm?: number;
  className?: string;
}

export function BookPageTitle({
  title,
  contentTopMm = 0,
  pxPerMm,
  gapAfterMm = 3,
  className = '',
}: BookPageTitleProps) {
  const u = (mm: number) => (pxPerMm ? `${(mm * pxPerMm).toFixed(2)}px` : `${mm.toFixed(2)}mm`);
  return (
    <div
      className={`book-page-title ${className}`}
      style={{
        marginTop: u(Math.max(0, TITLE_TOP_MM - contentTopMm)),
        marginBottom: u(gapAfterMm),
        color: '#000000',
        fontFamily: "'ReportCalibri', Calibri, Carlito, 'Segoe UI', sans-serif",
      }}
    >
      <div
        style={{
          fontSize: u(FONT_MM),
          fontWeight: 700,
          lineHeight: 1,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          textAlign: 'center',
        }}
      >
        {title}
      </div>
      {/* garis tebal: atas pada 26.6 mm (5.6 mm di bawah garis dasar) */}
      <div style={{ height: u(0.8), backgroundColor: '#000000', marginTop: u(26.6 - 21 + ASCENT * FONT_MM - FONT_MM) }} />
      {/* garis nipis: atas pada 28.1 mm */}
      <div style={{ height: u(0.2), backgroundColor: '#000000', marginTop: u(28.1 - 27.4) }} />
    </div>
  );
}

export default BookPageTitle;
