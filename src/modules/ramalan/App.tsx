/**
 * Modul Ramalan STAP
 * Langkah: 1. Raw (jadual ramalan HLW, datum carta) → 2. Convert (MSL) → 3. MyPasangSurut (CSV) → 4. Portal (HLW & Perbani).
 * Semua pemprosesan berlaku dalam pelayar.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Settings2, Table, Upload, Waves } from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  PERBANI_HEADER, STATION_DEFAULTS, checkMslSm, readRawSettings, STAP_STATIONS, mypsgsurutCsv, outputNames, parseRaw, perbaniCsv, portalCsv,
} from './ramalan.ts';
import { buildConvertXlsx } from './convertXlsx.ts';

declare const __APP_VERSION__: string;
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

type Tab = 'mypsgsurut' | 'portal' | 'perbani';

/** STAP_SM yang pernah diisi pengguna, disimpan dalam pelayar ikut kod stesen */
const SM_KEY = 'ramalan-stap-sm';
const DATUM_KEY = 'ramalan-perbani-datum';
const savedSm = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(SM_KEY) || '{}');
  } catch {
    return {};
  }
};

function download(name: string, data: string | Blob) {
  const blob = typeof data === 'string' ? new Blob([data], { type: 'text/csv;charset=utf-8' }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const field = 'w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
const label = 'block text-[11px] font-semibold text-slate-600 mb-1';

export default function RamalanApp() {
  const [fileName, setFileName] = useState('');
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null);
  const [sheet, setSheet] = useState('');
  const [stnIdx, setStnIdx] = useState(0);
  const [negeri, setNegeri] = useState(STAP_STATIONS[0].negeri);
  const [stesen, setStesen] = useState(STAP_STATIONS[0].stesen);
  const [sid, setSid] = useState(1);
  const [year, setYear] = useState(new Date().getFullYear() + 1);
  const [msl, setMsl] = useState(132);
  const [sm, setSm] = useState(165);
  /** Sumber nilai MSL: raw (step2_convert msl), simpanan (jadual stesen) atau tiada */
  const [mslSrc, setMslSrc] = useState<'raw' | 'simpanan' | 'tiada'>('simpanan');
  /** Nilai MSL daripada fail raw (AH4) dan stesen fail itu, supaya boleh dipulihkan & disemak */
  const [rawCfg, setRawCfg] = useState<{ msl?: number; si: number } | null>(null);
  const [datum, setDatum] = useState<'msl' | 'dl'>(() => {
    try { return localStorage.getItem(DATUM_KEY) === 'dl' ? 'dl' : 'msl'; } catch { return 'msl'; }
  });
  const [newVersion, setNewVersion] = useState('');

  // Semak jika pelayar masih guna versi lama (cache): banding dengan version.json terkini di pelayan
  useEffect(() => {
    if (APP_VERSION === 'dev') return;
    fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.version && j.version !== APP_VERSION) setNewVersion(j.version); })
      .catch(() => { /* abaikan */ });
  }, []);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('mypsgsurut');
  const [result, setResult] = useState<ReturnType<typeof parseRaw> | null>(null);
  const [xlsxBusy, setXlsxBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const station = STAP_STATIONS[stnIdx];
  const opt = { id: sid, negeri, stesen, msl, sm, perbaniDatum: datum };
  const rawMsl = rawCfg && rawCfg.si === stnIdx ? rawCfg.msl : undefined;
  const mslWarnings = checkMslSm(station.kod, msl, sm, rawMsl);
  const names = outputNames(station, year);

  const pickStation = (i: number, raw = rawCfg) => {
    setStnIdx(i);
    setNegeri(STAP_STATIONS[i].negeri);
    setStesen(STAP_STATIONS[i].stesen);
    setSid(STAP_STATIONS[i].no);
    // Sentiasa tetapkan semula supaya nilai stesen sebelumnya tidak terbawa
    const def = STATION_DEFAULTS[STAP_STATIONS[i].kod];
    if (raw && raw.si === i && raw.msl !== undefined) {
      setMsl(raw.msl);
      setMslSrc('raw');
    } else {
      setMsl(def?.msl ?? 0);
      setMslSrc(def ? 'simpanan' : 'tiada');
    }
    setSm(savedSm()[STAP_STATIONS[i].kod] ?? def?.sm ?? 0);
    setResult(null);
  };

  const loadFile = async (f: File) => {
    setError('');
    setResult(null);
    setFileName(f.name);
    setRawCfg(null);
    const y = f.name.match(/(20\d\d)/);
    if (y) setYear(Number(y[1]));
    const low = f.name.toLowerCase();
    let si = STAP_STATIONS.findIndex((s) => new RegExp(`(^|[^a-z])${s.kod.toLowerCase()}([^a-z]|$)`).test(low));
    try {
      const book = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
      // Tetapan dalam fail raw (sheet "step2_convert msl"): beza DL ke MSL, lokasi, tahun
      const cfg = readRawSettings(book.Sheets['step2_convert msl'] as Record<string, { v?: unknown }> | undefined);
      if (si < 0 && cfg.lokasi) si = STAP_STATIONS.findIndex((s) => s.nama.toUpperCase() === cfg.lokasi!.toUpperCase());
      const raw = { msl: cfg.msl, si };
      setRawCfg(raw);
      if (si >= 0) pickStation(si, raw);
      else if (cfg.msl !== undefined) {
        setMsl(cfg.msl);
        setMslSrc('raw');
      }
      if (!y && cfg.year) setYear(cfg.year);
      setWb(book);
      setSheet(book.SheetNames.includes('raw') ? 'raw' : book.SheetNames[0]);
    } catch (e) {
      setWb(null);
      setError(`Gagal membaca fail: ${(e as Error).message}`);
    }
  };

  const run = () => {
    if (!wb) return;
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, raw: true, defval: null, blankrows: true }) as unknown[][];
    const r = parseRaw(rows, year);
    if (!r.tides.length) {
      setResult(null);
      setError('Tiada data pasang surut dijumpai dalam sheet ini. Sila pilih sheet lain.');
      return;
    }
    setError('');
    setResult(r);
    setTab('mypsgsurut');
  };

  const files = useMemo(() => {
    if (!result) return null;
    return {
      mypsgsurut: mypsgsurutCsv(result.tides, opt),
      portal: portalCsv(result.tides, opt),
      perbani: perbaniCsv(result.tides, opt),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, sid, negeri, stesen, msl, sm, datum]);

  /** Excel semakan (convert): langkah proses daripada raw, untuk semakan sahaja (bukan output akhir) */
  /** Excel semakan: isi templat contoh JUPEM (20 sheet, formula dikira semula bila dibuka dalam Excel) */
  const buildCheckXlsx = async () => {
    if (!result || xlsxBusy) return;
    setXlsxBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}templates/ramalan-convert-template.xlsx`);
      if (!res.ok) throw new Error(`templat tidak dapat dimuat (${res.status})`);
      const buf = buildConvertXlsx(new Uint8Array(await res.arrayBuffer()), { ...result, opt, station, year });
      download(names.xlsx, new Blob([buf as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    } catch (e) {
      setError(`Gagal menjana Excel semakan: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setXlsxBusy(false);
    }
  };

  const downloadAll = () => {
    if (!files) return;
    const q: (() => void)[] = [
      () => download(names.mypsgsurut, files.mypsgsurut),
      () => download(names.portal, files.portal),
      () => download(names.perbani, files.perbani),
    ];
    q.forEach((fn, i) => setTimeout(fn, i * 400));
  };

  const stats = useMemo(() => {
    if (!result) return null;
    const t = result.tides;
    const H = t.filter((x) => x.type === 'H').length;
    const max = t.reduce((a, x) => (x.ht > a.ht ? x : a));
    const min = t.reduce((a, x) => (x.ht < a.ht ? x : a));
    return [
      [String(t.length), 'Jumlah rekod'],
      [String(H), 'Air pasang (H)'],
      [String(t.length - H), 'Air surut (L)'],
      [String(new Set(t.map((x) => x.mo)).size), 'Bulan'],
      [`${max.ht} cm`, `Tertinggi ${max.d}/${max.mo}`],
      [`${min.ht} cm`, `Terendah ${min.d}/${min.mo}`],
    ];
  }, [result]);

  const table = useMemo(() => {
    if (!files) return null;
    const lines = files[tab].trim().split('\r\n').map((l) => l.split(','));
    return { head: lines[0], body: lines.slice(1) };
  }, [files, tab]);

  return (
    <div className="flex-1 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {newVersion && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Pelayar anda masih guna versi lama ({APP_VERSION}). Versi terkini ialah {newVersion}.
            <button onClick={() => location.reload()} className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold hover:bg-red-700">
              Muat semula sekarang
            </button>
          </div>
        )}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white flex items-center justify-center shadow">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Ramalan STAP <span className="ml-1 align-middle text-[11px] font-medium text-slate-400">v{APP_VERSION}</span>
            </h1>
            <p className="text-xs text-slate-500">
              1. Raw (jadual HLW) → 2. Convert MSL → 3. Web MyPasangSurut (hlw) → 4. Web Portal JUPEM (hlw &amp; perbani)
            </p>
          </div>
        </div>

        {/* Langkah 1 */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-blue-800 mb-3">
            <Upload className="w-4 h-4" /> Langkah 1 · Masukkan fail raw
          </h2>
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files[0];
              if (f) loadFile(f);
            }}
            className={`rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
              dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:border-blue-400'
            }`}
          >
            <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-400 mb-1" />
            <p className="text-sm text-slate-600">{fileName || 'Klik atau seret fail raw (.xlsx) ke sini'}</p>
            <p className="text-[11px] text-slate-400">cth: 1.lan hlw msl2027.xlsx</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.xlsm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
              e.target.value = '';
            }}
          />
          {wb && (
            <div className="mt-3 max-w-xs">
              <label className={label}>Sheet data raw</label>
              <select className={field} value={sheet} onChange={(e) => { setSheet(e.target.value); setResult(null); }}>
                {wb.SheetNames.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">Biasanya "raw" atau "step1_edit raw"</p>
            </div>
          )}
        </section>

        {/* Langkah 2 */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-blue-800 mb-3">
            <Settings2 className="w-4 h-4" /> Langkah 2 · Tetapan stesen &amp; convert MSL
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className={label}>Stesen (Kod tempat)</label>
              <select className={field} value={stnIdx} onChange={(e) => pickStation(Number(e.target.value))}>
                {STAP_STATIONS.map((s, i) => (
                  <option key={s.kod} value={i}>
                    {s.no}. {s.kod} ({s.nama})
                  </option>
                ))}
              </select>
            </div>
            {(
              [
                ['STAP_NEGERI', negeri, setNegeri, ''],
                ['STAP_STESEN', stesen, setStesen, ''],
                ['STAP_ID', sid, setSid, 'Ikut nombor kod tempat stesen'],
                ['Tahun', year, setYear, ''],
                ['Nilai beza DL ke MSL (cm)', msl, setMsl,
                  mslSrc === 'raw' ? 'Dibaca daripada fail raw (step2_convert msl, AH4). Portal = raw − nilai ini'
                    : mslSrc === 'simpanan' ? 'Nilai simpanan stesen (fail raw tiada nilai MSL), sila semak'
                    : 'Tiada nilai MSL untuk stesen ini, sila isi'],
                ['Perbani: STAP_SM (cm)', sm, (n: number) => {
                  setSm(n);
                  try { localStorage.setItem(SM_KEY, JSON.stringify({ ...savedSm(), [station.kod]: n })); } catch { /* abaikan */ }
                },
                  savedSm()[station.kod] !== undefined && savedSm()[station.kod] !== STATION_DEFAULTS[station.kod]?.sm
                    ? 'Nilai yang anda isi sebelum ini (disimpan dalam pelayar), berbeza daripada paras banjir jadual'
                    : STATION_DEFAULTS[station.kod]?.sm !== undefined ? 'Paras banjir stesen (jadual pembahagian penyediaan ramalan 2027)'
                    : 'Nilai tetap stesen (tiada dalam raw, sama setiap tahun): salin lajur STAP_SM fail perbani tahun lepas, sila isi. Disimpan untuk kali seterusnya'],
              ] as [string, number, (n: number) => void, string][]
            ).map(([l, v, set, hint]) => (
              <div key={l}>
                <label className={label}>{l}</label>
                <input type="number" className={field} value={v} onChange={(e) => set(Number(e.target.value))} />
                {hint && <p className={`text-[11px] mt-1 ${/sila (isi|semak)/.test(hint) ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>{hint}</p>}
              </div>
            ))}
          </div>
          {mslWarnings.length > 0 && (
            <div className="mt-3 space-y-1">
              {mslWarnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs rounded-md bg-red-50 text-red-700 px-3 py-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {w}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                {rawMsl !== undefined && msl !== rawMsl && (
                  <button onClick={() => { setMsl(rawMsl); setMslSrc('raw'); }} className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold hover:bg-red-700">
                    Guna MSL daripada raw ({rawMsl})
                  </button>
                )}
                {STATION_DEFAULTS[station.kod]?.sm !== undefined && sm !== STATION_DEFAULTS[station.kod]!.sm && (
                  <button
                    onClick={() => {
                      const d = STATION_DEFAULTS[station.kod]!.sm!;
                      setSm(d);
                      try { const s = savedSm(); delete s[station.kod]; localStorage.setItem(SM_KEY, JSON.stringify(s)); } catch { /* abaikan */ }
                    }}
                    className="px-3 py-1.5 rounded-md border border-red-600 text-red-700 text-xs font-semibold hover:bg-red-50"
                  >
                    Guna STAP_SM paras banjir ({STATION_DEFAULTS[station.kod]!.sm})
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="mt-3">
            <label className={label}>Perbani: STAP_KETINGGIAN</label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['msl', `Aras MSL (raw − ${msl})`],
                  ['dl', 'Aras datum carta / DL (sama nilai MAX Excel convert)'],
                ] as ['msl' | 'dl', string][]
              ).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => { setDatum(k); try { localStorage.setItem(DATUM_KEY, k); } catch { /* abaikan */ } }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${datum === k ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Kiraan ikut formula Excel convert: susunan ikut grid raw, H/L ikut ketinggian berbanding rekod sebelum & selepas, rekod jam-teks atau jam + minit + tinggi = 0
            tercicir, sel jam kosong = jam 0 (lihat amaran). Perbani: aras tertinggi setiap bulan ({datum === 'dl' ? 'DL, tanpa tolak MSL' : `MSL = DL − ${msl}`}); STATUS 2 untuk bulan pertama yang
            mencapai nilai paling tinggi, lain-lain STATUS 1.
          </p>
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={run}
              disabled={!wb}
              className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold shadow-sm hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed"
            >
              Jana output
            </button>
            {error && <span className="text-xs text-red-600">{error}</span>}
          </div>
        </section>

        {/* Langkah 3 & 4 */}
        {result && files && stats && table && (
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-blue-800 mb-3">
              <Table className="w-4 h-4" /> Langkah 3 &amp; 4 · Hasil
            </h2>
            <div className="flex flex-wrap gap-3 mb-3">
              {stats.map(([v, l]) => (
                <div key={l} className="bg-slate-50 rounded-lg px-4 py-2 min-w-[110px]">
                  <div className="text-lg font-bold text-blue-800 tabular-nums">{v}</div>
                  <div className="text-[11px] text-slate-500">{l}</div>
                </div>
              ))}
            </div>
            <div className="space-y-1 mb-4">
              {result.warnings.length ? (
                result.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs rounded-md bg-amber-50 text-amber-800 px-3 py-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {w}
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-2 text-xs rounded-md bg-emerald-50 text-emerald-800 px-3 py-2">
                  <CheckCircle2 className="w-4 h-4" /> Tiada masalah ditemui dalam data raw.
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              <button onClick={downloadAll} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800">
                <Download className="w-4 h-4" /> Muat turun semua
              </button>
              {(
                [
                  [names.mypsgsurut, () => download(names.mypsgsurut, files.mypsgsurut)],
                  [names.portal, () => download(names.portal, files.portal)],
                  [names.perbani, () => download(names.perbani, files.perbani)],
                ] as [string, () => void][]
              ).map(([n, fn]) => (
                <button key={n} onClick={fn} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-700 text-blue-700 text-xs font-semibold hover:bg-blue-50">
                  <Download className="w-3.5 h-3.5" /> {n}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-4 -mt-2">
              <button
                onClick={buildCheckXlsx}
                disabled={xlsxBusy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400 text-slate-700 text-xs font-semibold hover:bg-slate-100"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> {xlsxBusy ? 'Menjana…' : `Excel semakan (convert): ${names.xlsx}`}
              </button>
              <span className="text-[11px] text-slate-500">Pilihan, untuk semak proses daripada raw sahaja. Bukan output akhir. Susunan sama seperti fail contoh (20 sheet); formula dikira semula bila dibuka dalam Excel.</span>
            </div>
            <div className="flex gap-1 mb-2">
              {(['mypsgsurut', 'portal', 'perbani'] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${tab === t ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  {t === 'portal' ? 'hlw portal' : t}
                </button>
              ))}
            </div>
            <div className="max-h-[440px] overflow-auto border border-slate-200 rounded-lg">
              <table className="w-full text-[11px] font-mono tabular-nums">
                <thead className="sticky top-0 bg-slate-100">
                  <tr>
                    <th className="px-2 py-1.5 text-slate-500">#</th>
                    {table.head.map((h, i) => (
                      <th key={i} className="px-2 py-1.5 text-slate-700 whitespace-nowrap">{h || '(kosong)'}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.body.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100 hover:bg-blue-50/40">
                      <td className="px-2 py-0.5 text-right text-slate-400">{i + 1}</td>
                      {r.map((c, j) => (
                        <td
                          key={j}
                          className={`px-2 py-0.5 text-right whitespace-nowrap ${
                            c === 'H' ? 'text-blue-700 font-bold' : c === 'L' ? 'text-amber-700 font-bold' : ''
                          }`}
                        >
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Lajur fail perbani: {PERBANI_HEADER.join(', ')}. Semua pemprosesan berlaku dalam pelayar, tiada data dihantar keluar.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
