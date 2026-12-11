/**
 * Excel semakan (convert): isi templat "N.KODYYYY ramalan mypsgsurut.xlsx" (susunan sama seperti fail contoh JUPEM).
 * Templat (public/templates/ramalan-convert-template.xlsx) mengandungi semua sheet & formula asal tanpa data.
 * Fungsi ini menulis grid raw ke sheet "ki"/"Data", stesen & tahun ke "STAP STN", serta nilai perbani/mypsgsurut/portal.
 * Formula dikira semula oleh Excel semasa fail dibuka (fullCalcOnLoad).
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { type MoonMark, type StapOptions, type StapStation, type Tide, colName, mypsgsurutRows, perbaniRows, portalRows } from './ramalan.ts';

/** Pasangan sheet [ki, Data] bagi setiap dua bulan, ikut templat */
export const PAIR_SHEETS: [string, string][] = [
  ['JAN_FEB ki', 'Jan_Feb Data'],
  ['MAC_APR ki', 'Mac_Apr Data'],
  ['MEI_JUN ki', 'Mei_Jun Data'],
  ['JUL_OGO ki', 'Julai_Ogos Data'],
  ['SEP_OKT ki', 'Sep_okt Data'],
  ['NOV_DIS ki', 'Nov_Dis Data'],
];
/** Nama sheet stesen dalam templat (ditukar kepada KOD+tahun) */
const TEMPLATE_STN = 'LAN2027';

const WD = ['SU', 'M', 'TU', 'W', 'TH', 'F', 'SA'];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Val = number | string;

/** Grid raw (B3:AG50) bagi dua bulan: 8 kumpulan × 4 lajur [hari, jam, minit, tinggi]; setiap hari 6 baris (4 data + 2 kosong). */
export function rawGrid(tides: Tide[], marks: MoonMark[], year: number, months: [number, number]): Map<string, Val> {
  const cells = new Map<string, Val>();
  months.forEach((mo, side) => {
    const days = new Date(Date.UTC(year, mo, 0)).getUTCDate();
    for (let d = 1; d <= days; d++) {
      const base = 2 + side * 16 + Math.floor((d - 1) / 8) * 4; // B = 2
      const row0 = 3 + ((d - 1) % 8) * 6;
      cells.set(`${colName(base - 1)}${row0}`, d);
      cells.set(`${colName(base - 1)}${row0 + 1}`, WD[new Date(Date.UTC(year, mo - 1, d)).getUTCDay()]);
      for (const mk of marks) if (mk.mo === mo && mk.d === d) cells.set(`${colName(base - 1)}${row0 + mk.off}`, mk.code);
      tides
        .filter((t) => t.mo === mo && t.d === d)
        .slice(0, 6)
        .forEach((t, i) => {
          cells.set(`${colName(base)}${row0 + i}`, t.h);
          cells.set(`${colName(base + 1)}${row0 + i}`, t.mi);
          cells.set(`${colName(base + 2)}${row0 + i}`, t.ht);
        });
    }
  });
  return cells;
}

