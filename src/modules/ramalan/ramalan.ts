/**
 * Ramalan STAP — tukar jadual ramalan HLW (raw, datum carta) kepada fail STAP:
 *  - mypsgsurut.csv  : setiap air pasang/surut + jenis H/L (datum carta)
 *  - hlw portal.csv  : ketinggian ditolak beza DL → MSL
 *  - perbani.csv     : air pasang tertinggi setiap bulan (MSL), STATUS 2 bagi nilai tertinggi
 */

export interface Tide { d: number; mo: number; y: number; h: number; mi: number; ht: number; type: 'H' | 'L' }

/** Tanda fasa bulan (E/S/N) dalam lajur hari raw; off = baris ke berapa dalam blok hari (0-3) */
export interface MoonMark { d: number; mo: number; off: number; code: string }

export interface StapOptions {
  id: number; negeri: number; stesen: number; msl: number; sm: number;
  /** Aras STAP_KETINGGIAN perbani: 'msl' (lalai, raw − MSL) atau 'dl' (raw datum carta, sama nilai MAX Excel convert) */
  perbaniDatum?: 'msl' | 'dl';
}

/** Semak nilai MSL & STAP_SM supaya tidak tertukar atau tersalah isi. Pulangkan senarai amaran. */
export function checkMslSm(kod: string, msl: number, sm: number, rawMsl?: number): string[] {
  const w: string[] = [];
  const def = STATION_DEFAULTS[kod];
  if (rawMsl !== undefined && msl !== rawMsl)
    w.push(`Nilai MSL (${msl}) berbeza daripada fail raw (step2_convert msl, AH4 = ${rawMsl}). Portal & perbani akan salah.`);
  if (msl && msl === sm) w.push(`Nilai MSL sama dengan STAP_SM (${sm}). Kemungkinan STAP_SM tersalah isi dalam kotak MSL.`);
  else if (def?.sm !== undefined && msl === def.sm && msl !== def.msl)
    w.push(`Nilai MSL (${msl}) ialah STAP_SM (paras banjir) ${kod}. MSL ${kod} sepatutnya ${def.msl}.`);
  if (rawMsl === undefined && def && msl !== def.msl)
    w.push(`Nilai MSL (${msl}) berbeza daripada nilai simpanan ${kod} (${def.msl}). Sila semak.`);
  if (def?.sm !== undefined && sm !== def.sm && sm === def.msl)
    w.push(`STAP_SM (${sm}) ialah nilai MSL ${kod}. STAP_SM ${kod} sepatutnya ${def.sm} (paras banjir).`);
  return w;
}

export interface StapStation { no: number; kod: string; nama: string; negeri: number; stesen: number }

/** Nilai beza DL → MSL (daripada sheet "step2_convert msl"!AH4 fail raw 2027) dan STAP_SM = PARAS BANJIR stesen
 *  (jadual "pembahagian penyediaan ramalan 2027"). Nilai MSL dalam fail raw sentiasa diutamakan; MSL di sini hanya sandaran. */
export const STATION_DEFAULTS: Record<string, { msl: number; sm?: number }> = {
  LAN: { msl: 132, sm: 165 }, PEN: { msl: 106, sm: 156 }, LUM: { msl: 129, sm: 150 }, PTK: { msl: 233, sm: 250 },
  TGK: { msl: 103, sm: 155 }, KUK: { msl: 164, sm: 192 }, JBH: { msl: 153, sm: 190 }, SED: { msl: 116, sm: 207 }, TIO: { msl: 119, sm: 246 }, NKP: { msl: 128, sm: 200 },
  CHD: { msl: 107, sm: 200 }, GET: { msl: 33, sm: 200 }, LAK: { msl: 248, sm: 266 }, KCH: { msl: 287, sm: 266 }, BTU: { msl: 112, sm: 162 }, MYY: { msl: 73, sm: 128 },
  KKB: { msl: 91, sm: 192 }, KUD: { msl: 111, sm: 122 }, SDK: { msl: 123, sm: 200 }, LDU: { msl: 110, sm: 150 }, TWU: { msl: 165, sm: 204 }, LBU: { msl: 100, sm: 159 },
};

