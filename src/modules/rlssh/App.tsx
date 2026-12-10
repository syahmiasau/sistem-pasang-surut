/**
 * Modul RLS → SH
 * Tukar fail mentah RLS (bacaan setiap minit, nilai meter) kepada fail SH (format SHD JUPEM, satu fail SH bagi setiap
 * fail RLS) sebelum dihantar atau diproses dalam Cerapan vs Ramalan.
 *  1. Semak spike: beza bacaan bersebelahan tidak boleh melebihi had (lalai 9 cm); betulkan / abaikan.
 *  2. Data sejam: bacaan TEPAT pada HH:00:00; boleh disunting.
 *  3. Pratonton & muat turun SH.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Copy, Download, Eye, FileText, RotateCcw, Settings2, Table, Trash2, Upload, Sparkles, Waves, X,
} from 'lucide-react';
import {
  RlsParseResult, RlsReading, RlsUnit, SpikeGroup, applyCorrections, buildHourly, detectSpikes, isCompleteDay,
  parseRls, shFileName, suggestHourFill, toShText,
} from './rls.ts';

interface RlsFile {
  id: string;
  name: string;
  text: string;
  parsed: RlsParseResult;
  /** Pembetulan bacaan minit: indeks → nilai baharu (cm) atau null */
  corrections: Map<number, number | null>;
  /** Kumpulan spike yang disahkan OK (indeks mula) */
  ignored: Set<number>;
  /** Suntingan nilai sejam: "YYYY-MM-DD|h" → nilai (cm) atau null */
  hourOverrides: Map<string, number | null>;
  /** Hari yang tidak dimasukkan ke dalam SH */
  excludedDays: Set<string>;
}

type Tab = 'spike' | 'hourly' | 'sh';

const LS_STATION = 'rlssh.stationId';
const LS_THRESHOLD = 'rlssh.threshold';
const lsGet = (k: string, d: string) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};
const lsSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* abaikan */
  }
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtTime = (r: RlsReading) => `${pad2(r.d)}/${pad2(r.m)}/${r.y} ${pad2(r.hh)}:${pad2(r.mm)}${r.ss ? ':' + pad2(r.ss) : ''}`;
const fmtVal = (v: number | null | undefined) => (v === null || v === undefined ? '—' : String(v));
const hourKey = (date: string, h: number) => `${date}|${h}`;

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Kira semua hasil terbitan bagi satu fail */
function analyse(f: RlsFile, threshold: number) {
  const values = applyCorrections(f.parsed.readings, f.corrections);
  const groups = detectSpikes(values, threshold);
  const open = groups.filter((g) => !f.ignored.has(g.start));
  const baseDays = buildHourly(f.parsed.readings, values);
  const days = baseDays.map((d) => {
    const hours = d.hours.map((v, h) => {
      const k = hourKey(d.date, h);
      return f.hourOverrides.has(k) ? (f.hourOverrides.get(k) as number | null) : v;
    });
    return { ...d, hours, base: d.hours };
  });
  const withData = days.filter((d) => d.hours.some((v) => v !== null));
  const included = withData.filter((d) => !f.excludedDays.has(d.date));
  const missingHours = included.reduce((a, d) => a + d.hours.filter((v) => v === null).length, 0);
  return { values, groups, open, days: withData, included, missingHours };
}

/* ---------------- Graf bacaan minit ---------------- */