const cellXml = (ref: string, style: string | undefined, v: Val, sst?: Map<string, number>) => {
  const s = style ? ` s="${style}"` : '';
  if (typeof v === 'number') return `<c r="${ref}"${s}><v>${v}</v></c>`;
  const idx = sst?.get(v);
  if (idx !== undefined) return `<c r="${ref}"${s} t="s"><v>${idx}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
};

/** Isi sel kosong (<c r=".." s=".."/>) dalam templat */
function fillEmptyCells(xml: string, cells: Map<string, Val>, sst: Map<string, number>): string {
  return xml.replace(/<c r="([A-Z]+\d+)"(?: s="(\d+)")?\/>/g, (all, ref: string, s?: string) => {
    const v = cells.get(ref);
    return v === undefined ? all : cellXml(ref, s, v, sst);
  });
}

/** Tambah baris data selepas baris sedia ada dalam sheet */
function appendRows(xml: string, firstRow: number, rows: Val[][], styles: string[], sst: Map<string, number>): string {
  const body = rows
    .map((r, i) => {
      const rn = firstRow + i;
      return `<row r="${rn}" ht="14.25" customHeight="1">${r.map((v, c) => cellXml(`${colName(c)}${rn}`, styles[c], v, sst)).join('')}</row>`;
    })
    .join('');
  if (xml.includes('<sheetData/>')) return xml.replace('<sheetData/>', `<sheetData>${body}</sheetData>`);
  return xml.replace('</sheetData>', `${body}</sheetData>`);
}

function sharedStrings(xml: string): Map<string, number> {
  const map = new Map<string, number>();
  const items = xml.match(/<si>[\s\S]*?<\/si>/g) || [];
  items.forEach((si, i) => {
    const text = (si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '')).join('');
    const plain = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    if (!map.has(plain)) map.set(plain, i);
  });
  return map;
}

export interface ConvertInput { tides: Tide[]; marks: MoonMark[]; opt: StapOptions; station: StapStation; year: number }

export function buildConvertXlsx(template: Uint8Array, p: ConvertInput): Uint8Array {
  const files = unzipSync(template);
  const read = (path: string) => strFromU8(files[path]);
  const write = (path: string, s: string) => (files[path] = strToU8(s));

  let wb = read('xl/workbook.xml');
  const rels = read('xl/_rels/workbook.xml.rels');
  const ridTarget = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = m[0].match(/Id="([^"]+)"/)?.[1];
    const target = m[0].match(/Target="([^"]+)"/)?.[1];
    if (id && target) ridTarget.set(id, `xl/${target.replace(/^\/?xl\//, '')}`);
  }
  const sheetPath = new Map<string, string>();
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = m[0].match(/name="([^"]+)"/)?.[1];
    const rid = m[0].match(/r:id="([^"]+)"/)?.[1];
    if (name && rid && ridTarget.has(rid)) sheetPath.set(name.replace(/&amp;/g, '&'), ridTarget.get(rid)!);
  }
  const path = (name: string) => {
    const f = sheetPath.get(name);
    if (!f) throw new Error(`Templat tiada sheet "${name}"`);
    return f;
  };
  const sst = sharedStrings(read('xl/sharedStrings.xml'));

  // 1. Grid raw dalam sheet "ki" dan "Data"
  PAIR_SHEETS.forEach(([ki, data], k) => {
    const grid = rawGrid(p.tides, p.marks, p.year, [k * 2 + 1, k * 2 + 2]);
    for (const name of [ki, data]) write(path(name), fillEmptyCells(read(path(name)), grid, sst));
  });

  // 2. STAP STN: tahun (G2) & stesen (H2 = label baris stesen dalam senarai B2:B23)
  {
    const f = path('STAP STN');
    let s = read(f);
    s = s.replace(/<c r="G2"([^>]*?)(?:\/>|>[\s\S]*?<\/c>)/, (_all, attrs: string) => `<c r="G2"${attrs.replace(/ t="[^"]*"/, '')}><v>${p.year}</v></c>`);
    const label = s.match(new RegExp(`<c r="B${p.station.no + 1}"[^>]*t="s"[^>]*><v>(\\d+)</v></c>`))?.[1];
    const h2 = label !== undefined ? `<v>${label}</v>` : null;
    s = s.replace(/<c r="H2"([^>]*?)(?:\/>|>[\s\S]*?<\/c>)/, (_all, attrs: string) => {
      const a = attrs.replace(/ t="[^"]*"/, '');
      return h2 ? `<c r="H2"${a} t="s">${h2}</c>` : `<c r="H2"${a} t="inlineStr"><is><t>${esc(`${p.station.kod} (${p.station.nama})`)}</t></is></c>`;
    });
    write(f, s);
  }

  // 3. Output akhir (nilai)
  write(path('perbani'), appendRows(read(path('perbani')), 1, perbaniRows(p.tides, p.opt), Array(9).fill('2'), sst));
  write(
    path('mypsgsurut'),
    appendRows(read(path('mypsgsurut')), 3, mypsgsurutRows(p.tides, p.opt), ['1', '1', '1', '1', '1', '1', '5', '5', '5', '2'], sst),
  );
  write(path('portal'), appendRows(read(path('portal')), 3, portalRows(p.tides, p.opt), Array(9).fill('2'), sst));

  // 4. Nama sheet stesen: LAN2027, LAN2027_B, LAN2027_H -> KODYYYY...
  wb = wb.replace(new RegExp(`name="${TEMPLATE_STN}(_B|_H)?"`, 'g'), (_m, suf?: string) => `name="${p.station.kod}${p.year}${suf ?? ''}"`);
  write('xl/workbook.xml', wb);

  return zipSync(files, { level: 6 });
}