/** Baca tetapan daripada sheet "step2_convert msl" dalam fail raw: AH4 = beza DL ke MSL, AH7 = lokasi, AH10 = tahun. */
export function readRawSettings(sheet: Record<string, { v?: unknown } | undefined> | undefined): { msl?: number; lokasi?: string; year?: number } {
  if (!sheet) return {};
  const n = (ref: string) => {
    const v = sheet[ref]?.v;
    const x = typeof v === 'number' ? v : typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? parseFloat(v) : NaN;
    return Number.isFinite(x) ? x : undefined;
  };
  const lok = sheet['AH7']?.v;
  return { msl: n('AH4'), lokasi: typeof lok === 'string' ? lok.trim() : undefined, year: n('AH10') };
}

/** Senarai stesen (sheet "STAP STN") */
export const STAP_STATIONS: StapStation[] = [
  [1, 'LAN', 'PULAU LANGKAWI', 2, 1], [2, 'PEN', 'PULAU PINANG', 3, 2], [3, 'LUM', 'LUMUT', 4, 3],
  [4, 'PTK', 'PELABUHAN KELANG', 7, 4], [5, 'TGK', 'TANJUNG KELING', 10, 5], [6, 'KUK', 'KUKUP', 11, 6],
  [7, 'JBH', 'JOHOR BAHARU', 11, 7], [8, 'SED', 'TANJUNG SEDILI', 11, 8], [9, 'TIO', 'PULAU TIOMAN', 8, 9],
  [10, 'NKP', 'TANJUNG GELANG', 8, 10], [11, 'CHD', 'CENDERING', 6, 11], [12, 'GET', 'GETTING', 5, 12],
  [13, 'LAK', 'PULAU LAKEI', 13, 13], [14, 'KCH', 'SEJINGKAT', 13, 14], [15, 'BTU', 'BINTULU', 13, 15],
  [16, 'MYY', 'MIRI', 13, 16], [17, 'KKB', 'KOTA KINABALU', 12, 17], [18, 'KUD', 'KUDAT', 12, 18],
  [19, 'SDK', 'SANDAKAN', 12, 19], [20, 'LDU', 'LAHAT DATU', 12, 20], [21, 'TWU', 'TAWAU', 12, 21],
  [22, 'LBU', 'LABUAN', 14, 22],
].map(([no, kod, nama, negeri, stesen]) => ({ no, kod, nama, negeri, stesen }) as StapStation);

const MONTHS: Record<string, number> = {
  JANUARY: 1, FEBRUARY: 2, MARCH: 3, APRIL: 4, MAY: 5, JUNE: 6, JULY: 7, AUGUST: 8, SEPTEMBER: 9, OCTOBER: 10,
  NOVEMBER: 11, DECEMBER: 12, JANUARI: 1, FEBRUARI: 2, MAC: 3, MEI: 5, JUN: 6, JULAI: 7, OGOS: 8, OKTOBER: 10, DISEMBER: 12,
};

