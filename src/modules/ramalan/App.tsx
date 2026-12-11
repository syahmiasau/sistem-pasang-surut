/**
 * Modul Ramalan STAP
 * Langkah: 1. Raw (jadual ramalan HLW, datum carta) → 2. Convert (MSL) → 3. MyPasangSurut (CSV) → 4. Portal (HLW & Perbani).
 * Semua pemprosesan berlaku dalam pelayar.
 */

import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Settings2, Table, Upload, Waves } from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  PERBANI_HEADER, STATION_DEFAULTS, STAP_HEADER, STAP_PLACEHOLDER, STAP_STATIONS, Tide, mypsgsurutCsv, mypsgsurutRows,
  outputNames, parseRaw, perbaniCsv, perbaniRows, portalCsv, portalRows,
} from './ramalan.ts';

type Tab = 'mypsgsurut' | 'portal' | 'perbani';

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
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('mypsgsurut');
  const [result, setResult] = useState<{ tides: Tide[]; warnings: string[] } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const station = STAP_STATIONS[stnIdx];
  const opt = { id: sid, negeri, stesen, msl, sm };
  const names = outputNames(station, year);

  const pickStation = (i: number) => {
    setStnIdx(i);
    setNegeri(STAP_STATIONS[i].negeri);
    setStesen(STAP_STATIONS[i].stesen);
    setSid(STAP_STATIONS[i].no);
    const def = STATION_DEFAULTS[STAP_STATIONS[i].kod];
    if (def) {
      setMsl(def.msl);
      if (def.sm !== undefined) setSm(def.sm);
    }
    setResult(null);
  };

  const loadFile = async (f: File) => {
    setError('');
    setResult(null);
    setFileName(f.name);
    const y = f.name.match(/(20\d\d)/);
    if (y) setYear(Number(y[1]));
    const low = f.name.toLowerCase();
    const si = STAP_STATIONS.findIndex((s) => new RegExp(`(^|[^a-z])${s.kod.toLowerCase()}([^a-z]|$)`).test(low));
    if (si >= 0) pickStation(si);
    try {
      const book = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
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
  }, [result, sid, negeri, stesen, msl, sm]);

  /** Excel semakan (convert): langkah proses daripada raw, untuk semakan sahaja (bukan output akhir) */
  const buildCheckXlsx = () => {
    if (!result) return;
    const out = XLSX.utils.book_new();
    const conv = [
      ['TARIKH', 'BULAN', 'TAHUN', 'JAM', 'MINIT', 'KETINGGIAN RAW (DL, cm)', `KETINGGIAN MSL (raw − ${msl})`, 'TYPE'],
      ...result.tides.map((t) => [t.d, t.mo, t.y, t.h, t.mi, t.ht, t.ht - msl, t.type]),
    ];
    XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet(conv), 'convert');
    XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet([[...PERBANI_HEADER], ...perbaniRows(result.tides, opt)]), 'perbani');
    XLSX.utils.book_append_sheet(
      out,
      XLSX.utils.aoa_to_sheet([[...STAP_HEADER, 'TYPE'], STAP_PLACEHOLDER, ...mypsgsurutRows(result.tides, opt)]),
      'mypsgsurut',
    );
    XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet([STAP_HEADER, STAP_PLACEHOLDER, ...portalRows(result.tides, opt)]), 'portal');
    const info = [
      ['Fail raw', fileName], ['Sheet', sheet], ['Stesen', `${station.no}. ${station.kod} (${station.nama})`],
      ['STAP_ID', sid], ['STAP_NEGERI', negeri], ['STAP_STESEN', stesen], ['Tahun', year], ['Beza DL ke MSL (cm)', msl], ['STAP_SM', sm],
      [], ['Amaran'], ...(result.warnings.length ? result.warnings.map((w) => [w]) : [['Tiada']]),
    ];
    XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet(info), 'tetapan & amaran');
    const buf = XLSX.write(out, { bookType: 'xlsx', type: 'array' });
    download(names.xlsx, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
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
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white flex items-center justify-center shadow">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Ramalan STAP</h1>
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
                ['Nilai beza DL ke MSL (cm)', msl, setMsl, STATION_DEFAULTS[station.kod] ? 'Ketinggian portal = raw − nilai ini' : 'Tiada nilai simpanan untuk stesen ini, sila semak'],
                ['Perbani: STAP_SM (cm)', sm, setSm, STATION_DEFAULTS[station.kod]?.sm !== undefined ? '' : 'Tiada nilai simpanan untuk stesen ini, sila semak'],
              ] as [string, number, (n: number) => void, string][]
            ).map(([l, v, set, hint]) => (
              <div key={l}>
                <label className={label}>{l}</label>
                <input type="number" className={field} value={v} onChange={(e) => set(Number(e.target.value))} />
                {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Perbani: air pasang tertinggi setiap bulan (datum MSL). STATUS 2 untuk bulan pertama yang mencapai nilai paling tinggi, lain-lain STATUS 1.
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400 text-slate-700 text-xs font-semibold hover:bg-slate-100"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel semakan (convert): {names.xlsx}
              </button>
              <span className="text-[11px] text-slate-500">Pilihan, untuk semak proses daripada raw sahaja. Bukan output akhir.</span>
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
