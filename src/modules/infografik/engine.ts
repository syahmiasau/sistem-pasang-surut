/**
 * Enjin rajah Infografik Aras Pasang Surut — v4 (Calibri, grafik vektor).
 *
 * Port TypeScript daripada Editor_Infografik v4 (engine.js + scene.svg + geometry.json).
 * Grafik latar (rumah, daratan, kabin, jeti, tiang kelabu, BM dan telaga) kini vektor
 * sepenuhnya — tiada lagi gambar city.png. Perubahan berbanding v3:
 *  - susunan aras baharu (ruang minimum + pengumpulan blok, rujuk positions())
 *  - garisan putus-putus lebih panjang & tebal, warna LSD merah, Chart Datum kuning
 *  - nota "NOT TO SCALE" di bucu kanan bawah rajah, label "BM" pada tanda aras
 *
 * Enjin ini tulen (tiada DOM) supaya boleh diuji dalam Node dan digunakan untuk
 * pratonton skrin, cetakan dan eksport PDF vektor (svg2pdf.js) tanpa perbezaan.
 */

export const KEYS = ['bm', 'ehw', 'mhws', 'mhwn', 'msl', 'lsd', 'mlwn', 'mlws', 'datum', 'elw', 'chart', 'zero'] as const;
export type LevelKey = (typeof KEYS)[number];

export const NAMES = [
  'Bench Mark No. K 0172', 'EHW', 'MHWS', 'MHWN', 'MSL*', 'LSD', 'MLWN', 'MLWS',
  'Datum Level', 'ELW', 'Chart Datum (TLDM)', 'Zero of Tide Gauge',
];
const VALUES = [5.545, 4.04, 3.61, 2.64, 2.235, 2.128, 1.91, 1.0, 0.755, 0.62, 0.4, 0];

export type FontKey = 'title' | 'subtitle' | 'english' | 'values' | 'labels' | 'note';
/** [minimum, maksimum, lalai] — sama seperti Editor v4 (defaults.json). */
export const FONT_LIMITS: Record<FontKey, [number, number, number]> = {
  title: [16, 30, 23.75], // 23.75 × S = 20.16 pt — sama dengan tajuk halaman buku
  subtitle: [10, 20, 14],
  english: [9, 16, 12],
  values: [8, 14, 10],
  labels: [7, 12, 10],
  note: [7, 12, 9.5],
};

export interface ExtraLevel { label: string; value: number }

export interface InfografikConfig {
  title: string;
  subtitle: string;
  english: string;
  bm_label: string;
  ehw_date: string;
  elw_date: string;
  note: string;
  level_names: Record<LevelKey, string>;
  values: Record<LevelKey, number>;
  fonts: Record<FontKey, number>;
  extras: ExtraLevel[];
  title_offset: { x: number; y: number };
}

const zip = <V,>(vals: readonly V[]) =>
  Object.fromEntries(KEYS.map((k, i) => [k, vals[i]])) as Record<LevelKey, V>;

export const DEFAULT: InfografikConfig = {
  title: 'PULAU LANGKAWI',
  subtitle: '',
  english: 'TIDAL LEVELS',
  bm_label: NAMES[0],
  ehw_date: 'August 2018',
  elw_date: 'March 2018',
  note: '* Derived from 33 years of observations ( 1986 - 2018 ).',
  level_names: zip(NAMES),
  values: zip(VALUES),
  fonts: Object.fromEntries(Object.entries(FONT_LIMITS).map(([k, v]) => [k, v[2]])) as Record<FontKey, number>,
  extras: [],
  title_offset: { x: 0, y: 0 },
};

// Halaman A4 (mata PDF). Margin jilidan kiri 30 mm, kanan minimum 7 mm.
export const PAGE_W = 595.275590551;
export const PAGE_H = 841.88976378;
const MM = 72 / 25.4;
export const PAGE_MM = { left: 30, rightMin: 7 };
export const MM_TO_PT = MM;