export function colName(i: number): string {
  let s = '';
  i++;
  while (i > 0) {
    const m = (i - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}

function monthsInHeader(text: string): number[] {
  return (text.toUpperCase().match(/[A-Z]+/g) || []).filter((w) => MONTHS[w]).map((w) => MONTHS[w]);
}

/**
 * Baca sheet raw (jadual 2 bulan sebelah-menyebelah, 4 kumpulan hari × [hari, jam, minit, ketinggian] setiap bulan).
 * rows = sheet sebagai tatasusunan 2D (baris 0 = baris 1 Excel).
 */
export function parseRaw(rows: unknown[][], year: number): { tides: Tide[]; warnings: string[]; marks: MoonMark[] } {
  const warnings: string[] = [];
  const marks: MoonMark[] = [];
  /** Baris (indeks) tempat nombor hari ditemui bagi setiap kumpulan */
  let dayRow: Record<number, number> = {};
  const textNums: string[] = [];
  const num = (v: unknown, where?: string): number | null => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const s = String(v).trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      if (where) textNums.push(`${where} ("${v}")`);
      return parseFloat(s);
    }
    return null;
  };
  const raw: (Omit<Tide, 'type'> & { block: number; ghost?: boolean })[] = [];
  let blockMonths: number[] | null = null;
  let block = -1;
  let curDay: Record<number, number> = {};
  /** Lajur mula setiap kumpulan hari (ikut baris "H.M." blok semasa; lalai setiap 4 lajur) */
  const defaultBases = Array.from({ length: 8 }, (_, g) => g * 4);
  let bases = defaultBases;
  /** Hari yang ditaip sebagai satu blok teks berbilang baris (cth. hasil salinan PDF) */
  let pending: { day: number; tides: [number, number, number][]; at: string }[] = [];

  const flushPending = () => {
    if (!blockMonths) return;
    for (const p of pending) {
      // bulan = bulan dalam blok ini yang belum ada data bagi hari tersebut (utamakan bulan kanan)
      const cands = [...blockMonths].reverse();
      const mo = cands.find((m) => !raw.some((t) => t.block === block && t.mo === m && t.d === p.day)) ?? cands[0];
      p.tides.forEach(([h, mi, ht]) => raw.push({ d: p.day, mo, y: year, h, mi, ht: Math.round(ht), block }));
      warnings.push(`Sel ${p.at}: data hari ${p.day}/${mo} dalam satu sel teks, telah dipecahkan (sila semak)`);
    }
    pending = [];
  };

  /** Baca blok teks berbilang baris: "25   2  8 134 / TH   7 36  77 / 13 42 155" */
  const parseTextBlock = (text: string, at: string) => {
    let cur: { day: number; tides: [number, number, number][]; at: string } | null = null;
    for (const line of text.split(/\r?\n/)) {
      const l = line.trim();
      let m: RegExpMatchArray | null;
      if ((m = l.match(/^(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})\s+(-?\d+)$/))) {
        cur = { day: +m[1], tides: [[+m[2], +m[3], +m[4]]], at };
        pending.push(cur);
      } else if (cur && (m = l.match(/^(?:[A-Z]{1,2}\s+)?(\d{1,2})\s+(\d{1,2})\s+(-?\d+)$/))) {
        cur.tides.push([+m[1], +m[2], +m[3]]);
      }
    }
  };

  const WD = ['SU', 'M', 'TU', 'W', 'TH', 'F', 'SA'];
  /** Semak singkatan hari (M, TU, ...) di bawah nombor tarikh sepadan dengan tarikh sebenar */
  const checkWeekday = (cell: unknown, d: number, mo: number, at: string) => {
    if (typeof cell !== 'string') return;
    const code = cell.trim().split(/\s+/)[0].toUpperCase();
    if (!WD.includes(code)) return;
    const dt = new Date(Date.UTC(year, mo - 1, d));
    if (dt.getUTCMonth() !== mo - 1) return;
    const real = WD[dt.getUTCDay()];
    if (real !== code) warnings.push(`Sel ${at}: hari "${code}" tidak sepadan dengan ${d}/${mo}/${year} (${real}), sila semak tarikh dalam raw`);
  };
  rows.forEach((row, r) => {
    row = row || [];
    const c0 = row[0];
    if (typeof c0 === 'string') {
      const up = c0.toUpperCase();
      const ms = /TIME|H\.M/.test(up.split('\n')[0]) ? [] : monthsInHeader(up.split('\n')[0]);
      if (ms.length) {
        flushPending();
        block++;
        blockMonths = ms.length >= 2 ? ms.slice(0, 2) : [ms[0], ms[0] + 1];
        curDay = {};
        dayRow = {};
        bases = defaultBases;
      }
      if (c0.includes('\n')) parseTextBlock(c0, `A${r + 1}`);
      if (ms.length || /TIME/.test(up)) return;
    }
    // Baris "H.M. ... (cm)": tentukan kedudukan sebenar setiap kumpulan (ada fail dengan lajur kosong tambahan)
    const hm = row.map((v, i) => (typeof v === 'string' && /^H\.M/.test(v.trim()) ? i : -1)).filter((i) => i >= 0);
    if (hm.length) {
      if (hm.length === 8) bases = hm;
      return;
    }
    if (!blockMonths) return;
    for (let g = 0; g < 8; g++) {
      const base = bases[g];
      const mo = blockMonths[g < 4 ? 0 : 1];
      const at = (k: number) => `${colName(base + k)}${r + 1}`;
      // Ikut formula Excel: jam yang disimpan sebagai teks tidak dikira oleh COUNT, jadi rekod itu tercicir
      const hourIsText = typeof row[base + 1] === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(row[base + 1] as string);
      let H = num(row[base + 1], hourIsText ? undefined : at(1));
      let M = num(row[base + 2], at(2));
      let HT = num(row[base + 3], at(3));
      let dRaw = row[base];
      // Baris teranjak ke kiri satu lajur: [jam, minit, tinggi, kosong]
      const d0 = num(dRaw);
      if (HT === null && H !== null && M !== null && d0 !== null && typeof dRaw === 'number' && d0 <= 23 && H <= 59 &&
          (row[base + 3] === null || row[base + 3] === undefined)) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base)}: data teranjak satu lajur ke kiri, dibaca sebagai ${d0}:${String(H).padStart(2, '0')} ${M} cm`);
        HT = M;
        M = H;
        H = d0;
        dRaw = null;
      }
      // Lajur hari mungkin mengandungi jam juga, cth. "25   1", "TH   8" atau 13. Sel jam kosong: formula Excel membacanya
      // sebagai jam 0 (sama seperti fail rujukan LUM 25/2 00:04 dan PTK 25/2 00:54).
      if (H === null && M !== null && HT !== null && dRaw !== null && dRaw !== undefined) {
        const ds = String(dRaw).trim();
        let m: RegExpMatchArray | null;
        if ((m = ds.match(/^(\d{1,2})\s+(\d{1,2})$/))) {
          curDay[g] = +m[1];
          dayRow[g] = r;
          checkWeekday(rows[r + 1]?.[base], +m[1], mo, `${colName(base)}${r + 2}`);
          H = 0;
        } else if ((m = ds.match(/^([A-Z]{1,2})\s+(\d{1,2})$/i))) {
          H = 0;
          const k = r - (dayRow[g] ?? -9);
          if (/^[ESN]$/i.test(m[1]) && curDay[g] && k >= 2 && k <= 3) marks.push({ d: curDay[g], mo, off: k, code: m[1].toUpperCase() });
        }
        else if (/^\d{1,2}$/.test(ds)) H = 0;
        if (H !== null) warnings.push(`Sel ${at(0)} ("${ds}"): jam berada dalam lajur hari dan sel jam kosong, dibaca sebagai jam 0 seperti formula Excel (sila betulkan raw jika perlu)`);
      } else {
        const dc = num(dRaw);
        if (dc !== null && Number.isInteger(dc) && dc >= 1 && dc <= 31) {
          curDay[g] = dc;
          dayRow[g] = r;
          checkWeekday(rows[r + 1]?.[base], dc, mo, `${colName(base)}${r + 2}`);
        }
      }
      if (typeof dRaw === 'string' && /^[ESN]$/i.test(dRaw.trim()) && curDay[g] && r - dayRow[g] >= 2 && r - dayRow[g] <= 3)
        marks.push({ d: curDay[g], mo, off: r - dayRow[g], code: dRaw.trim().toUpperCase() });
      if (H === null && M === null && HT === null) continue;
      if (H === null || M === null || HT === null) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base + 1)}: data tidak lengkap, diabaikan`);
        continue;
      }
      if (!curDay[g]) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base)}: tarikh tidak dijumpai, diabaikan`);
        continue;
      }
      if (hourIsText) {
        // Excel: rekod tidak keluar dalam senarai, tetapi masih dikira sebagai jiran untuk H/L
        warnings.push(`Sel ${at(1)} ("${row[base + 1]}"): jam disimpan sebagai teks, rekod ${curDay[g]}/${mo} diabaikan seperti formula Excel (sila betulkan raw jika perlu)`);
        raw.push({ d: curDay[g], mo, y: year, h: H, mi: M, ht: Math.round(HT), block, ghost: true });
        continue;
      }
      if (H + M + HT === 0) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base + 1)}: jam + minit + tinggi = 0, rekod ${curDay[g]}/${mo} diabaikan seperti formula Excel (SUM = 0)`);
        continue;
      }
      raw.push({ d: curDay[g], mo, y: year, h: H, mi: M, ht: Math.round(HT), block });
    }
  });
  flushPending();
  textNums.forEach((w) => warnings.push(`Sel ${w} disimpan sebagai teks dalam Excel, telah ditukar ke nombor`));
  // Susunan ikut grid (seperti Excel): bulan, hari, kemudian urutan baris dalam raw
  raw.sort((a, b) => a.mo - b.mo || a.d - b.d);
  const seen = new Set<string>();
  const valid = raw.filter((t) => {
    const ok = new Date(Date.UTC(t.y, t.mo - 1, t.d)).getUTCMonth() === t.mo - 1;
    if (!ok) warnings.push(`Tarikh tidak sah ${t.d}/${t.mo}/${t.y}, diabaikan`);
    const k = `${t.mo}|${t.d}|${t.h}|${t.mi}`;
    if (ok && seen.has(k)) {
      warnings.push(`Rekod berulang ${t.d}/${t.mo} ${t.h}:${String(t.mi).padStart(2, '0')}, diabaikan`);
      return false;
    }
    seen.add(k);
    return ok;
  }).map(({ block: _b, ...t }) => t);
  // Jenis H/L ikut ketinggian berbanding dua jiran (termasuk rekod bulan sebelum/selepas), bukan selang-seli:
  //  - puncak setempat = H, lembah setempat = L;
  //  - jika nilai berada di antara kedua-dua jiran (cth. 204 -> 87 -> 86, biasanya kerana satu rekod tertinggal
  //    dalam raw), ikut jiran yang lebih hampir nilainya (lebih tinggi daripada purata jiran = H).
  // Selang-seli bulanan (cara formula Excel) menterbalikkan semua H/L selepas satu rekod tertinggal sehingga
  // hujung bulan, dan rekod pertama bulan hanya dibanding dengan rekod seterusnya (cth. SDK 1/3 87 jadi H).
  // Rekod jam-teks (tercicir dalam Excel) masih dikira sebagai jiran.
  const typeOf = (t: { ht: number }, p?: { ht: number }, n?: { ht: number }): 'H' | 'L' => {
    if (p && n) {
      if ((t.ht > p.ht && t.ht >= n.ht) || (t.ht >= p.ht && t.ht > n.ht)) return 'H';
      if ((t.ht < p.ht && t.ht <= n.ht) || (t.ht <= p.ht && t.ht < n.ht)) return 'L';
      return t.ht * 2 > p.ht + n.ht ? 'H' : 'L';
    }
    const o = p ?? n;
    return o ? (t.ht > o.ht ? 'H' : 'L') : 'H';
  };
  // Jiran hanya dikira jika pada hari yang sama atau hari bersebelahan (bukan merentas hari/bulan yang tiada data).
  // Banding tarikh sahaja, kerana jam boleh dibaca sebagai 0 bagi sel jam kosong.
  const day = (t: Omit<Tide, 'type'>) => Date.UTC(t.y, t.mo - 1, t.d) / 86400000;
  const near = (a?: Omit<Tide, 'type'>, b?: Omit<Tide, 'type'>) => (a && b && Math.abs(day(a) - day(b)) <= 1 ? a : undefined);
  const typed: (Tide & { ghost?: boolean })[] = valid.map((t, i) => ({ ...t, type: typeOf(t, near(valid[i - 1], t), near(valid[i + 1], t)) }));
  // Amaran jika dua H atau dua L berturut-turut (kemungkinan rekod tertinggal/tercicir dalam raw)
  const hm = (t: Tide) => `${t.d}/${t.mo} ${t.h}:${String(t.mi).padStart(2, '0')}`;
  typed.forEach((t, i) => {
    const p = typed[i - 1];
    if (p && p.type === t.type)
      warnings.push(`Dua ${t.type} berturut-turut pada ${hm(p)} (${p.ht}) dan ${hm(t)} (${t.ht}), kemungkinan satu rekod tertinggal atau tercicir dalam raw, sila semak`);
  });
  const tides: Tide[] = typed.filter((t) => !t.ghost).map(({ ghost: _g, ...t }) => t);
  return { tides, warnings, marks };
}

