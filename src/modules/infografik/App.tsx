/**
 * Modul Editor Infografik Aras Pasang Surut (v4 · Calibri)
 * Port pelayar daripada Editor_Infografik v4: grafik latar vektor (scene.svg), seret tajuk,
 * skrin penuh dan API integrasi `window.TideEditor`. Tidak memerlukan Python atau pelayan —
 * rajah dijana terus dalam pelayar dan dieksport sebagai PDF A4 vektor.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download, FileCode, FileImage, FileJson, FolderOpen, Image as ImageIcon, Info, MapPin, Maximize2, Minimize2, Move, Plus,
  Printer, Redo, RotateCcw, Save, Trash2, TriangleAlert, Undo, Undo2, Upload, Waves, X,
} from 'lucide-react';
import {
  a4Pixels, checkLevels, DEFAULT, FONT_FAMILY, FONT_LIMITS, FontKey, KEYS, LevelKey, normalise, PAGE_H, PAGE_W, renderSvg,
  RenderResult, setPngDpi, standaloneSvg,
} from './engine.ts';
import { readShd, summarise, ShdStation } from './shdLevels.ts';
import { deleteStation, exportStations, importStations, loadStations, SavedStation, upsertStation } from './stations.ts';
// Carlito = klon Calibri berlesen terbuka (OFL) dengan lebar huruf yang sama.
import carlitoUrl from './assets/Carlito-Regular.ttf?url';
import carlitoBoldUrl from '../../assets/fonts/Carlito-Bold.ttf?url';
import carlitoItalicUrl from '../../assets/fonts/Carlito-Italic.ttf?url';
import sceneSvg from './assets/scene.svg?raw';

const STORAGE_KEY = 'tide-editor-calibri-v4';
const LEGACY_STORAGE_KEYS = ['tide-editor-v1'];
const PREVIEW_ID = 'ifg-pv-';
const PRINT_ID = 'ifg-pr-';
const MM = 72 / 25.4;

const LEVEL_LABELS = ['Bench Mark (BM)', 'EHW', 'MHWS', 'MHWN', 'MSL*', 'LSD', 'MLWN', 'MLWS', 'Datum Level', 'ELW', 'Chart Datum (TLDM)', 'Zero of Tide Gauge'];
const FONT_SPECS: Record<FontKey, string> = {
  title: 'Tajuk (tebal)', subtitle: 'Subtajuk lama', english: 'Subtajuk (condong)',
  values: 'Nilai ketinggian', labels: 'Nama aras', note: 'Nota bawah',
};

interface FormState {
  title: string; subtitle: string; english: string;
  ehw_date: string; elw_date: string; note: string;
  names: Record<LevelKey, string>;
  values: Record<LevelKey, string>;
  fonts: Record<FontKey, string>;
  extras: { label: string; value: string }[];
  offset: { x: number; y: number };
}

function formFromConfig(d: any): FormState {
  const original = DEFAULT;
  const names = {} as Record<LevelKey, string>;
  const values = {} as Record<LevelKey, string>;
  for (const k of KEYS) {
    values[k] = Number(d.values?.[k]).toFixed(3);
    names[k] = d.level_names?.[k] ?? (k === 'bm' ? d.bm_label ?? original.level_names[k] : original.level_names[k]);
  }
  const fonts = {} as Record<FontKey, string>;
  for (const k of Object.keys(FONT_SPECS) as FontKey[]) fonts[k] = String(d.fonts?.[k] ?? original.fonts[k]);
  return {
    title: d.title ?? original.title,
    subtitle: d.subtitle ?? original.subtitle,
    english: d.english ?? original.english,
    ehw_date: d.ehw_date ?? original.ehw_date,
    elw_date: d.elw_date ?? original.elw_date,
    note: d.note ?? original.note,
    names, values, fonts,
    extras: (Array.isArray(d.extras) ? d.extras : []).filter((r: any) => r && typeof r === 'object').slice(0, 6).map((r: any) => ({
      label: r.label ?? '',
      value: r.value === undefined || r.value === '' ? '' : Number(r.value).toFixed(3),
    })),
    offset: { x: Number(d.title_offset?.x) || 0, y: Number(d.title_offset?.y) || 0 },
  };
}

/** Bina objek tetapan daripada borang (sama seperti data() dalam editor asal). */
function configFromForm(s: FormState) {
  const d: any = {
    title: s.title, subtitle: s.subtitle, english: s.english,
    ehw_date: s.ehw_date, elw_date: s.elw_date, note: s.note,
    level_names: {}, values: {}, fonts: {}, extras: [], title_offset: { ...s.offset },
  };
  for (const k of KEYS) {
    const name = s.names[k].trim();
    if (!name) throw new Error('Lengkapkan nama setiap aras.');
    d.level_names[k] = name;
    if (!s.values[k].trim()) throw new Error('Lengkapkan semua nilai ketinggian.');
    d.values[k] = Number(s.values[k]);
    if (!Number.isFinite(d.values[k])) throw new Error('Semak nilai ketinggian.');
  }
  d.bm_label = d.level_names.bm;
  for (const [k, label] of Object.entries(FONT_SPECS) as [FontKey, string][]) {
    const [min, max] = FONT_LIMITS[k];
    const raw = s.fonts[k];
    const n = Number(raw);
    if (!raw || !Number.isFinite(n) || n < min || n > max) throw new Error(`Saiz fon ${label} perlu antara ${min} dan ${max}.`);
    d.fonts[k] = n;
  }
  for (const row of s.extras) {
    const label = row.label.trim();
    if (!label || !row.value) throw new Error('Isi nama dan nilai untuk semua aras tambahan.');
    const value = Number(row.value);
    if (!Number.isFinite(value)) throw new Error('Semak nilai aras tambahan.');
    d.extras.push({ label, value });
  }
  return d;
}