// Transformasi koordinat rajah (sumber, asal kiri bawah) -> halaman (asal kiri atas), daripada scene.svg
const S = 0.84885039;
const YS = 0.97617796;
const TX = 58.72501;
const TY = 851.42379;
const px = (x: number) => TX + S * x;
const py = (y: number) => TY - YS * y;

// geometry.json (Editor v4): garis dasar tajuk, nota dan label BM dalam koordinat halaman
const GEOM = {
  bm: [179.43560791015625, 237.89593505859375],
  note: [86.73707580566406, 743.2802734375],
} as const;

/**
 * Jalur tajuk gaya buku (sama seperti Harmonik / "TABLE OF HOURLY HEIGHTS"):
 * tajuk tebal garis dasar 21 mm, baris kedua condong 25 mm, garisan tebal 0.8 mm
 * pada 27 mm dan garisan nipis 0.2 mm pada 28.2 mm, dari 30 mm hingga 198 mm.
 */
export const BAND = {
  x0: 30 * (72 / 25.4),
  x1: 198 * (72 / 25.4),
  titleBase: 21 * (72 / 25.4),
  subBase: 25 * (72 / 25.4),
  rule1: 27 * (72 / 25.4),
  rule1W: 0.8 * (72 / 25.4),
  rule2: 28.2 * (72 / 25.4),
  rule2W: 0.2 * (72 / 25.4),
};

// Julat menegak susunan aras (unit sumber)
const LOW = 190;
const HIGH = 621.76;

// Warna jalur laut (dari bawah) — sama seperti v4
const COLOURS: Record<string, string> = {
  zero: '#29748C', chart: '#337F98', elw: '#3A8BA3', datum: '#499AB0', mlws: '#63ADC0', mlwn: '#85C2CF',
  lsd: '#9ECFD8', msl: '#B8DFE5', mhwn: '#CDE8EC', mhws: '#E0F0F1', ehw: '#E0F0F1',
};
const PAPER = '#FBFCFA';

// Metrik fon Calibri (lebar huruf sama dengan Carlito, klon Calibri berlesen OFL).
// Lebar dalam unit fon (unitsPerEm 2048) bagi U+0020–U+024F; 0 = tiada glif.
const CALIBRI_UPM = 2048;
const CALIBRI_FIRST = 0x20;
const CALIBRI_NOTDEF = 1038;
const CALIBRI_WIDTHS = [463,667,821,1020,1038,1464,1397,452,621,621,1020,1020,511,627,517,791,1038,1038,1038,1038,1038,1038,1038,1038,1038,1038,548,548,1020,1020,1020,949,1831,1185,1114,1092,1260,1000,941,1292,1276,516,653,1064,861,1751,1322,1356,1058,1378,1112,941,998,1314,1162,1822,1063,998,959,628,791,628,1020,1020,596,981,1076,866,1076,1019,625,964,1076,470,490,931,470,1636,1076,1080,1076,1076,714,801,686,1076,925,1464,887,927,809,644,943,644,1020,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,463,667,1020,1038,1020,1038,1020,1020,804,1709,824,1049,1020,0,1038,807,694,1020,688,685,598,1126,1200,517,629,504,865,1049,1303,1375,1383,949,1185,1185,1185,1185,1185,1185,1563,1092,1000,1000,1000,1000,516,516,516,516,1279,1322,1356,1356,1356,1356,1356,1020,1359,1314,1314,1314,1314,998,1058,1080,981,981,981,981,981,981,1583,866,1019,1019,1019,1019,470,470,470,470,1076,1076,1080,1080,1080,1080,1080,1020,1084,1076,1076,1076,1076,927,1076,927,1185,981,1185,981,1185,981,1092,866,1092,866,1092,866,1092,866,1260,1164,1279,1130,1000,1019,1000,1019,1000,1019,1000,1019,1000,1019,1292,964,1292,964,1292,964,1292,964,1276,1076,1344,1091,516,470,516,470,516,470,516,470,516,470,1170,960,653,490,1064,931,931,861,470,861,470,866,540,1118,765,880,507,1322,1076,1322,1076,1322,1076,1186,1287,1076,1356,1080,1356,1080,1356,1080,1775,1740,1112,714,1112,714,1112,714,941,801,941,801,941,801,941,801,998,686,998,708,998,700,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1822,1464,998,927,998,959,809,959,809,959,809,497,1130,1260,1101,1076,1088,1076,1122,1181,947,1279,1406,1101,1076,1072,1000,1317,970,941,1020,1294,1162,1603,592,550,1064,931,577,948,1801,1322,1100,1356,1428,1184,1583,1342,1252,1076,1112,941,801,939,882,736,1087,686,998,1478,1234,1360,1314,1090,1020,959,809,970,970,970,870,1038,1038,872,801,1076,499,809,1175,667,2219,2069,1885,1539,1351,960,1975,1812,1566,1185,981,516,470,1356,1080,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1019,1185,981,1185,981,1563,1583,1292,1100,1292,964,1064,931,1356,1080,1356,1080,970,970,490,2197,2069,1885,1292,964,1832,1236,1322,1076,1185,981,1563,1583,1359,1084,1185,981,1185,981,1000,1019,1000,1019,516,470,516,470,1356,1080,1356,1080,1112,714,1112,714,1314,1076,1314,1076,941,801,998,686,970,970,1276,1076,1316,1229,1038,1038,1007,844,1185,981,1000,1019,1356,1080,1356,1080,1356,1080,1356,1080,998,927,649,1259,686,490,1683,1682,1185,1092,866,861,998,801,809,916,916,1131,1349,1173,1000,1019,673,576,1290,1076,1129,767,1184,994];