function MinuteChart({
  readings,
  values,
  from,
  to,
  flagged,
  highlight,
}: {
  readings: RlsReading[];
  values: (number | null)[];
  from: number;
  to: number;
  flagged: Set<number>;
  highlight?: [number, number];
}) {
  const W = 1000;
  const H = 240;
  const P = { l: 46, r: 10, t: 10, b: 26 };
  const idx: number[] = [];
  for (let i = Math.max(0, from); i <= Math.min(readings.length - 1, to); i++) idx.push(i);
  const vals = idx.map((i) => values[i]).filter((v): v is number => v !== null);
  if (idx.length < 2 || vals.length === 0) {
    return <div className="h-[240px] flex items-center justify-center text-xs text-slate-400">Tiada bacaan untuk dipaparkan</div>;
  }
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi - lo < 10) {
    lo -= 5;
    hi += 5;
  }
  const x = (k: number) => P.l + ((W - P.l - P.r) * k) / (idx.length - 1);
  const y = (v: number) => P.t + ((H - P.t - P.b) * (hi - v)) / (hi - lo);
  // garisan dipecahkan pada bacaan kosong
  const segs: string[] = [];
  let cur = '';
  idx.forEach((i, k) => {
    const v = values[i];
    if (v === null) {
      if (cur) segs.push(cur);
      cur = '';
    } else cur += `${cur ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)} `;
  });
  if (cur) segs.push(cur);
  const ticks = 6;
  const labelEvery = Math.max(1, Math.floor(idx.length / ticks));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[240px]" role="img" aria-label="Graf bacaan minit">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const v = lo + (hi - lo) * f;
        return (
          <g key={f}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
            <text x={P.l - 6} y={y(v) + 3} fontSize="10" textAnchor="end" fill="#64748b">
              {Math.round(v)}
            </text>
          </g>
        );
      })}
      {highlight && (
        <rect
          x={x(Math.max(0, highlight[0] - from)) - 4}
          width={Math.max(8, x(Math.min(idx.length - 1, highlight[1] - from)) - x(Math.max(0, highlight[0] - from)) + 8)}
          y={P.t}
          height={H - P.t - P.b}
          fill="#fde68a"
          opacity={0.5}
        />
      )}
      {segs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#2563eb" strokeWidth={1.4} />
      ))}
      {idx.map((i, k) => {
        const v = values[i];
        if (v === null) return null;
        const r = readings[i];
        if (flagged.has(i)) return <circle key={i} cx={x(k)} cy={y(v)} r={4} fill="#e11d48" />;
        if (r.mm === 0 && r.ss === 0) return <circle key={i} cx={x(k)} cy={y(v)} r={2.6} fill="#0f172a" />;
        return null;
      })}
      {idx.map((i, k) =>
        k % labelEvery === 0 ? (
          <text key={'t' + i} x={x(k)} y={H - 8} fontSize="10" textAnchor="middle" fill="#64748b">
            {pad2(readings[i].hh)}:{pad2(readings[i].mm)}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/* ---------------- Sel jadual sejam (boleh disunting) ---------------- */

function HourCell({
  value,
  base,
  overridden,
  onCommit,
}: {
  value: number | null;
  base: number | null;
  overridden: boolean;
  onCommit: (v: number | null | undefined) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const bg = overridden ? 'bg-amber-100' : value === null ? 'bg-rose-100' : '';
  return (
    <td className={`border border-slate-300 p-0 ${bg}`}>
      <input
        value={draft ?? (value === null ? '' : String(value))}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          if (draft === null) return;
          const t = draft.trim();
          setDraft(null);
          if (t === '') onCommit(base === null ? undefined : null);
          else if (/^-?\d+(\.\d+)?$/.test(t)) {
            const v = Math.round(Number(t));
            onCommit(v === base ? undefined : v);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') {
            setDraft(null);
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="w-full min-w-[30px] bg-transparent text-center text-[11px] tabular-nums py-1 focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500"
        title={overridden ? `Disunting (asal: ${fmtVal(base)})` : value === null ? 'Tiada bacaan tepat HH:00:00' : undefined}
        aria-label="Nilai sejam (cm)"
      />
    </td>
  );
}

/* ---------------- Aplikasi ---------------- */

export default function RlsShApp() {
  const [files, setFiles] = useState<RlsFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('spike');
  const [stationId, setStationId] = useState<string>(() => lsGet(LS_STATION, ''));
  const [threshold, setThreshold] = useState<number>(() => Number(lsGet(LS_THRESHOLD, '9')) || 9);
  const [unit, setUnit] = useState<RlsUnit>('auto');
  const [focus, setFocus] = useState<number | null>(null);
  const [chartDay, setChartDay] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ start: number; vals: string[] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => lsSet(LS_STATION, stationId), [stationId]);
  useEffect(() => lsSet(LS_THRESHOLD, String(threshold)), [threshold]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Tukar unit → baca semula semua fail (pembetulan dikosongkan kerana nilai berubah)
  useEffect(() => {
    setFiles((fs) =>
      fs.map((f) => ({ ...f, parsed: parseRls(f.text, unit), corrections: new Map(), ignored: new Set(), hourOverrides: new Map() })),
    );
  }, [unit]);

  const summaries = useMemo(() => new Map(files.map((f) => [f.id, analyse(f, threshold)])), [files, threshold]);
  const active = files.find((f) => f.id === activeId) ?? null;
  const A = active ? summaries.get(active.id)! : null;

  const update = (fn: (f: RlsFile) => RlsFile) => {
    if (!active) return;
    setFiles((fs) => fs.map((f) => (f.id === active.id ? fn(f) : f)));
  };

  const addFiles = (list: FileList | File[]) => {
    const arr = Array.from(list);
    if (arr.length === 0) return;
    Promise.all(arr.map((file) => file.text().then((text) => ({ file, text })))).then((res) => {
      const added: RlsFile[] = [];
      const failed: string[] = [];
      for (const { file, text } of res) {
        const parsed = parseRls(text, unit);
        if (parsed.readings.length === 0) {
          failed.push(file.name);
          continue;
        }
        added.push({
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          text,
          parsed,
          corrections: new Map(),
          ignored: new Set(),
          hourOverrides: new Map(),
          excludedDays: new Set(),
        });
      }
      added.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      setFiles((fs) => [...fs, ...added]);
      if (added.length && !activeId) setActiveId(added[0].id);
      setToast(
        `${added.length} fail RLS dimuatkan` + (failed.length ? ` · ${failed.length} fail tidak dikenali: ${failed.join(', ')}` : ''),
      );
    });
  };

  const flagged = useMemo(() => {
    const s = new Set<number>();
    A?.open.forEach((g) => {
      for (let i = g.start; i <= g.end; i++) s.add(i);
    });
    return s;
  }, [A]);

  const applySuggestion = (g: SpikeGroup) => {
    if (!g.suggestion) return;
    update((f) => {
      const c = new Map(f.corrections);
      g.suggestion!.forEach((v, k) => c.set(g.start + k, v));
      return { ...f, corrections: c };
    });
  };
  const applyAllSpikes = () => {
    if (!A) return;
    const list = A.open.filter((g) => g.kind === 'spike' && g.suggestion);
    update((f) => {
      const c = new Map(f.corrections);
      list.forEach((g) => g.suggestion!.forEach((v, k) => c.set(g.start + k, v)));
      return { ...f, corrections: c };
    });
    setToast(`${list.length} spike dibetulkan dengan interpolasi`);
  };
  const ignoreGroup = (g: SpikeGroup) => update((f) => ({ ...f, ignored: new Set(f.ignored).add(g.start) }));
  const undoCorrection = (i: number) =>
    update((f) => {
      const c = new Map(f.corrections);
      c.delete(i);
      return { ...f, corrections: c };
    });
  const saveEdit = () => {
    if (!editing) return;
    const vals = editing.vals.map((t) => (t.trim() === '' ? null : Math.round(Number(t))));
    if (vals.some((v) => v !== null && !Number.isFinite(v))) {
      setToast('Nilai tidak sah — masukkan nombor (cm) atau biarkan kosong');
      return;
    }
    update((f) => {
      const c = new Map(f.corrections);
      vals.forEach((v, k) => c.set(editing.start + k, v));
      return { ...f, corrections: c };
    });
    setEditing(null);
  };

  const setHour = (date: string, h: number, v: number | null | undefined) =>
    update((f) => {
      const o = new Map(f.hourOverrides);
      if (v === undefined) o.delete(hourKey(date, h));
      else o.set(hourKey(date, h), v);
      return { ...f, hourOverrides: o };
    });
  const resetDay = (date: string) =>
    update((f) => {
      const o = new Map(f.hourOverrides);
      for (let h = 0; h < 24; h++) o.delete(hourKey(date, h));
      return { ...f, hourOverrides: o };
    });
  const toggleDay = (date: string) =>
    update((f) => {
      const s = new Set(f.excludedDays);
      if (s.has(date)) s.delete(date);
      else s.add(date);
      return { ...f, excludedDays: s };
    });
  const fillMissingHours = () => {
    if (!active || !A) return;
    let filled = 0;
    let left = 0;
    const o = new Map(active.hourOverrides);
    A.included.forEach((d) =>
      d.hours.forEach((v, h) => {
        if (v !== null) return;
        const s = suggestHourFill(active.parsed.readings, A.values, d.y, d.m, d.d, h, 5);
        if (s === null) left++;
        else {
          o.set(hourKey(d.date, h), s);
          filled++;
        }
      }),
    );
    update((f) => ({ ...f, hourOverrides: o }));
    setToast(`${filled} jam kosong diisi daripada bacaan terdekat (±5 minit)` + (left ? ` · ${left} jam masih kosong` : ''));
  };

  const shText = active && A ? toShText(A.included, stationId) : '';
  const downloadAll = () => {
    files.forEach((f, i) => {
      const s = summaries.get(f.id)!;
      setTimeout(() => download(shFileName(f.name), toShText(s.included, stationId)), i * 400);
    });
  };

  // Julat graf
  const readings = active?.parsed.readings ?? [];
  let chartFrom = 0;
  let chartTo = -1;
  let highlight: [number, number] | undefined;
  if (active && A) {
    if (focus !== null) {
      const g = A.groups.find((x) => x.start === focus);
      chartFrom = focus - 90;
      chartTo = focus + 90;
      if (g) highlight = [g.start, g.end];
    } else {
      const day = chartDay ?? readings[0]?.date;
      const first = readings.findIndex((r) => r.date === day);
      let last = first;
      while (last + 1 < readings.length && readings[last + 1].date === day) last++;
      chartFrom = first;
      chartTo = last;
    }
  }
  const dayList = useMemo(() => Array.from(new Set(readings.map((r) => r.date))), [readings]);

  const correctionList = active ? Array.from(active.corrections.entries()).sort((a, b) => a[0] - b[0]) : [];
  const card = 'bg-white rounded-xl border border-slate-200 shadow-sm';
  const tabBtn = (t: Tab) =>
    `px-3 py-2 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition ${
      tab === t ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div
      className="flex-1 bg-slate-100 flex flex-col"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        addFiles(e.dataTransfer.files);
      }}
    >
      {/* Bar atas */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 mr-auto">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-lime-500 to-emerald-700 text-white flex items-center justify-center">
              <Waves className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <h1 className="text-base font-bold text-slate-900">RLS → SH</h1>
              <p className="text-[11px] text-slate-500">Tukar data mentah RLS kepada fail SH (format SHD) — semak spike & data sejam</p>
            </div>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            Kod stesen
            <input
              value={stationId}
              onChange={(e) => setStationId(e.target.value.replace(/[^\w-]/g, ''))}
              placeholder="cth. 74061"
              className="w-24 px-2 py-1 border border-slate-300 rounded-md text-xs font-mono"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-600" title="Beza maksimum dibenarkan antara dua bacaan bersebelahan">
            Had spike
            <input
              type="number"
              min={1}
              max={100}
              value={threshold}
              onChange={(e) => setThreshold(Math.max(1, Number(e.target.value) || 9))}
              className="w-14 px-2 py-1 border border-slate-300 rounded-md text-xs"
            />
            cm
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <Settings2 className="w-3.5 h-3.5" /> Unit fail
            <select value={unit} onChange={(e) => setUnit(e.target.value as RlsUnit)} className="px-1.5 py-1 border border-slate-300 rounded-md text-xs">
              <option value="auto">Auto</option>
              <option value="m">Meter</option>
              <option value="cm">Sentimeter</option>
            </select>
          </label>
          <button
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" /> Muat naik RLS
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".csv,.CSV,.txt,.TXT,.rls,.RLS"
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl max-w-md">{toast}</div>
      )}

      {files.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <button
            onClick={() => inputRef.current?.click()}
            className={`w-full max-w-xl rounded-2xl border-2 border-dashed p-12 text-center transition ${
              dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-white hover:border-blue-400'
            }`}
          >
            <Upload className="w-10 h-10 text-blue-500 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">Seret fail RLS ke sini atau klik untuk pilih</p>
            <p className="text-xs text-slate-500 mt-1">Boleh pilih banyak fail sekaligus. Setiap fail RLS menjadi satu fail SH.</p>
            <p className="text-[11px] text-slate-400 mt-3 font-mono">2024.11.28;00:01:00;3.12 · 2026.02.04,12:26:00,2.91 · --- = tiada bacaan</p>
          </button>
        </div>
      ) : (
        <div className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
          {/* Senarai fail */}
          <aside className={`${card} p-2 h-fit`}>
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Fail RLS ({files.length})</span>
              <button onClick={downloadAll} className="text-[11px] font-semibold text-blue-700 hover:underline flex items-center gap-1" title="Muat turun semua fail SH (setiap fail berasingan)">
                <Download className="w-3.5 h-3.5" /> Semua SH
              </button>
            </div>
            <ul className="space-y-1">
              {files.map((f) => {
                const s = summaries.get(f.id)!;
                const r = f.parsed.readings;
                const ok = s.open.length === 0;
                return (
                  <li key={f.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveId(f.id);
                        setFocus(null);
                        setChartDay(null);
                        setEditing(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && setActiveId(f.id)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 cursor-pointer border ${
                        f.id === activeId ? 'bg-blue-50 border-blue-300' : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-800 truncate" title={f.name}>{f.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {r[0].date} → {r[r.length - 1].date} · {s.included.length} hari
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className={`text-[10px] px-1.5 rounded ${ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                              {ok ? 'Tiada spike' : `${s.open.length} spike`}
                            </span>
                            {s.missingHours > 0 && (
                              <span className="text-[10px] px-1.5 rounded bg-amber-100 text-amber-800">{s.missingHours} jam kosong</span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setFiles((fs) => fs.filter((x) => x.id !== f.id));
                            if (activeId === f.id) setActiveId(null);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Buang fail"
                          aria-label={`Buang ${f.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Kandungan fail aktif */}
          {!active || !A ? (
            <div className={`${card} p-10 text-center text-sm text-slate-500`}>Pilih fail di sebelah kiri.</div>
          ) : (
            <section className="space-y-4 min-w-0">
              {/* Ringkasan */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  ['Bacaan', active.parsed.readings.length.toLocaleString('ms-MY')],
                  ['Bacaan kosong (---)', A.values.filter((v) => v === null).length.toLocaleString('ms-MY')],
                  ['Spike belum disemak', String(A.open.length)],
                  ['Hari dalam SH', String(A.included.length)],
                  ['Jam kosong', String(A.missingHours)],
                ].map(([k, v]) => (
                  <div key={k} className={`${card} px-3 py-2`}>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k}</div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums">{v}</div>
                  </div>
                ))}
              </div>
              {active.parsed.badLines.length > 0 && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2">
                  {active.parsed.badLines.length} baris tidak dapat dibaca dan diabaikan (cth. baris {active.parsed.badLines[0].line}:{' '}
                  <code>{active.parsed.badLines[0].text}</code>)
                </div>
              )}

              <div className={`${card} p-1.5 flex flex-wrap gap-1`}>
                <button className={tabBtn('spike')} onClick={() => setTab('spike')}>
                  <AlertTriangle className="w-4 h-4" /> 1. Semak Spike {A.open.length > 0 && <span className="bg-rose-500 text-white rounded px-1">{A.open.length}</span>}
                </button>
                <button className={tabBtn('hourly')} onClick={() => setTab('hourly')}>
                  <Table className="w-4 h-4" /> 2. Data Sejam
                </button>
                <button className={tabBtn('sh')} onClick={() => setTab('sh')}>
                  <FileText className="w-4 h-4" /> 3. Fail SH
                </button>
              </div>

              {tab === 'spike' && (
                <>
                  <div className={`${card} p-3`}>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-700">
                        {focus !== null ? 'Graf sekitar spike (±90 bacaan)' : 'Graf bacaan harian'}
                      </span>
                      {focus === null ? (
                        <select
                          value={chartDay ?? dayList[0]}
                          onChange={(e) => setChartDay(e.target.value)}
                          className="text-xs border border-slate-300 rounded px-1.5 py-0.5"
                        >
                          {dayList.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      ) : (
                        <button onClick={() => setFocus(null)} className="text-xs text-blue-700 hover:underline flex items-center gap-1">
                          <X className="w-3 h-3" /> Kembali ke graf harian
                        </button>
                      )}
                      <span className="ml-auto text-[10px] text-slate-500 flex items-center gap-3">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-600" /> spike</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-900" /> HH:00 (sejam)</span>
                      </span>
                    </div>
                    <MinuteChart readings={readings} values={A.values} from={chartFrom} to={chartTo} flagged={flagged} highlight={highlight} />
                  </div>

                  <div className={card}>
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-200">
                      <span className="text-xs font-bold text-slate-700">
                        Bacaan bersebelahan berbeza lebih daripada {threshold} cm
                      </span>
                      {A.open.some((g) => g.kind === 'spike') && (
                        <button onClick={applyAllSpikes} className="ml-auto px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> Betulkan semua spike (interpolasi)
                        </button>
                      )}
                    </div>
                    {A.open.length === 0 ? (
                      <div className="p-6 text-center text-sm text-emerald-700 flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-5 h-5" /> Tiada spike — semua bacaan bersebelahan berbeza ≤ {threshold} cm.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 text-slate-600">
                            <tr>
                              {['Masa', 'Sebelum', 'Nilai disyaki', 'Selepas', 'Beza maks', 'Jenis', 'Cadangan', 'Tindakan'].map((h) => (
                                <th key={h} className="text-left px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {A.open.slice(0, 300).map((g) => {
                              const r = readings[g.start];
                              const sus = A.values.slice(g.start, g.end + 1);
                              const isEditing = editing?.start === g.start;
                              return (
                                <tr key={g.start} className={`border-t border-slate-100 ${focus === g.start ? 'bg-amber-50' : ''}`}>
                                  <td className="px-3 py-1.5 whitespace-nowrap font-mono">{fmtTime(r)}</td>
                                  <td className="px-3 py-1.5 tabular-nums">{fmtVal(A.values[g.start - 1])}</td>
                                  <td className="px-3 py-1.5 tabular-nums font-bold text-rose-700">
                                    {isEditing ? (
                                      <span className="flex gap-1">
                                        {editing.vals.map((t, k) => (
                                          <input
                                            key={k}
                                            value={t}
                                            autoFocus={k === 0}
                                            onChange={(e) =>
                                              setEditing({ ...editing, vals: editing.vals.map((x, j) => (j === k ? e.target.value : x)) })
                                            }
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') saveEdit();
                                              if (e.key === 'Escape') setEditing(null);
                                            }}
                                            className="w-14 border border-blue-400 rounded px-1 py-0.5 text-slate-900 font-normal"
                                            aria-label="Nilai baharu (cm)"
                                          />
                                        ))}
                                      </span>
                                    ) : (
                                      sus.map(fmtVal).join(', ')
                                    )}
                                  </td>
                                  <td className="px-3 py-1.5 tabular-nums">{fmtVal(A.values[g.end + 1])}</td>
                                  <td className="px-3 py-1.5 tabular-nums">{g.maxDiff} cm</td>
                                  <td className="px-3 py-1.5">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${g.kind === 'spike' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                                      {g.kind === 'spike' ? 'Spike' : 'Lompatan'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-1.5 tabular-nums">{g.suggestion ? g.suggestion.join(', ') : 'Semak manual'}</td>
                                  <td className="px-3 py-1.5">
                                    <div className="flex flex-wrap gap-1">
                                      {isEditing ? (
                                        <>
                                          <button onClick={saveEdit} className="px-2 py-0.5 rounded bg-blue-600 text-white font-semibold">Simpan</button>
                                          <button onClick={() => setEditing(null)} className="px-2 py-0.5 rounded bg-slate-100">Batal</button>
                                        </>
                                      ) : (
                                        <>
                                          {g.suggestion && (
                                            <button onClick={() => applySuggestion(g)} className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold">Guna cadangan</button>
                                          )}
                                          <button
                                            onClick={() =>
                                              setEditing({ start: g.start, vals: (g.suggestion ?? sus).map((v) => (v === null ? '' : String(v))) })
                                            }
                                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200"
                                          >
                                            Sunting
                                          </button>
                                          <button onClick={() => ignoreGroup(g)} className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200" title="Data ini betul — jangan tanda sebagai spike">
                                            Abaikan
                                          </button>
                                          <button onClick={() => setFocus(g.start)} className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200" title="Lihat dalam graf" aria-label="Lihat dalam graf">
                                            <Eye className="w-3.5 h-3.5" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {A.open.length > 300 && (
                          <p className="text-[11px] text-slate-500 px-3 py-2">300 pertama dipaparkan daripada {A.open.length}. Semak tetapan unit atau had spike.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {(correctionList.length > 0 || active.ignored.size > 0) && (
                    <div className={`${card} p-3`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">Pembetulan dibuat ({correctionList.length})</span>
                        {active.ignored.size > 0 && (
                          <button onClick={() => update((f) => ({ ...f, ignored: new Set() }))} className="ml-auto text-[11px] text-blue-700 hover:underline">
                            Tunjuk semula {active.ignored.size} yang diabaikan
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {correctionList.map(([i, v]) => (
                          <span key={i} className="text-[11px] bg-amber-50 border border-amber-200 rounded px-2 py-0.5 flex items-center gap-1.5">
                            <span className="font-mono">{fmtTime(readings[i])}</span>
                            <span className="tabular-nums">{fmtVal(readings[i].cm)} → <b>{fmtVal(v)}</b></span>
                            <button onClick={() => undoCorrection(i)} className="text-slate-400 hover:text-rose-600" title="Batal pembetulan" aria-label="Batal pembetulan">
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {tab === 'hourly' && (
                <div className={card}>
                  <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-700">Bacaan sejam (cm) — tepat pada HH:00:00</span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-2">
                      <span className="px-1.5 bg-rose-100 rounded">kosong</span>
                      <span className="px-1.5 bg-amber-100 rounded">disunting</span>
                      Klik sel untuk menyunting.
                    </span>
                    {A.missingHours > 0 && (
                      <button onClick={fillMissingHours} className="ml-auto px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1" title="Purata bacaan terdekat sebelum & selepas dalam ±5 minit">
                        <Sparkles className="w-3.5 h-3.5" /> Isi jam kosong (±5 minit)
                      </button>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="text-center border-collapse">
                      <thead className="bg-slate-50 text-[10px] text-slate-600">
                        <tr>
                          <th className="border border-slate-300 px-1.5 py-1" title="Masukkan dalam SH">SH</th>
                          <th className="border border-slate-300 px-2 py-1 whitespace-nowrap">Tarikh</th>
                          {Array.from({ length: 24 }, (_, h) => (
                            <th key={h} className="border border-slate-300 px-0.5 py-1 min-w-[32px]">{h}</th>
                          ))}
                          <th className="border border-slate-300 px-2 py-1">Min</th>
                          <th className="border border-slate-300 px-1 py-1" />
                        </tr>
                      </thead>
                      <tbody>
                        {A.days.map((d) => {
                          const excluded = active.excludedDays.has(d.date);
                          const complete = isCompleteDay(d);
                          const sum = complete ? d.hours.reduce<number>((a, v) => a + (v as number), 0) : 0;
                          const anyOverride = d.hours.some((_, h) => active.hourOverrides.has(hourKey(d.date, h)));
                          return (
                            <tr key={d.date} className={excluded ? 'opacity-40' : ''}>
                              <td className="border border-slate-300 px-1">
                                <input type="checkbox" checked={!excluded} onChange={() => toggleDay(d.date)} aria-label={`Masukkan ${d.date} dalam SH`} />
                              </td>
                              <td className="border border-slate-300 px-2 text-[11px] font-mono whitespace-nowrap">
                                <button onClick={() => { setChartDay(d.date); setFocus(null); setTab('spike'); }} className="hover:underline" title="Lihat graf hari ini">
                                  {pad2(d.d)}/{pad2(d.m)}/{d.y}
                                </button>
                              </td>
                              {d.hours.map((v, h) => (
                                <HourCell
                                  key={h}
                                  value={v}
                                  base={d.base[h]}
                                  overridden={active.hourOverrides.has(hourKey(d.date, h))}
                                  onCommit={(nv) => setHour(d.date, h, nv)}
                                />
                              ))}
                              <td className="border border-slate-300 px-2 text-[11px] font-semibold tabular-nums">
                                {complete ? (sum / 24).toFixed(1) : <span className="text-rose-600 font-normal">tidak lengkap</span>}
                              </td>
                              <td className="border border-slate-300 px-1">
                                {anyOverride && (
                                  <button onClick={() => resetDay(d.date)} className="text-slate-400 hover:text-blue-700" title="Kembalikan nilai asal hari ini" aria-label="Kembalikan nilai asal hari ini">
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'sh' && (
                <div className={`${card} p-3 space-y-3`}>
                  {(A.open.length > 0 || A.missingHours > 0 || !stationId) && (
                    <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2 space-y-0.5">
                      {A.open.length > 0 && <div>⚠️ Masih ada {A.open.length} spike belum disemak (tab 1).</div>}
                      {A.missingHours > 0 && <div>⚠️ {A.missingHours} jam kosong akan ditulis 0, dan hari tidak lengkap diringkaskan sebagai "0,0".</div>}
                      {!stationId && <div>⚠️ Kod stesen belum diisi — baris pertama (kod stesen) tidak akan ditulis.</div>}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 font-mono">{shFileName(active.name)}</span>
                    <span className="text-[11px] text-slate-500">{A.included.length} hari · format SHD (kod stesen, Y,M,D, 24 bacaan, jumlah,min)</span>
                    <button
                      onClick={() => navigator.clipboard?.writeText(shText).then(() => setToast('Teks SH disalin'))}
                      className="ml-auto px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> Salin
                    </button>
                    <button
                      onClick={() => download(shFileName(active.name), shText)}
                      className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Muat turun SH
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={shText}
                    className="w-full h-[420px] font-mono text-xs border border-slate-300 rounded-lg p-3 bg-slate-50"
                    aria-label="Pratonton fail SH"
                  />
                  <p className="text-[11px] text-slate-500">
                    Fail SH ini boleh dimuat naik terus ke <a href="#perbandingan" className="text-blue-700 hover:underline">Cerapan vs Ramalan</a> sebagai data cerapan.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