const CRLF = '\r\n';
export const STAP_HEADER = ['STAP_ID', 'STAP_NEGERI', 'STAP_STESEN', 'STAP_TARIKH', 'STAP_BULAN', 'STAP_TAHUN', 'STAP_JAM', 'STAP_MINIT', 'STAP_KETINGGIAN'];
export const STAP_PLACEHOLDER = ['<Leave it blank>', '<Masukkan ID Negeri>', '<Masukkan ID Stesen>', '<Masukkan Tarikh>', '<Masukkan Bulan>', '<Masukkan Tahun>', '<Masukkan Jam>', '<Masukkan Minit>', '<Masukkan Data>'];
export const PERBANI_HEADER = ['STAP_STESEN', 'STAP_TARIKH', 'STAP_BULAN', 'STAP_TAHUN', 'STAP_JAM', 'STAP_MINIT', 'STAP_KETINGGIAN', 'STAP_SM', 'STAP_STATUS'];

export const mypsgsurutRows = (tides: Tide[], o: StapOptions) =>
  tides.map((t) => [o.id, o.negeri, o.stesen, t.d, t.mo, t.y, t.h, t.mi, t.ht, t.type] as (number | string)[]);

export const portalRows = (tides: Tide[], o: StapOptions) =>
  tides.map((t) => [o.id, o.negeri, o.stesen, t.d, t.mo, t.y, t.h, t.mi, t.ht - o.msl]);