/** Calibri: ascent 0.75 em, descent 0.25 em (hhea). Garis tengah em = 0.25 em di atas garis dasar. */
const FONT_CENTRAL = 0.25;
export const FONT_FAMILY = 'IfgCalibri';
const charWidth = (ch: string) => {
  const w = CALIBRI_WIDTHS[(ch.codePointAt(0) ?? 0) - CALIBRI_FIRST];
  return (w ? w : CALIBRI_NOTDEF) / CALIBRI_UPM;
};
export const stringWidth = (t: string, size: number) => {
  let total = 0;
  for (const ch of t) total += charWidth(ch);
  return total * size;
};

export class InfografikError extends Error {}
const fail = (m: string): never => { throw new InfografikError(m); };

const round3 = (x: number) => Math.round(x * 1000) / 1000;
const num = (x: unknown) => (typeof x === 'number' ? x : typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
const stripParens = (s: string) => s.trim().replace(/^[()]+|[()]+$/g, '').trim();

/** Sahkan dan lengkapkan tetapan (sama seperti normalise() dalam renderer.py). */
export function normalise(data: any): InfografikConfig {
  const c: any = { ...DEFAULT };
  for (const k of Object.keys(DEFAULT)) if (k !== 'values' && data && k in data) c[k] = data[k];
  for (const k of ['title', 'subtitle', 'english', 'bm_label', 'ehw_date', 'elw_date', 'note']) {
    if (typeof c[k] !== 'string' || c[k].length > 160) fail('Teks terlalu panjang atau tidak sah.');
  }
  if (!c.title.trim() || !c.bm_label.trim()) fail('Tajuk dan nama BM perlu diisi.');
  const supplied = data?.level_names ?? {};
  if (typeof supplied !== 'object' || Array.isArray(supplied)) fail('Nama aras tidak sah.');
  const names: any = zip(NAMES);
  names.bm = data?.bm_label ?? NAMES[0];
  for (const k of KEYS) {
    const name = supplied[k] ?? names[k];
    if (typeof name !== 'string' || !name.trim() || name.length > 70) fail('Isi nama setiap aras (maksimum 70 aksara).');
    names[k] = name.trim();
  }
  c.level_names = names;
  c.bm_label = names.bm;
  c.ehw_date = stripParens(c.ehw_date);
  c.elw_date = stripParens(c.elw_date);

  const sv = data?.values ?? DEFAULT.values;
  const v: any = {};
  for (const k of KEYS) {
    const x = num(sv?.[k]);
    if (!Number.isFinite(x)) fail('Lengkapkan semua 12 nilai ketinggian.');
    if (Math.abs(x) > 10000) fail('Nilai ketinggian tidak sah.');
    v[k] = round3(x);
  }

  const fonts: any = {};
  for (const [k, [lo, hi, def]] of Object.entries(FONT_LIMITS)) {
    const raw = data?.fonts?.[k];
    const f = raw === undefined ? def : num(raw);
    if (!Number.isFinite(f)) fail('Saiz fon tidak sah.');
    if (!(lo <= f && f <= hi)) fail(`Saiz fon ${k} perlu antara ${lo} dan ${hi}.`);
    fonts[k] = f;
  }

  const extras = data?.extras ?? [];
  if (!Array.isArray(extras) || extras.length > 6) fail('Maksimum enam jenis aras tambahan dibenarkan.');
  const clean: ExtraLevel[] = [];
  for (const row of extras) {
    if (!row || typeof row !== 'object') fail('Maklumat aras tambahan tidak sah.');
    const label = row.label ?? '';
    if (typeof label !== 'string' || !label.trim() || label.length > 60) fail('Isi nama aras tambahan (maksimum 60 aksara).');
    if (NAMES.includes(label.trim())) fail('Gunakan nama berbeza untuk aras tambahan.');
    const value = num(row.value);
    if (!Number.isFinite(value)) fail('Isi nilai untuk setiap aras tambahan.');
    if (Math.abs(value) > 10000) fail('Nilai aras tambahan tidak sah.');
    clean.push({ label: label.trim(), value: round3(value) });
  }
  const all = [...Object.values(v) as number[], ...clean.map((r) => r.value)];
  if (new Set(all).size !== all.length) fail('Dua aras mempunyai nilai sama. Semak nilai tersebut sebelum menjana rajah.');

  const off = data?.title_offset ?? {};
  if (typeof off !== 'object') fail('Kedudukan tajuk tidak sah.');
  const ox = num(off.x ?? 0), oy = num(off.y ?? 0);
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) fail('Kedudukan tajuk tidak sah.');

  return { ...c, values: v, fonts, extras: clean, title_offset: { x: ox, y: oy } };
}


