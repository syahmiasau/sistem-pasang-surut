/**
 * Ramalan STAP — tukar jadual ramalan HLW (raw, datum carta) kepada fail STAP:
 *  - mypsgsurut.csv  : setiap air pasang/surut + jenis H/L (datum carta)
 *  - hlw portal.csv  : ketinggian ditolak beza DL → MSL
 *  - perbani.csv     : air pasang tertinggi setiap bulan (MSL), STATUS 2 bagi nilai tertinggi
 */

export interface Tide { d: number; mo: number; y: number; h: number; mi: number; ht: number; type: 'H' | 'L' }

export interface StapOptions { id: number; negeri: number; stesen: number; msl: number; sm: number }

export interface StapStation { no: number; kod: string; nama: string; negeri: number; stesen: number }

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
export function parseRaw(rows: unknown[][], year: number): { tides: Tide[]; warnings: string[] } {
  const warnings: string[] = [];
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
  const raw: Omit<Tide, 'type'>[] = [];
  let blockMonths: number[] | null = null;
  let curDay: Record<number, number> = {};
  rows.forEach((row, r) => {
    row = row || [];
    const c0 = row[0];
    if (typeof c0 === 'string') {
      const up = c0.toUpperCase();
      if (/TIME|H\.M/.test(up)) return;
      const ms = monthsInHeader(c0);
      if (ms.length) {
        blockMonths = ms.length >= 2 ? ms.slice(0, 2) : [ms[0], ms[0] + 1];
        curDay = {};
        return;
      }
    }
    if (!blockMonths) return;
    for (let g = 0; g < 8; g++) {
      const base = g * 4;
      const mo = blockMonths[g < 4 ? 0 : 1];
      const dc = num(row[base]);
      if (dc !== null && Number.isInteger(dc) && dc >= 1 && dc <= 31) curDay[g] = dc;
      const at = (k: number) => `${colName(base + k)}${r + 1}`;
      const H = num(row[base + 1], at(1));
      const M = num(row[base + 2], at(2));
      const HT = num(row[base + 3], at(3));
      if (H === null && M === null && HT === null) continue;
      if (H === null || M === null || HT === null) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base + 1)}: data tidak lengkap, diabaikan`);
        continue;
      }
      if (!curDay[g]) {
        warnings.push(`Baris ${r + 1} lajur ${colName(base)}: tarikh tidak dijumpai, diabaikan`);
        continue;
      }
      raw.push({ d: curDay[g], mo, y: year, h: H, mi: M, ht: Math.round(HT) });
    }
  });
  textNums.forEach((w) => warnings.push(`Sel ${w} disimpan sebagai teks dalam Excel, telah ditukar ke nombor`));
  raw.sort((a, b) => a.mo - b.mo || a.d - b.d || a.h - b.h || a.mi - b.mi);
  const valid = raw.filter((t) => {
    const ok = new Date(Date.UTC(t.y, t.mo - 1, t.d)).getUTCMonth() === t.mo - 1;
    if (!ok) warnings.push(`Tarikh tidak sah ${t.d}/${t.mo}/${t.y}, diabaikan`);
    return ok;
  });
  // Jenis H/L: banding dengan air pasang/surut bersebelahan
  const tides: Tide[] = valid.map((t, i) => {
    const p = valid[i - 1];
    const n = valid[i + 1];
    let H: boolean;
    if (p && n) H = (t.ht > p.ht && t.ht >= n.ht) || (t.ht >= p.ht && t.ht > n.ht);
    else if (p) H = t.ht > p.ht;
    else if (n) H = t.ht > n.ht;
    else H = true;
    return { ...t, type: H ? 'H' : 'L' };
  });
  for (let j = 1; j < tides.length; j++) {
    const t = tides[j];
    if (t.type === tides[j - 1].type)
      warnings.push(`Dua ${t.type} berturut-turut pada ${t.d}/${t.mo} ${t.h}:${String(t.mi).padStart(2, '0')}, sila semak`);
  }
  return { tides, warnings };
}

const CRLF = '\r\n';
export const STAP_HEADER = ['STAP_ID', 'STAP_NEGERI', 'STAP_STESEN', 'STAP_TARIKH', 'STAP_BULAN', 'STAP_TAHUN', 'STAP_JAM', 'STAP_MINIT', 'STAP_KETINGGIAN'];
export const STAP_PLACEHOLDER = ['<Leave it blank>', '<Masukkan ID Negeri>', '<Masukkan ID Stesen>', '<Masukkan Tarikh>', '<Masukkan Bulan>', '<Masukkan Tahun>', '<Masukkan Jam>', '<Masukkan Minit>', '<Masukkan Data>'];
export const PERBANI_HEADER = ['STAP_STESEN', 'STAP_TARIKH', 'STAP_BULAN', 'STAP_TAHUN', 'STAP_JAM', 'STAP_MINIT', 'STAP_KETINGGIAN', 'STAP_SM', 'STAP_STATUS'];

export const mypsgsurutRows = (tides: Tide[], o: StapOptions) =>
  tides.map((t) => [o.id, o.negeri, o.stesen, t.d, t.mo, t.y, t.h, t.mi, t.ht, t.type] as (number | string)[]);

export const portalRows = (tides: Tide[], o: StapOptions) =>
  tides.map((t) => [o.id, o.negeri, o.stesen, t.d, t.mo, t.y, t.h, t.mi, t.ht - o.msl]);

/** Air pasang tertinggi setiap bulan (MSL). STATUS 2 = nilai tertinggi (semua yang sama), lain-lain 1. */
export function perbaniRows(tides: Tide[], o: StapOptions): number[][] {
  const rows: number[][] = [];
  for (let mo = 1; mo <= 12; mo++) {
    let best: Tide | null = null;
    for (const t of tides) if (t.mo === mo && t.type === 'H' && (!best || t.ht > best.ht)) best = t;
    if (best) rows.push([o.stesen, best.d, best.mo, best.y, best.h, best.mi, best.ht - o.msl, o.sm, 1]);
  }
  if (rows.length) {
    const top = Math.max(...rows.map((r) => r[6]));
    rows.forEach((r) => { if (r[6] === top) r[8] = 2; });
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
