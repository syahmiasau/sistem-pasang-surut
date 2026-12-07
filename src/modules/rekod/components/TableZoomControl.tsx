import React, { useCallback, useEffect, useState } from 'react';
import { Minus, Plus, ZoomIn } from 'lucide-react';

/** Saiz paparan jadual M TABLE di skrin (tidak menjejaskan cetakan atau PDF). */
export const TABLE_ZOOM_MIN = 0.5;
export const TABLE_ZOOM_MAX = 1.5;
export const TABLE_ZOOM_STEP = 0.1;
export const TABLE_ZOOM_DEFAULT = 0.8;
const STORAGE_KEY = 'rekod.tableZoom';

export const clampZoom = (z: number) =>
  Math.min(TABLE_ZOOM_MAX, Math.max(TABLE_ZOOM_MIN, Math.round(z * 100) / 100));

function readStoredZoom(): number {
  try {
    const v = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(v) && v > 0 ? clampZoom(v) : TABLE_ZOOM_DEFAULT;
  } catch {
    return TABLE_ZOOM_DEFAULT;
  }
}

/** Saiz zum jadual, disimpan dalam pelayar supaya kekal selepas muat semula. */
export function useTableZoom(): [number, (z: number) => void] {
  const [zoom, setZoomState] = useState<number>(readStoredZoom);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(zoom));
    } catch {
      /* storan pelayar tidak tersedia — abaikan */
    }
  }, [zoom]);
  const setZoom = useCallback((z: number) => setZoomState(clampZoom(z)), []);
  return [zoom, setZoom];
}

/**
 * Gaya untuk bingkai halaman jadual: zum CSS di skrin sahaja; semasa cetak, saiz asal (100%).
 * Guna bersama kelas `table-zoom-frame` (lihat index.css).
 */
export const tableZoomStyle = (zoom: number) =>
  ({ '--table-zoom': String(zoom) }) as React.CSSProperties;

interface TableZoomControlProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

export const TableZoomControl: React.FC<TableZoomControlProps> = ({ zoom, onZoomChange }) => {
  const pct = Math.round(zoom * 100);
  const btn =
    'p-1 rounded hover:bg-white text-slate-600 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div
      className="no-print flex items-center space-x-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200"
      role="group"
      aria-label="Saiz jadual"
    >
      <button
        type="button"
        onClick={() => onZoomChange(zoom - TABLE_ZOOM_STEP)}
        disabled={zoom <= TABLE_ZOOM_MIN}
        className={btn}
        title="Kecilkan jadual"
        aria-label="Kecilkan jadual"
      >
        <Minus className="w-4 h-4" />
      </button>
      <input
        type="range"
        min={TABLE_ZOOM_MIN * 100}
        max={TABLE_ZOOM_MAX * 100}
        step={TABLE_ZOOM_STEP * 100}
        value={pct}
        onChange={(e) => onZoomChange(Number(e.target.value) / 100)}
        className="w-20 sm:w-24 accent-blue-600 cursor-pointer"
        title="Saiz jadual"
        aria-label="Saiz jadual (peratus)"
      />
      <button
        type="button"
        onClick={() => onZoomChange(zoom + TABLE_ZOOM_STEP)}
        disabled={zoom >= TABLE_ZOOM_MAX}
        className={btn}
        title="Besarkan jadual"
        aria-label="Besarkan jadual"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onZoomChange(1)}
        className="px-1.5 py-0.5 rounded hover:bg-white text-[11px] font-bold text-slate-700 tabular-nums min-w-[44px] flex items-center justify-center gap-0.5 cursor-pointer"
        title="Saiz asal (100%)"
      >
        <ZoomIn className="w-3 h-3 text-blue-600" />
        {pct}%
      </button>
    </div>
  );
};