export interface TitleGeometry {
  offset: { x: number; y: number };
  /** Kotak kumpulan tajuk dalam koordinat halaman (mata, asal di kiri atas) */
  rect: [number, number, number, number];
  /** Kotak tanpa offset — untuk mengehadkan seretan */
  baseRect: [number, number, number, number];
  /** Paksi tengah tajuk (sebelum offset) */
  center: number;
}

/** Baris tajuk yang dicetak: tajuk utama (tebal) dan subtajuk Inggeris (condong). */
const TITLE_KEYS = ['title', 'english'] as const;
const BOLD_WIDTH = 1.06; // Calibri Bold ~6% lebih lebar daripada Regular

const titleBaseline = (k: (typeof TITLE_KEYS)[number]) => (k === 'title' ? BAND.titleBase : BAND.subBase);

export function titleGeometry(cfg: InfografikConfig): TitleGeometry {
  const center = (BAND.x0 + BAND.x1) / 2;
  const rects = TITLE_KEYS.filter((k) => cfg[k]).map((k) => {
    const size = cfg.fonts[k] * S;
    const w = stringWidth(cfg[k], size) * (k === 'title' ? BOLD_WIDTH : 1);
    const baseline = titleBaseline(k);
    return [center - w / 2, baseline - size * 0.75, center + w / 2, baseline + size * 0.25];
  });
  // Garisan berganda termasuk dalam kumpulan tajuk
  rects.push([BAND.x0, BAND.rule1 - BAND.rule1W / 2, BAND.x1, BAND.rule2 + BAND.rule2W / 2]);
  const g = [
    Math.min(...rects.map((r) => r[0])), Math.min(...rects.map((r) => r[1])),
    Math.max(...rects.map((r) => r[2])), Math.max(...rects.map((r) => r[3])),
  ] as [number, number, number, number];
  const x = Math.max(30 * MM - g[0], Math.min(PAGE_W - 7 * MM - g[2], Number(cfg.title_offset?.x) || 0));
  const y = Math.max(10 * MM - g[1], Math.min(PAGE_H - 15 * MM - g[3], Number(cfg.title_offset?.y) || 0));
  return { offset: { x, y }, rect: [g[0] + x, g[1] + y, g[2] + x, g[3] + y], baseRect: g, center };
}

