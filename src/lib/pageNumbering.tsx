import { useEffect, useState } from 'react';
import { Hash } from 'lucide-react';

export interface PageNumbering {
  enabled: boolean;
  start: number;
}

const DEFAULT: PageNumbering = { enabled: false, start: 1 };
const EVT = 'psj-page-numbering';
const keyOf = (mod: string) => `psj-pagenum-${mod}`;

export function readPageNumbering(mod: string): PageNumbering {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(mod)) || 'null');
    if (v && typeof v.enabled === 'boolean' && Number.isFinite(v.start)) return v;
  } catch { /* storan tidak tersedia */ }
  return DEFAULT;
}

/** Tetapan nombor halaman bagi satu modul (disimpan & dikongsi antara komponen modul). */
export function usePageNumbering(mod: string) {
  const [state, setState] = useState<PageNumbering>(() => readPageNumbering(mod));
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent).detail === mod) setState(readPageNumbering(mod));
    };
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, [mod]);
  const update = (patch: Partial<PageNumbering>) => {
    const next = { ...readPageNumbering(mod), ...patch };
    try { localStorage.setItem(keyOf(mod), JSON.stringify(next)); } catch { /* abaikan */ }
    setState(next);
    window.dispatchEvent(new CustomEvent(EVT, { detail: mod }));
  };
  return { ...state, update };
}

/** Butang hidup/mati nombor halaman + nombor halaman pertama. */
export function PageNumberControl({ mod, className = '' }: { mod: string; className?: string }) {
  const { enabled, start, update } = usePageNumbering(mod);
  return (
    <div className={`inline-flex items-center gap-1.5 print:hidden ${className}`}>
      <button
        type="button"
        onClick={() => update({ enabled: !enabled })}
        title="Letak nombor halaman di bawah setiap halaman output"
        aria-pressed={enabled}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
          enabled
            ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
        }`}
      >
        <Hash className="w-3.5 h-3.5" />
        No. Halaman: {enabled ? 'HIDUP' : 'MATI'}
      </button>
      {enabled && (
        <label className="inline-flex items-center gap-1 text-xs text-slate-600">
          Mula
          <input
            type="number"
            min={1}
            value={start}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              update({ start: Number.isFinite(n) && n > 0 ? n : 1 });
            }}
            className="w-16 px-1.5 py-1 border border-slate-300 rounded-md text-xs text-slate-800 bg-white"
          />
        </label>
      )}
    </div>
  );
}

/**
 * Nombor halaman untuk pratonton/cetakan HTML: diletak mutlak di bawah kertas A4
 * (kertas mesti `position: relative`). Garis dasar ~8 mm dari bawah, tengah ruang teks.
 */
export function PageNumberFooter({ n, pxPerMm }: { n: number; pxPerMm?: number }) {
  const u = (mm: number) => (pxPerMm ? `${(mm * pxPerMm).toFixed(2)}px` : `${mm}mm`);
  return (
    <div
      className="book-page-number"
      data-html2canvas-ignore="true"
      style={{
        position: 'absolute',
        left: u(30),
        right: u(12),
        bottom: u(6),
        textAlign: 'center',
        fontFamily: "'ReportCalibri', Calibri, Carlito, sans-serif",
        fontSize: u((11 * 25.4) / 72),
        lineHeight: 1,
        color: '#000',
      }}
    >
      {n}
    </div>
  );
}