function loadInitial(): FormState {
  try {
    for (const key of [STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
      const saved = JSON.parse(window.localStorage.getItem(key) || 'null');
      if (saved && KEYS.every((k) => Number.isFinite(saved.values?.[k]))) return formFromConfig(saved);
    }
  } catch { /* abaikan */ }
  return formFromConfig(DEFAULT);
}

/**
 * Cuba dapatkan fail fon Calibri sebenar daripada komputer pengguna
 * (Local Font Access API — Chrome/Edge, pengguna akan diminta kebenaran sekali).
 * Pulangkan null jika tidak disokong / tidak dibenarkan / tiada Calibri.
 */
type FontStyleKey = 'normal' | 'bold' | 'italic';
const CALIBRI_PS: Record<FontStyleKey, string> = { normal: 'Calibri', bold: 'Calibri-Bold', italic: 'Calibri-Italic' };
const CARLITO_URL: Record<FontStyleKey, string> = { normal: carlitoUrl, bold: carlitoBoldUrl, italic: carlitoItalicUrl };

async function blobToBase64(blob: Blob): Promise<string> {
  const url = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  return url.split(',')[1];
}

async function localCalibriSet(): Promise<Partial<Record<FontStyleKey, string>>> {
  const out: Partial<Record<FontStyleKey, string>> = {};
  try {
    const q = (window as any).queryLocalFonts;
    if (typeof q !== 'function') return out;
    const fonts: any[] = await q({ postscriptNames: Object.values(CALIBRI_PS) });
    for (const key of Object.keys(CALIBRI_PS) as FontStyleKey[]) {
      const font = fonts.find((f) => f.postscriptName === CALIBRI_PS[key]);
      if (!font) continue;
      const blob: Blob = await font.blob();
      const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
      // Hanya TrueType (0x00010000) yang disokong oleh jsPDF
      if (head[0] === 0 && head[1] === 1 && head[2] === 0 && head[3] === 0) out[key] = await blobToBase64(blob);
    }
  } catch { /* tidak disokong / tidak dibenarkan */ }
  return out;
}

/**
 * Fon untuk PDF/SVG/PNG: Calibri komputer (Regular, Bold, Italic) jika ada,
 * jika tidak Carlito bagi gaya yang tiada.
 */
async function calibriFontSet(): Promise<{ set: Record<FontStyleKey, string>; local: boolean }> {
  const local = await localCalibriSet();
  const set = {} as Record<FontStyleKey, string>;
  for (const key of Object.keys(CARLITO_URL) as FontStyleKey[]) {
    set[key] = local[key] ?? (await toDataUrl(CARLITO_URL[key])).split(',')[1];
  }
  return { set, local: !!local.normal };
}

async function toDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const safeName = (t: string) => (t || 'Infografik').replace(/[^a-z0-9_-]/gi, '_');

// localStorage boleh gagal (mod peribadi / kuota penuh) — jangan hentikan editor
const store = {
  getItem: (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  setItem: (k: string, v: string) => { try { window.localStorage.setItem(k, v); } catch { /* abaikan */ } },
};

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

type ShdApplyKey = 'msl' | 'ehw' | 'elw' | 'note' | 'title';
const SHD_APPLY_LABELS: Record<ShdApplyKey, string> = {
  msl: 'MSL', ehw: 'EHW + bulan', elw: 'ELW + bulan', note: 'Nota tempoh cerapan', title: 'Tajuk = nama stesen',
};
interface ShdState {
  fileName: string;
  stations: ShdStation[];
  idx: number;
  from: number;
  to: number;
  apply: Record<ShdApplyKey, boolean>;
}

export default function InfografikApp() {
  const [form, setForm] = useState<FormState>(loadInitial);
  const [lastGood, setLastGood] = useState<RenderResult | null>(null);
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: 'Memuatkan…' });
  const [busy, setBusy] = useState(false);
  const [dragDelta, setDragDelta] = useState<{ x: number; y: number } | null>(null);
  const [stations, setStations] = useState<SavedStation[]>(() => loadStations(store));
  const [stationName, setStationName] = useState('');
  const [shd, setShd] = useState<ShdState | null>(null);
  const [, setHistoryTick] = useState(0);
  const shdFileRef = useRef<HTMLInputElement>(null);
  const stationsFileRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number; rect: number[] } | null>(null);
  const deltaRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Fon Calibri: guna Calibri komputer jika ada, jika tidak Carlito (metrik sama)
  useEffect(() => {
    try {
      const faces = [
        new FontFace(FONT_FAMILY, `local('Calibri'), local('Calibri Regular'), url(${carlitoUrl})`),
        new FontFace(FONT_FAMILY, `local('Calibri Bold'), local('Calibri-Bold'), url(${carlitoBoldUrl})`, { weight: 'bold' }),
        new FontFace(FONT_FAMILY, `local('Calibri Italic'), local('Calibri-Italic'), url(${carlitoItalicUrl})`, { style: 'italic' }),
      ];
      Promise.all(faces.map((face) => face.load().then((f) => (document.fonts as any).add(f))))
        .then(() => setForm((s) => ({ ...s })))
        .catch(() => {});
    } catch { /* pelayar lama */ }
  }, []);

  const offsetDuringDrag = dragDelta
    ? { x: form.offset.x + dragDelta.x, y: form.offset.y + dragDelta.y }
    : form.offset;

  // Jana rajah setiap kali borang berubah
  const result = useMemo(() => {
    try {
      const d = configFromForm({ ...form, offset: offsetDuringDrag });
      return { ok: renderSvg(d, sceneSvg, { idPrefix: PREVIEW_ID }) } as const;
    } catch (e: any) {
      return { error: e?.message || 'Ralat tidak diketahui.' } as const;
    }
  }, [form, offsetDuringDrag.x, offsetDuringDrag.y]);

  useEffect(() => {
    if ('ok' in result && result.ok) {
      setLastGood(result.ok);
      if (!dragDelta) {
        setStatus({ text: 'Pratonton terkini. Ketiga-tiga baris tajuk boleh diseret bersama.' });
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.ok.config)); } catch { /* abaikan */ }
      }
    } else if ('error' in result) {
      setStatus({ text: result.error, error: true });
    }
  }, [result]);

  const valid = 'ok' in result && !!result.ok;
  const view = valid ? result.ok! : lastGood;

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((s) => ({ ...s, [key]: value }));

  // ----- Seret tajuk -----
  const pageScale = () => {
    const el = paperRef.current;
    return el ? PAGE_W / el.getBoundingClientRect().width : 1;
  };
  const clampDelta = (dx: number, dy: number, r: number[] | undefined = view?.title.rect) => {
    if (!r) return { x: dx, y: dy };
    return {
      x: Math.max(30 * MM - r[0], Math.min(PAGE_W - 7 * MM - r[2], dx)),
      y: Math.max(15 * MM - r[1], Math.min(PAGE_H - 15 * MM - r[3], dy)),
    };
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (!view || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rect: [...view.title.rect] };
    deltaRef.current = { x: 0, y: 0 };
    setForm((s) => ({ ...s, offset: view.title.offset }));
    setDragDelta({ x: 0, y: 0 });
    setStatus({ text: 'Lepaskan tajuk pada kedudukan yang sesuai.' });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const k = pageScale();
    const delta = clampDelta((e.clientX - d.x) * k, (e.clientY - d.y) * k, d.rect);
    deltaRef.current = delta;
    setDragDelta(delta);
  };
  const finishDrag = (cancel = false) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    const delta = deltaRef.current;
    if (!cancel) setForm((s) => ({ ...s, offset: { x: s.offset.x + delta.x, y: s.offset.y + delta.y } }));
    setDragDelta(null);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!view) return;
    const n = e.shiftKey ? 10 : 1;
    const map: Record<string, [number, number]> = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    const delta = clampDelta(m[0], m[1]);
    setForm((s) => ({ ...s, offset: { x: view.title.offset.x + delta.x, y: view.title.offset.y + delta.y } }));
  };

  // ----- Tindakan -----
  const downloadPdf = useCallback(async () => {
    if (!valid) return;
    setBusy(true);
    setStatus({ text: 'Menjana PDF A4…' });
    let host: HTMLDivElement | null = null;
    try {
      const d = configFromForm(form);
      const [{ jsPDF }, { svg2pdf }, fontSet] = await Promise.all([import('jspdf'), import('svg2pdf.js'), calibriFontSet()]);
      const localCalibri = fontSet.local;
      const r = renderSvg(d, sceneSvg, { idPrefix: 'ifg-pdf-' });
      host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-10000px;top:0;width:10px;height:10px;overflow:hidden;';
      host.innerHTML = r.svg;
      document.body.appendChild(host);
      const svgEl = host.querySelector('svg')!;
      const doc = new jsPDF({ unit: 'pt', format: [PAGE_W, PAGE_H], orientation: 'portrait', compress: true });
      for (const key of Object.keys(fontSet.set) as FontStyleKey[]) {
        doc.addFileToVFS(`Calibri-${key}.ttf`, fontSet.set[key]);
        doc.addFont(`Calibri-${key}.ttf`, FONT_FAMILY, key);
      }
      doc.setFont(FONT_FAMILY, 'normal');
      await svg2pdf(svgEl, doc, { x: 0, y: 0, width: PAGE_W, height: PAGE_H });
      doc.setProperties({
        title: `${r.config.title} - ${r.config.english || 'Tidal Levels'}`,
        subject: 'A4; margin jilidan kiri 30 mm; jarak aras skematik',
      });
      doc.save(`${safeName(r.config.title)}_A4.pdf`);
      setStatus({
        text: `PDF dimuat turun (fon ${localCalibri ? 'Calibri' : 'Carlito — sama saiz dengan Calibri'}). Cetak pada Actual Size / 100% untuk mengekalkan margin jilidan.`,
      });
    } catch (e: any) {
      console.error(e);
      setStatus({ text: 'Ralat menjana PDF. Cuba butang Cetak dan pilih "Save as PDF".', error: true });
    } finally {
      host?.remove();
      setBusy(false);
    }
  }, [form, valid]);

  const saveJson = () => {
    try {
      const blob = new Blob([JSON.stringify(configFromForm(form), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'Tetapan_Infografik.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e: any) {
      setStatus({ text: e.message, error: true });
    }
  };
  const openJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!d.values || KEYS.some((k) => !Number.isFinite(Number(d.values[k])))) throw new Error('Fail tetapan tidak lengkap.');
      if (d.extras && (!Array.isArray(d.extras) || d.extras.length > 6)) throw new Error('Aras tambahan melebihi had.');
      setForm(formFromConfig(d));
    } catch (e: any) {
      setStatus({ text: e.message || 'Fail tetapan tidak sah.', error: true });
    }
    if (fileRef.current) fileRef.current.value = '';
  };
  const resetAll = () => {
    if (window.confirm('Kembalikan semua tajuk, fon dan nilai kepada tetapan asal?')) setForm(formFromConfig(DEFAULT));
  };

  // ----- Undo / Redo (perubahan berturut-turut dalam 0.4 s digabungkan) -----
  const history = useRef<{ past: FormState[]; future: FormState[]; last: FormState; skip: boolean }>({
    past: [], future: [], last: form, skip: false,
  });
  useEffect(() => {
    const h = history.current;
    if (h.skip) { h.skip = false; h.last = form; return; }
    if (dragDelta || form === h.last) return;
    const t = setTimeout(() => {
      if (form === h.last) return;
      h.past.push(h.last);
      if (h.past.length > 100) h.past.shift();
      h.future = [];
      h.last = form;
      setHistoryTick((n) => n + 1);
    }, 400);
    return () => clearTimeout(t);
  }, [form, dragDelta]);
  const canUndo = form !== history.current.last || history.current.past.length > 0;
  const canRedo = form === history.current.last && history.current.future.length > 0;
  const jump = (target: FormState) => {
    history.current.skip = true;
    setForm(target);
    setHistoryTick((n) => n + 1);
  };
  const undo = () => {
    const h = history.current;
    if (form !== h.last) { h.future = [form]; jump(h.last); return; }
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(h.last);
    jump(prev);
  };
  const redo = () => {
    const h = history.current;
    if (form !== h.last) return;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(h.last);
    jump(next);
  };
  const onRootKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  };

  // ----- Semakan susunan aras -----
  const warnings = useMemo(() => {
    try { return checkLevels(configFromForm(form)); } catch { return []; }
  }, [form]);

  // ----- Isi daripada fail SHD -----
  const openShd = async (file: File | undefined) => {
    if (shdFileRef.current) shdFileRef.current.value = '';
    if (!file) return;
    try {
      const list = readShd(await file.text());
      if (!list.length) throw new Error('Tiada cerapan SHD yang sah dalam fail ini.');
      setShd({
        fileName: file.name, stations: list, idx: 0, from: list[0].suggested[0], to: list[0].suggested[1],
        apply: { msl: true, ehw: true, elw: true, note: true, title: false },
      });
    } catch (e: any) {
      setStatus({ text: e?.message || 'Fail SHD tidak dapat dibaca.', error: true });
    }
  };
  const shdSummary = useMemo(() => {
    if (!shd) return null;
    try { return { ok: summarise(shd.stations[shd.idx], shd.from, shd.to) } as const; }
    catch (e: any) { return { error: e?.message || 'Ralat SHD.' } as const; }
  }, [shd]);
  const applyShd = () => {
    const s = shdSummary && 'ok' in shdSummary ? shdSummary.ok : undefined;
    if (!shd || !s) return;
    const a = shd.apply;
    setForm((f) => ({
      ...f,
      title: a.title ? s.stationName : f.title,
      note: a.note ? s.note : f.note,
      ehw_date: a.ehw ? s.ehw.label : f.ehw_date,
      elw_date: a.elw ? s.elw.label : f.elw_date,
      values: {
        ...f.values,
        ...(a.msl ? { msl: s.msl.toFixed(3) } : {}),
        ...(a.ehw ? { ehw: s.ehw.value.toFixed(3) } : {}),
        ...(a.elw ? { elw: s.elw.value.toFixed(3) } : {}),
      },
    }));
    setShd(null);
    setStatus({ text: `Nilai daripada SHD ${s.stationName} (${s.from === s.to ? s.from : `${s.from}–${s.to}`}) dimasukkan. Ctrl+Z untuk batal.` });
  };

  // ----- Stesen tersimpan -----
  const saveStation = () => {
    try {
      const name = (stationName || form.title).trim();
      const exists = stations.some((s) => s.name.toLowerCase() === name.toLowerCase());
      if (exists && !window.confirm(`Ganti tetapan stesen "${name}" yang sedia ada?`)) return;
      setStations(upsertStation(store, name, configFromForm(form)));
      setStationName(name);
      setStatus({ text: `Stesen "${name}" disimpan dalam pelayar ini.` });
    } catch (e: any) {
      setStatus({ text: e.message, error: true });
    }
  };
  const openStation = (name: string) => {
    const s = stations.find((x) => x.name === name);
    if (!s) return;
    setForm(formFromConfig(s.config));
    setStationName(s.name);
    setStatus({ text: `Stesen "${s.name}" dibuka.` });
  };
  const removeStation = () => {
    const s = stations.find((x) => x.name === stationName);
    if (!s || !window.confirm(`Padam stesen "${s.name}" daripada senarai? Tindakan ini tidak boleh dibatalkan.`)) return;
    setStations(deleteStation(store, s.name));
    setStatus({ text: `Stesen "${s.name}" dipadam.` });
  };
  const exportStationList = () => {
    downloadBlob(new Blob([exportStations(stations)], { type: 'application/json' }), 'Senarai_Stesen_Infografik.json');
  };
  const importStationList = async (file: File | undefined) => {
    if (stationsFileRef.current) stationsFileRef.current.value = '';
    if (!file) return;
    try {
      const { list, count } = importStations(store, await file.text());
      setStations(list);
      setStatus({ text: `${count} stesen diimport.` });
    } catch (e: any) {
      setStatus({ text: e.message, error: true });
    }
  };

  // ----- Eksport SVG / PNG -----
  const exportImage = async (kind: 'svg' | 'png') => {
    if (!valid) return;
    setBusy(true);
    setStatus({ text: kind === 'png' ? 'Menjana PNG 300 dpi…' : 'Menjana SVG…' });
    let url = '';
    try {
      const d = configFromForm(form);
      const font = (await calibriFontSet()).set;
      const r = renderSvg(d, sceneSvg, { idPrefix: 'ifg-x-' });
      const text = standaloneSvg(r.svg, font);
      const svgBlob = new Blob([text], { type: 'image/svg+xml' });
      const base = `${safeName(r.config.title)}_A4`;
      if (kind === 'svg') {
        downloadBlob(svgBlob, `${base}.svg`);
        setStatus({ text: 'SVG dimuat turun (fon dibenamkan; boleh dibuka dalam Illustrator / Inkscape / pelayar).' });
        return;
      }
      url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.src = url;
      await img.decode();
      await new Promise((res) => setTimeout(res, 60)); // beri masa fon terbenam dimuatkan
      const { width, height } = a4Pixels(300);
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FBFCFA';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const png: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG gagal'))), 'image/png'));
      const bytes = setPngDpi(new Uint8Array(await png.arrayBuffer()), 300);
      downloadBlob(new Blob([bytes], { type: 'image/png' }), `${base}.png`);
      setStatus({ text: `PNG ${width}×${height} piksel (A4, 300 dpi) dimuat turun.` });
    } catch (e: any) {
      console.error(e);
      setStatus({ text: 'Ralat menjana fail. Cuba lagi atau gunakan Muat turun PDF.', error: true });
    } finally {
      if (url) URL.revokeObjectURL(url);
      setBusy(false);
    }
  };

  // ----- Skrin penuh pratonton (Esc atau ikon untuk keluar) -----
  const previewRef = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  const toggleFull = async () => {
    if (full) {
      if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch { /* abaikan */ } }
      setFull(false);
      return;
    }
    setFull(true);
    // Paparan tindih penuh tetingkap kekal berfungsi jika pelayar menolak skrin penuh asli.
    try { await previewRef.current?.requestFullscreen?.(); } catch { /* abaikan */ }
  };
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    const onFs = () => { if (!document.fullscreenElement) setFull(false); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [full]);

  // ----- API integrasi window.TideEditor (serasi dengan Editor v4) -----
  const latest = useRef({ result, downloadPdf });
  latest.current = { result, downloadPdf };
  const readyRef = useRef<{ promise: Promise<void>; resolve: () => void } | null>(null);
  if (!readyRef.current) {
    let resolve!: () => void;
    const promise = new Promise<void>((r) => { resolve = r; });
    readyRef.current = { promise, resolve };
  }
  useEffect(() => {
    if (!('ok' in result) || !result.ok || dragDelta) return;
    readyRef.current!.resolve();
    window.dispatchEvent(new CustomEvent('tide-editor:change', { detail: structuredClone(result.ok.config) }));
  }, [result]);
  useEffect(() => {
    const ready = readyRef.current!.promise;
    const current = () => {
      const r = latest.current.result;
      if ('ok' in r && r.ok) return r.ok;
      throw new Error(('error' in r && r.error) || 'Pratonton belum sah.');
    };
    const api = {
      version: '4.0.0-calibri',
      ready,
      async getConfig() { await ready; return structuredClone(current().config); },
      async setConfig(input: any = {}) {
        await ready;
        const base: any = structuredClone(DEFAULT);
        const merged = {
          ...base, ...input,
          values: { ...base.values, ...input.values },
          level_names: { ...base.level_names, ...input.level_names },
          fonts: { ...base.fonts, ...input.fonts },
          title_offset: { ...base.title_offset, ...input.title_offset },
        };
        renderSvg(merged, sceneSvg); // sahkan dahulu — lempar ralat jika data tidak sah
        setForm(formFromConfig(merged));
        return structuredClone(normalise(merged));
      },
      async reset() { await ready; setForm(formFromConfig(DEFAULT)); },
      async getSvg() { await ready; return current().svg.split(PREVIEW_ID).join(''); },
      async downloadPdf() { await ready; return latest.current.downloadPdf(); },
    };
    (window as any).TideEditor = api;
    return () => { if ((window as any).TideEditor === api) delete (window as any).TideEditor; };
  }, []);

  const titleBox = view
    ? (() => {
        const r = view.title.rect;
        const pad = 2;
        return {
          left: `${(100 * (r[0] - pad)) / PAGE_W}%`,
          top: `${(100 * (r[1] - pad)) / PAGE_H}%`,
          width: `${(100 * (r[2] - r[0] + 2 * pad)) / PAGE_W}%`,
          height: `${(100 * (r[3] - r[1] + 2 * pad)) / PAGE_H}%`,
        };
      })()
    : null;

  const inputCls = 'w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm text-slate-800 focus:outline-2 focus:outline-cyan-300 focus:border-cyan-700';

  return (
    <div className="infografik-root min-h-screen bg-[#edf2f3] text-[#173b49]" onKeyDown={onRootKeyDown}>
      <header className="infografik-noprint bg-white border-b border-slate-200 px-4 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2"><ImageIcon className="w-5 h-5 text-cyan-700" />Editor Infografik Aras Laut · Calibri</h1>
          <p className="text-xs text-slate-500 mt-0.5">Tukar tajuk dan nilai. Grafik, warna dan margin jilidan kekal.</p>
        </div>
        <p className="text-xs text-slate-500">A4 potret · Margin kiri 30 mm · Kanan min. 7 mm</p>
      </header>

      <main className="infografik-noprint grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 p-4 sm:p-5 max-w-[1550px] mx-auto">
        {/* ---------------- Panel borang ---------------- */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 text-sm">
          {/* Bar alat: SHD + undo/redo */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button onClick={() => shdFileRef.current?.click()} className="text-xs rounded-md px-3 py-2 bg-[#215d73] text-white hover:bg-[#1a4b5d] inline-flex items-center gap-1">
              <Waves className="w-3.5 h-3.5" />Isi daripada fail SHD
            </button>
            <button onClick={undo} disabled={!canUndo} title="Buat asal (Ctrl+Z)" aria-label="Buat asal" className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><Undo className="w-3.5 h-3.5" />Undo</button>
            <button onClick={redo} disabled={!canRedo} title="Buat semula (Ctrl+Y)" aria-label="Buat semula" className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><Redo className="w-3.5 h-3.5" />Redo</button>
          </div>
          <input ref={shdFileRef} type="file" accept=".txt,.TXT,.shd,.SHD,text/plain" hidden onChange={(e) => openShd(e.target.files?.[0])} />

          {shd && (
            <div className="mb-5 p-3 border border-cyan-200 bg-cyan-50/60 rounded-lg text-xs space-y-2" role="dialog" aria-label="Isi nilai daripada SHD">
              <div className="flex items-start justify-between gap-2">
                <strong className="text-[13px]">Data SHD: {shd.fileName}</strong>
                <button onClick={() => setShd(null)} aria-label="Tutup" className="p-1 rounded hover:bg-white"><X className="w-3.5 h-3.5" /></button>
              </div>
              {shd.stations.length > 1 && (
                <label className="block">Stesen{' '}
                  <select
                    className="border border-slate-300 rounded px-1.5 py-1 bg-white" value={shd.idx}
                    onChange={(e) => { const idx = Number(e.target.value); const st = shd.stations[idx]; setShd({ ...shd, idx, from: st.suggested[0], to: st.suggested[1] }); }}
                  >
                    {shd.stations.map((st, i) => <option key={st.stationId} value={i}>{st.stationName} ({st.stationId})</option>)}
                  </select>
                </label>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <span>Tahun</span>
                {(['from', 'to'] as const).map((key, i) => (
                  <React.Fragment key={key}>
                    {i === 1 && <span>hingga</span>}
                    <select
                      className="border border-slate-300 rounded px-1.5 py-1 bg-white" value={shd[key]} aria-label={i ? 'Tahun akhir' : 'Tahun mula'}
                      onChange={(e) => { const y = Number(e.target.value); setShd(key === 'from' ? { ...shd, from: y, to: Math.max(y, shd.to) } : { ...shd, to: y, from: Math.min(y, shd.from) }); }}
                    >
                      {shd.stations[shd.idx].years.map((y) => <option key={y.year} value={y.year}>{y.year} ({y.validDays} hari)</option>)}
                    </select>
                  </React.Fragment>
                ))}
              </div>
              {shdSummary && 'error' in shdSummary && <p className="text-rose-700 font-semibold">{shdSummary.error}</p>}
              {shdSummary && 'ok' in shdSummary && (() => {
                const s = shdSummary.ok;
                if (!s) return null;
                const rows: [ShdApplyKey, string, string][] = [
                  ['msl', `MSL ${s.msl.toFixed(3)} m`, `kini ${form.values.msl} m · purata ${s.monthCount} bulan`],
                  ['ehw', `EHW ${s.ehw.value.toFixed(3)} m (${s.ehw.label})`, `kini ${form.values.ehw} m (${form.ehw_date})`],
                  ['elw', `ELW ${s.elw.value.toFixed(3)} m (${s.elw.label})`, `kini ${form.values.elw} m (${form.elw_date})`],
                  ['note', s.note, ''],
                  ['title', s.stationName, `kini ${form.title}`],
                ];
                return (
                  <>
                    {rows.map(([k, main, sub]) => (
                      <label key={k} className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" className="mt-0.5" checked={shd.apply[k]} onChange={(e) => setShd({ ...shd, apply: { ...shd.apply, [k]: e.target.checked } })} />
                        <span><span className="text-slate-500">{SHD_APPLY_LABELS[k]}:</span> <strong>{main}</strong>{sub && <span className="block text-slate-500">{sub}</span>}</span>
                      </label>
                    ))}
                    <p className="text-slate-500">{s.validDays} hari sah. MHWS, MLWS, BM dan Chart Datum memerlukan analisis harmonik / ukur aras, jadi tidak diubah.</p>
                    <div className="flex gap-2">
                      <button onClick={applyShd} disabled={!Object.values(shd.apply).some(Boolean)} className="text-xs rounded-md px-3 py-1.5 bg-[#215d73] text-white disabled:opacity-40">Masukkan nilai</button>
                      <button onClick={() => setShd(null)} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 !py-1.5">Batal</button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          <h2 className="font-bold text-[15px] mb-3">1. Tajuk infografik</h2>
          <p className="text-[11px] text-slate-500 -mt-1 mb-2">Gaya buku seperti Harmonik: tajuk tebal, subtajuk condong dan garisan berganda. Teks rajah dalam bahasa Inggeris.</p>
          <label className="block text-xs text-slate-600 mt-3 mb-1">Tajuk (cth. nama stesen)</label>
          <input className={inputCls} maxLength={90} value={form.title} onChange={(e) => update('title', e.target.value)} />
          <label className="block text-xs text-slate-600 mt-3 mb-1">Subtajuk (bahasa Inggeris)</label>
          <input className={inputCls} maxLength={90} placeholder="TIDAL LEVELS" value={form.english} onChange={(e) => update('english', e.target.value)} />

          <h2 className="font-bold text-[15px] mt-6 mb-2">2. Nama aras dan ketinggian cerapan <small className="font-normal">(meter)</small></h2>
          {KEYS.map((k, i) => (
            <div key={k} className="grid grid-cols-[1fr_105px] gap-3 items-center py-1.5 border-b border-slate-100">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-slate-500" htmlFor={`ifg-n-${k}`}>Nama aras {i + 1}</label>
                <input
                  id={`ifg-n-${k}`} className={`${inputCls} !text-xs`} maxLength={70} aria-label={`Nama aras ${LEVEL_LABELS[i]}`}
                  value={form.names[k]} onChange={(e) => update('names', { ...form.names, [k]: e.target.value })}
                />
                {(k === 'ehw' || k === 'elw') && (
                  <input
                    className={`${inputCls} !text-xs`} maxLength={35} placeholder="MEI 2022" title="Bulan dan tahun; contoh MEI 2022"
                    aria-label={`Bulan dan tahun ${LEVEL_LABELS[i]}`}
                    value={k === 'ehw' ? form.ehw_date : form.elw_date}
                    onChange={(e) => update(k === 'ehw' ? 'ehw_date' : 'elw_date', e.target.value)}
                  />
                )}
              </div>
              <input
                type="number" step="0.001" className={`${inputCls} text-right tabular-nums`} aria-label={`${LEVEL_LABELS[i]} dalam meter`}
                value={form.values[k]} onChange={(e) => update('values', { ...form.values, [k]: e.target.value })}
              />
            </div>
          ))}

          {form.extras.map((row, i) => (
            <div key={i} className="mt-3 p-2.5 border border-slate-200 rounded-lg bg-slate-50">
              <div className="grid grid-cols-[1fr_100px] gap-2">
                <input
                  className={`${inputCls} !text-xs`} placeholder="Nama aras baharu" maxLength={60} aria-label="Nama aras tambahan"
                  value={row.label}
                  onChange={(e) => update('extras', form.extras.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)))}
                />
                <input
                  type="number" step="0.001" placeholder="0.000 m" className={`${inputCls} text-right`} aria-label="Ketinggian aras tambahan dalam meter"
                  value={row.value}
                  onChange={(e) => update('extras', form.extras.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))}
                />
              </div>
              <button
                className="mt-2 text-xs text-rose-800 border border-slate-300 rounded px-2 py-1 bg-white hover:bg-rose-50 inline-flex items-center gap-1"
                onClick={() => update('extras', form.extras.filter((_, j) => j !== i))}
              >
                <Trash2 className="w-3 h-3" /> Padam aras ini
              </button>
            </div>
          ))}
          <button
            className="mt-3 text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
            disabled={form.extras.length >= 6}
            onClick={() => update('extras', [...form.extras, { label: '', value: '' }])}
          >
            <Plus className="w-3.5 h-3.5" /> Tambah jenis aras
          </button>
          <div className="mt-4 p-3 bg-[#f0f6f7] rounded-lg text-xs text-slate-600 flex gap-2">
            <Info className="w-4 h-4 shrink-0 text-cyan-700" />
            <span>Nilai lebih tinggi dipaparkan di atas. Aras yang hampir diberi ruang minimum supaya label tidak bertindih. Jarak rajah tidak mengikut skala sebenar. Sehingga 6 aras tambahan boleh dimasukkan.</span>
          </div>

          <details className="mt-4">
            <summary className="text-[13px] cursor-pointer font-semibold">Nota bawah</summary>
            <textarea className={`${inputCls} mt-2`} rows={3} maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} />
          </details>
          <details className="mt-4" open>
            <summary className="text-[13px] cursor-pointer font-semibold">Saiz fon</summary>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2">
              {(Object.keys(FONT_SPECS) as FontKey[]).filter((k) => k !== 'subtitle').map((k) => (
                <div key={k}>
                  <label className="block text-[11px] text-slate-500 mt-1 mb-0.5">{FONT_SPECS[k]}</label>
                  <input
                    type="number" step="0.1" min={FONT_LIMITS[k][0]} max={FONT_LIMITS[k][1]} className={inputCls}
                    value={form.fonts[k]} onChange={(e) => update('fonts', { ...form.fonts, [k]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 mt-2">Saiz fon dikekalkan. Ruang label di kanan dilaraskan supaya nama aras muat sebaris.</p>
          </details>

          {warnings.length > 0 && (
            <div className="mt-4 p-3 rounded-lg border border-amber-300 bg-amber-50 text-xs text-amber-900" role="note">
              <p className="font-semibold flex items-center gap-1 mb-1"><TriangleAlert className="w-3.5 h-3.5" />Semak susunan aras</p>
              <ul className="list-disc pl-4 space-y-0.5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
              <p className="mt-1 text-amber-800/80">Rajah tetap dijana; abaikan jika memang begitu bagi stesen ini.</p>
            </div>
          )}

          <div role="status" aria-live="polite" className={`py-3 text-xs min-h-[40px] ${status.error ? 'text-rose-700 font-semibold' : 'text-slate-600'}`}>
            {status.text}
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={saveJson} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 inline-flex items-center gap-1"><FileJson className="w-3.5 h-3.5" />Simpan tetapan</button>
            <button onClick={() => fileRef.current?.click()} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 inline-flex items-center gap-1"><FolderOpen className="w-3.5 h-3.5" />Buka tetapan</button>
            <button onClick={resetAll} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 inline-flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" />Tetapan asal</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => openJson(e.target.files?.[0])} />
          <p className="text-[11px] text-slate-500 mt-3">Tetapan disimpan dalam pelayar ini. Gunakan “Simpan tetapan” untuk menyimpan salinan fail JSON.</p>

          <h2 className="font-bold text-[15px] mt-6 mb-2 flex items-center gap-1.5"><MapPin className="w-4 h-4 text-cyan-700" />Stesen tersimpan</h2>
          {stations.length > 0 ? (
            <select
              className={inputCls} aria-label="Buka stesen tersimpan" value={stations.some((x) => x.name === stationName) ? stationName : ''}
              onChange={(e) => openStation(e.target.value)}
            >
              <option value="" disabled>Pilih stesen untuk dibuka… ({stations.length})</option>
              {stations.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
            </select>
          ) : (
            <p className="text-xs text-slate-500">Belum ada stesen. Isi tetapan, beri nama, kemudian klik Simpan stesen.</p>
          )}
          <div className="flex gap-2 mt-2">
            <input className={inputCls} maxLength={60} placeholder={form.title || 'Nama stesen'} aria-label="Nama stesen untuk disimpan" value={stationName} onChange={(e) => setStationName(e.target.value)} />
            <button onClick={saveStation} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 shrink-0"><Save className="w-3.5 h-3.5" />Simpan stesen</button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <button onClick={removeStation} disabled={!stations.some((x) => x.name === stationName)} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 text-rose-800"><Trash2 className="w-3.5 h-3.5" />Padam</button>
            <button onClick={exportStationList} disabled={!stations.length} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />Eksport senarai</button>
            <button onClick={() => stationsFileRef.current?.click()} className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><Upload className="w-3.5 h-3.5" />Import senarai</button>
          </div>
          <input ref={stationsFileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importStationList(e.target.files?.[0])} />
        </section>

        {/* ---------------- Pratonton ---------------- */}
        <section
          ref={previewRef}
          className={full ? 'fixed inset-0 z-[1000] bg-[#edf2f3] p-5 flex flex-col overflow-hidden' : 'lg:sticky lg:top-4 self-start'}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-sm">
            <strong>Pratonton interaktif</strong>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setForm((s) => ({ ...s, offset: { x: 0, y: 0 } }))}
                className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <Undo2 className="w-3.5 h-3.5" />Pulihkan kedudukan tajuk
              </button>
              <button
                onClick={() => window.print()} disabled={!valid}
                className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />Cetak
              </button>
              <button
                onClick={downloadPdf} disabled={!valid || busy}
                className="text-xs rounded-md px-3 py-2 bg-[#215d73] text-white hover:bg-[#1a4b5d] disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />{busy ? 'Menjana…' : 'Muat turun PDF'}
              </button>
              <button onClick={() => exportImage('png')} disabled={!valid || busy} title="PNG A4 300 dpi" className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><FileImage className="w-3.5 h-3.5" />PNG</button>
              <button onClick={() => exportImage('svg')} disabled={!valid || busy} title="SVG vektor dengan fon terbenam" className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"><FileCode className="w-3.5 h-3.5" />SVG</button>
            </div>
          </div>
          <p className="text-xs text-slate-600 mb-2 flex items-center gap-1">
            <Move className="w-3.5 h-3.5" /> Seret kumpulan tajuk pada halaman untuk mengalihkannya. Kekunci anak panah juga boleh digunakan (Shift = lebih jauh).
          </p>
          <div className={`relative ${full ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          <button
            type="button" onClick={toggleFull} aria-pressed={full}
            aria-label={full ? 'Keluar skrin penuh' : 'Skrin penuh'} title={full ? 'Keluar skrin penuh (Esc)' : 'Skrin penuh'}
            className="absolute top-3 right-6 z-20 w-10 h-10 grid place-items-center rounded-md border border-slate-300 bg-white/95 text-[#215d73] shadow hover:bg-[#edf6f8] focus-visible:outline-2 focus-visible:outline-[#277b9b]"
          >
            {full ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
          <div className={`${full ? 'flex-1 min-h-0' : 'lg:h-[calc(100vh-190px)] min-h-[600px]'} overflow-auto border border-slate-300 rounded-lg bg-[#e5ebed] p-2.5`}>
            {view && (
              <div ref={paperRef} className={`relative w-full shadow-md ${full ? 'max-w-[1050px] mx-auto' : ''} ${valid ? '' : 'opacity-50'}`} style={{ lineHeight: 0 }}>
                <div className="w-full [&>svg]:w-full [&>svg]:h-auto [&>svg]:block" dangerouslySetInnerHTML={{ __html: view.svg }} />
                {titleBox && (
                  <button
                    type="button"
                    aria-label="Seret kumpulan tajuk; kekunci anak panah juga boleh digunakan"
                    title="Seret untuk mengubah kedudukan tajuk"
                    className={`absolute z-10 p-0 bg-transparent border-0 touch-none select-none outline-offset-2 hover:outline-2 hover:outline-dashed hover:outline-[#277b9b] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-[#277b9b] ${dragDelta ? 'cursor-grabbing outline-2 outline-dashed outline-[#277b9b]' : 'cursor-grab'}`}
                    style={titleBox}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={() => finishDrag(false)}
                    onPointerCancel={() => finishDrag(true)}
                    onKeyDown={onKeyDown}
                  />
                )}
              </div>
            )}
          </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Cetak pada Actual Size / 100% untuk mengekalkan margin jilidan. Kedudukan tajuk turut disimpan dalam tetapan.</p>
        </section>
      </main>

      {/* Salinan untuk cetakan sahaja */}
      {view && <div className="infografik-print-page" aria-hidden="true" dangerouslySetInnerHTML={{ __html: view.svg.split(PREVIEW_ID).join(PRINT_ID) }} />}
    </div>
  );
}