/**
 * Kedudukan menegak setiap aras (unit sumber, 190 = bawah, 621.76 = atas).
 * Nilai dipetakan secara linear, kemudian blok yang bertindih digabungkan
 * (regresi isotonik) supaya setiap label dipisahkan sekurang-kurangnya `gap`.
 */
export function positions(values: Record<string, number>, fonts: Record<FontKey, number>): Record<string, number> {
  const order = Object.keys(values).sort((a, b) => values[a] - values[b]);
  const gap = Math.max(12, fonts.values + 2, fonts.labels + 2);
  if (gap * (order.length - 1) > HIGH - LOW) fail('Kurangkan saiz fon atau bilangan aras supaya label muat.');
  const a = values[order[0]];
  const span = values[order[order.length - 1]] - a;
  const blocks: { avg: number; n: number; start: number; end: number }[] = [];
  order.forEach((k, i) => {
    blocks.push({ avg: LOW + ((HIGH - LOW) * (values[k] - a)) / span - i * gap, n: 1, start: i, end: i });
    while (blocks.length > 1 && blocks[blocks.length - 2].avg > blocks[blocks.length - 1].avg) {
      const r = blocks.pop()!, l = blocks.pop()!, n = l.n + r.n;
      blocks.push({ avg: (l.avg * l.n + r.avg * r.n) / n, n, start: l.start, end: r.end });
    }
  });
  const result: Record<string, number> = {};
  for (const b of blocks) {
    const v = Math.max(LOW, Math.min(HIGH - gap * (order.length - 1), b.avg));
    for (let i = b.start; i <= b.end; i++) result[order[i]] = v + i * gap;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Penjanaan SVG
// ---------------------------------------------------------------------------

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n: number) => (Math.abs(n) < 1e-9 ? '0' : Number(n.toFixed(4)).toString());

const rectEl = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"/>`;

const textEl = (
  t: string, x: number, y: number, size: number, anchor: 'start' | 'middle' | 'end' = 'start', fill = '#000000',
  style: { bold?: boolean; italic?: boolean } = {},
) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${FONT_FAMILY}" font-size="${f(size)}" fill="${fill}"` +
  `${style.bold ? ' font-weight="bold"' : ''}${style.italic ? ' font-style="italic"' : ''}` +
  `${anchor === 'start' ? '' : ` text-anchor="${anchor}"`} xml:space="preserve">${esc(t)}</text>`;

// Teks rajah dalam bahasa Inggeris: tukar nama bulan & nota Melayu lama secara automatik
const MONTHS_MS_EN: Record<string, string> = {
  januari: 'January', februari: 'February', mac: 'March', april: 'April', mei: 'May', jun: 'June',
  julai: 'July', ogos: 'August', september: 'September', oktober: 'October', november: 'November', disember: 'December',
};
export function toEnglishDate(t: string): string {
  return t.replace(/[A-Za-z]+/g, (w) => {
    const en = MONTHS_MS_EN[w.toLowerCase()];
    if (!en) return w;
    return w === w.toUpperCase() && w.length > 1 ? en.toUpperCase() : en;
  });
}
export function toEnglishNote(t: string): string {
  const m = /^\*\s*Diperolehi hasil dari cerapan selama\s+(\d+)\s+tahun\s*\(\s*(\d{4})\s*(?:-\s*(\d{4})\s*)?\)\s*\.?\s*$/i.exec(t.trim());
  if (!m) return t;
  const n = Number(m[1]);
  const span = m[3] ? `${m[2]} - ${m[3]}` : m[2];
  return `* Derived from ${n} year${n === 1 ? '' : 's'} of observations ( ${span} ).`;
}

/** Masukkan kandungan ke dalam kumpulan kosong `<g id="..." />` dalam scene.svg. */
function fillGroup(svg: string, id: string, content: string): string {
  const re = new RegExp(`<g id="${id}"\\s*/>`);
  if (!re.test(svg)) fail(`Templat rajah tidak lengkap (${id}).`);
  return svg.replace(re, `<g id="${id}">${content}</g>`);
}

export interface RenderOptions {
  /** Awalan id unik supaya beberapa salinan SVG dalam satu halaman tidak berkongsi clipPath. */
  idPrefix?: string;
}

export interface RenderResult {
  svg: string;
  config: InfografikConfig;
  title: TitleGeometry;
  positions: Record<string, number>;
}

/**
 * Hasilkan rajah sebagai SVG A4 (unit mata).
 * @param scene kandungan `assets/scene.svg` (grafik latar vektor)
 */
export function renderSvg(data: any, scene: string, options: RenderOptions = {}): RenderResult {
  const cfg = normalise(data);
  const values: Record<string, number> = { ...cfg.values };
  const names: Record<string, string> = { ...cfg.level_names };
  cfg.extras.forEach((row, i) => { values[`extra_${i}`] = row.value; names[`extra_${i}`] = row.label; });
  const all = Object.keys(values);
  const pos = positions(values, cfg.fonts);

  // Teks yang dicetak (tarikh EHW/ELW dalam kurungan)
  const printed: Record<string, string> = {};
  for (const k of all) {
    const date = toEnglishDate(k === 'ehw' ? cfg.ehw_date : k === 'elw' ? cfg.elw_date : '');
    printed[k] = names[k] + (date ? ` (${date})` : '');
  }

  const fs = cfg.fonts.values * S;
  const ls = cfg.fonts.labels * S;
  const maxWidth = Math.max(...Object.values(printed).map((t) => stringWidth(t, ls)));
  const labelX = Math.min(px(481.7845), PAGE_W - 7 * MM - maxWidth - 0.4);
  const right = labelX - 6 * S;
  if (right < px(390)) fail('Nama aras terlalu panjang. Ringkaskan nama atau pilih saiz fon lain.');
  for (const k of TITLE_KEYS) {
    const w = stringWidth(cfg[k], cfg.fonts[k] * S) * (k === 'title' ? BOLD_WIDTH : 1);
    if (w > BAND.x1 - BAND.x0) fail('Tajuk terlalu panjang pada saiz fon dipilih. Ringkaskan teks atau pilih saiz fon lain.');
  }
  const note = toEnglishNote(cfg.note);
  if (GEOM.note[0] + stringWidth(note, cfg.fonts.note * S) > PAGE_W - 7 * MM) {
    fail('Nota bawah terlalu panjang pada saiz fon dipilih. Ringkaskan nota atau pilih saiz fon lain.');
  }

  // Jalur warna laut, dari dasar hingga EHW
  const bands: string[] = [];
  const band = (bottom: number, top: number, colour: string) => {
    if (top <= bottom) return;
    bands.push(rectEl(px(85), py(top), right - px(85), (top - bottom) * YS, colour));
  };
  const sea = KEYS.filter((k) => k !== 'bm' && values[k] <= values.ehw).sort((a, b) => values[a] - values[b]);
  band(142, pos[sea[0]], '#286D85');
  for (let i = 0; i < sea.length - 1; i++) band(pos[sea[i]], pos[sea[i + 1]], COLOURS[sea[i]] || '#CDE8EC');

  // Garisan rujukan, nilai dan nama aras
  const refs: string[] = [
    // Kosongkan lajur label selepas grafik statik; rajah kekal dalam sempadan baharu
    rectEl(right + 1, py(677), PAGE_W - right, py(136) - py(677), PAPER),
  ];
  for (const k of all) {
    const y = py(pos[k]);
    const colour = k === 'lsd' ? '#C3473E' : k === 'chart' ? '#FFE04A' : '#000000';
    const number = `${values[k].toFixed(3)} m`;
    const numRight = Math.max(px(79), 30 * MM + stringWidth(number, fs));
    const left = Math.max(px(85), numRight + 6 * S);
    const dash = k === 'zero' ? '' : ` stroke-dasharray="${f(7 * S)} ${f(6 * S)}"`;
    refs.push(`<line x1="${f(left)}" y1="${f(y)}" x2="${f(right)}" y2="${f(y)}" stroke="${colour}" stroke-width="${f((k === 'zero' ? 0.65 : 0.9) * S)}"${dash}/>`);
    refs.push(textEl(number, numRight, y + fs * 0.33, fs, 'end'));
    refs.push(textEl(printed[k], labelX, y + ls * FONT_CENTRAL, ls));
  }
  refs.push(textEl('NOT TO SCALE', right - 10 * S, py(151), 9.5 * S, 'end'));
  refs.push(textEl('BM', GEOM.bm[0] + stringWidth('BM', 9 * S) / 2, GEOM.bm[1], 9 * S, 'middle'));

  // Tajuk (kumpulan tiga baris — boleh diseret)
  const title = titleGeometry(cfg);
  const tx = title.center + title.offset.x, ty = title.offset.y;
  const titles = TITLE_KEYS.filter((k) => cfg[k]).map((k) =>
    textEl(cfg[k], tx, titleBaseline(k) + ty, cfg.fonts[k] * S, 'middle', k === 'title' ? '#000000' : '#333333',
      k === 'title' ? { bold: true } : { italic: true }));
  // Garisan berganda gaya buku di bawah tajuk
  titles.push(rectEl(BAND.x0 + title.offset.x, BAND.rule1 - BAND.rule1W / 2 + ty, BAND.x1 - BAND.x0, BAND.rule1W, '#000000'));
  titles.push(rectEl(BAND.x0 + title.offset.x, BAND.rule2 - BAND.rule2W / 2 + ty, BAND.x1 - BAND.x0, BAND.rule2W, '#000000'));

  let svg = scene.replace(/^\uFEFF?(<\?xml[^>]*>\s*)?/, '').trim();
  svg = fillGroup(svg, 'sea-bands', bands.join(''));
  svg = fillGroup(svg, 'reference-layer', refs.join(''));
  svg = fillGroup(svg, 'title-layer', `<g data-role="title">${titles.join('')}</g>`);
  svg = fillGroup(svg, 'note-layer', textEl(note, GEOM.note[0], GEOM.note[1], cfg.fonts.note * S));
  // Paras air dalam telaga mengikut EHW
  const wellRe = /(<path\b[^>]*?\bd=")[^"]*("[^>]*\bid="well-water")/;
  if (wellRe.test(svg)) svg = svg.replace(wellRe, `$1M324.24 196.119H333.24V${f(Math.min(610, pos.ehw))}H324.24Z$2`);

  const prefix = options.idPrefix;
  if (prefix) {
    svg = svg.replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
  }

  return {
    svg,
    config: { ...cfg, title_offset: title.offset },
    title,
    positions: Object.fromEntries(all.map((k) => [k, Math.round(pos[k] * 100) / 100])),
  };
}

// ---------------------------------------------------------------------------
// Semakan susunan aras (amaran sahaja — rajah tetap dijana)
// ---------------------------------------------------------------------------

/** Susunan lazim dari atas ke bawah bagi aras utama. */
const EXPECTED_ORDER: LevelKey[] = ['bm', 'ehw', 'mhws', 'mhwn', 'msl', 'mlwn', 'mlws', 'elw'];

/**
 * Pulangkan senarai amaran jika susunan aras kelihatan tidak logik
 * (cth. MHWS lebih rendah daripada MSL). Tidak menghalang penjanaan rajah.
 */
export function checkLevels(cfg: { values: Record<LevelKey, number>; level_names?: Partial<Record<LevelKey, string>> }): string[] {
  const v = cfg.values;
  const name = (k: LevelKey) => (cfg.level_names?.[k] || DEFAULT.level_names[k]).replace(/\*+$/, '');
  const m = (k: LevelKey) => `${Number(v[k]).toFixed(3)} m`;
  const out: string[] = [];
  if (KEYS.some((k) => !Number.isFinite(v[k]))) return out;
  for (let i = 0; i < EXPECTED_ORDER.length - 1; i++) {
    const hi = EXPECTED_ORDER[i], lo = EXPECTED_ORDER[i + 1];
    if (v[hi] <= v[lo]) out.push(`${name(hi)} (${m(hi)}) sepatutnya lebih tinggi daripada ${name(lo)} (${m(lo)}).`);
  }
  if (v.chart > v.mlws) out.push(`${name('chart')} (${m('chart')}) lazimnya di bawah ${name('mlws')} (${m('mlws')}).`);
  for (const k of KEYS) {
    if (k !== 'zero' && v[k] < v.zero) out.push(`${name(k)} (${m(k)}) berada di bawah ${name('zero')}.`);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Eksport
// ---------------------------------------------------------------------------

/** SVG kendiri: benamkan fon (base64 TTF) supaya paparan sama di mana-mana aplikasi. */
export interface FontSet { normal: string; bold?: string; italic?: string }
export function standaloneSvg(svg: string, fonts: string | FontSet): string {
  const set: FontSet = typeof fonts === 'string' ? { normal: fonts } : fonts;
  const face = (b64: string, weight: string, style: string) =>
    `@font-face{font-family:${FONT_FAMILY};font-weight:${weight};font-style:${style};src:url(data:font/ttf;base64,${b64}) format('truetype')}`;
  const style = `<style>${face(set.normal, 'normal', 'normal')}${set.bold ? face(set.bold, 'bold', 'normal') : ''}${set.italic ? face(set.italic, 'normal', 'italic') : ''}</style>`;
  const withNs = svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const out = withNs.includes('<defs>') ? withNs.replace('<defs>', `<defs>${style}`) : withNs.replace(/<svg[^>]*>/, (t) => `${t}<defs>${style}</defs>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${out}`;
}

/** Saiz piksel A4 pada DPI tertentu. */
export const a4Pixels = (dpi: number) => ({ width: Math.round((210 / 25.4) * dpi), height: Math.round((297 / 25.4) * dpi) });

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Tambah/ganti ketulan pHYs dalam PNG supaya DPI dicatat (cth. 300 dpi untuk cetakan). */
export function setPngDpi(png: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (png.length < 33 || sig.some((b, i) => png[i] !== b)) throw new Error('Bukan fail PNG.');
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  // Buang pHYs sedia ada, sisipkan selepas IHDR (8 + 25 bait)
  const parts: Uint8Array[] = [png.subarray(0, 33), chunk];
  let i = 33;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  while (i < png.length) {
    const len = view.getUint32(i);
    const type = String.fromCharCode(...png.subarray(i + 4, i + 8));
    const end = i + 12 + len;
    if (type !== 'pHYs') parts.push(png.subarray(i, end));
    i = end;
  }
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