/** Aras tertinggi setiap bulan (MSL), seperti formula Excel MAX bagi bulan itu (rekod pertama jika sama).
 *  STATUS 2 = bulan pertama yang mencapai nilai tertinggi, lain-lain 1. */
export function perbaniRows(tides: Tide[], o: StapOptions): number[][] {
  const rows: number[][] = [];
  for (let mo = 1; mo <= 12; mo++) {
    let best: Tide | null = null;
    for (const t of tides) if (t.mo === mo && (!best || t.ht > best.ht)) best = t;
    if (best) rows.push([o.stesen, best.d, best.mo, best.y, best.h, best.mi, best.ht - (o.perbaniDatum === 'dl' ? 0 : o.msl), o.sm, 1]);
  }
  if (rows.length) {
    const top = Math.max(...rows.map((r) => r[6]));
    rows.find((r) => r[6] === top)![8] = 2;
  }
  return rows;
}

const csv = (lines: (string | number)[][]) => lines.map((l) => l.join(',')).join(CRLF) + CRLF;

export const mypsgsurutCsv = (tides: Tide[], o: StapOptions) =>
  csv([[...STAP_HEADER, 'TYPE'], ...mypsgsurutRows(tides, o)]);

export const portalCsv = (tides: Tide[], o: StapOptions) =>
  csv([[...STAP_HEADER.slice(0, 8), ''], [...STAP_PLACEHOLDER.slice(0, 8), ''], ...portalRows(tides, o)]);

export const perbaniCsv = (tides: Tide[], o: StapOptions) => csv([PERBANI_HEADER, ...perbaniRows(tides, o)]);

export function outputNames(st: StapStation, year: number) {
  return {
    mypsgsurut: `${st.no}.${st.kod}${year} mypsgsurut.csv`,
    portal: `${st.no}.${st.kod}${year} hlw portal.csv`,
    perbani: `${st.no}.${st.kod.toLowerCase()} perbani ${year}.csv`,
    xlsx: `${st.no}.${st.kod}${year} ramalan mypsgsurut.xlsx`,
  };
}
