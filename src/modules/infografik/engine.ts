/**
 * Enjin rajah Infografik Aras Pasang Surut.
 *
 * Port TypeScript daripada renderer.py + assets/template.py (Editor Infografik v3).
 * Semua koordinat, warna, saiz dan peraturan pengesahan dikekalkan.
 * Fon output: Calibri (Carlito digunakan apabila Calibri tiada — metrik sama).
 * Rajah dihasilkan sebagai SVG (unit = mata PDF, A4 potret) supaya sama
 * untuk pratonton di skrin dan untuk eksport PDF.
 */

export const KEYS = ['bm', 'ehw', 'mhws', 'mhwn', 'msl', 'lsd', 'mlwn', 'mlws', 'datum', 'elw', 'chart', 'zero'] as const;
export type LevelKey = (typeof KEYS)[number];

export const NAMES = [
  'Bench Mark No. K 0172', 'EHW', 'MHWS', 'MHWN', 'MSL*', 'LSD', 'MLWN', 'MLWS',
  'Datum Level', 'ELW', 'Chart Datum (TLDM)', 'Zero of Tide Gauge',
];
const VALUES = [5.545, 4.04, 3.61, 2.64, 2.235, 2.128, 1.91, 1.0, 0.755, 0.62, 0.4, 0];

export type FontKey = 'title' | 'subtitle' | 'english' | 'values' | 'labels' | 'note';
export const FONT_LIMITS: Record<FontKey, [number, number, number]> = {
  title: [16, 30, 23],
  subtitle: [10, 20, 14],
  english: [9, 16, 12],
  values: [8, 14, 10],
  labels: [7, 12, 9.1],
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
  subtitle: 'Aras Pasang Surut',
  english: 'Tidal Levels',
  bm_label: NAMES[0],
  ehw_date: 'Ogos 2018',
  elw_date: 'Mac 2018',
  note: '* Diperolehi hasil dari cerapan selama 33 tahun ( 1986 - 2018 ).',
  level_names: zip(NAMES),
  values: zip(VALUES),
  fonts: Object.fromEntries(Object.entries(FONT_LIMITS).map(([k, v]) => [k, v[2]])) as Record<FontKey, number>,
  extras: [],
  title_offset: { x: 0, y: 0 },
};

const DEFAULT_Y: Record<LevelKey, number> = zip([624, 530, 490, 430, 400, 375, 350, 290, 266, 244, 222, 190]);
const DIAGRAM_Y_SCALE = 1.15;
const DIAGRAM_DOWN = 30.0;
const HEADING_UP = 20.0;

// Halaman A4 dan transformasi jilidan (margin kiri 30 mm, kanan 15 mm)
export const PAGE_W = 595.275590551;
export const PAGE_H = 841.88976378;
const MM = 72 / 25.4;
const BIND_S = ((210 - 30 - 15) * MM) / 551;
const BIND_TX = 30 * MM - 31 * BIND_S;
const BIND_TY = PAGE_H - (PAGE_H - 713 * BIND_S) / 2 - BIND_S * (PAGE_H - 34);

// Metrik fon Calibri (lebar huruf sama dengan Carlito, klon Calibri berlesen OFL).
// Lebar dalam unit fon (unitsPerEm 2048) bagi U+0020–U+024F; 0 = tiada glif.
const CALIBRI_UPM = 2048;
const CALIBRI_FIRST = 0x20;
const CALIBRI_NOTDEF = 1038;
const CALIBRI_WIDTHS = [463,667,821,1020,1038,1464,1397,452,621,621,1020,1020,511,627,517,791,1038,1038,1038,1038,1038,1038,1038,1038,1038,1038,548,548,1020,1020,1020,949,1831,1185,1114,1092,1260,1000,941,1292,1276,516,653,1064,861,1751,1322,1356,1058,1378,1112,941,998,1314,1162,1822,1063,998,959,628,791,628,1020,1020,596,981,1076,866,1076,1019,625,964,1076,470,490,931,470,1636,1076,1080,1076,1076,714,801,686,1076,925,1464,887,927,809,644,943,644,1020,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,463,667,1020,1038,1020,1038,1020,1020,804,1709,824,1049,1020,0,1038,807,694,1020,688,685,598,1126,1200,517,629,504,865,1049,1303,1375,1383,949,1185,1185,1185,1185,1185,1185,1563,1092,1000,1000,1000,1000,516,516,516,516,1279,1322,1356,1356,1356,1356,1356,1020,1359,1314,1314,1314,1314,998,1058,1080,981,981,981,981,981,981,1583,866,1019,1019,1019,1019,470,470,470,470,1076,1076,1080,1080,1080,1080,1080,1020,1084,1076,1076,1076,1076,927,1076,927,1185,981,1185,981,1185,981,1092,866,1092,866,1092,866,1092,866,1260,1164,1279,1130,1000,1019,1000,1019,1000,1019,1000,1019,1000,1019,1292,964,1292,964,1292,964,1292,964,1276,1076,1344,1091,516,470,516,470,516,470,516,470,516,470,1170,960,653,490,1064,931,931,861,470,861,470,866,540,1118,765,880,507,1322,1076,1322,1076,1322,1076,1186,1287,1076,1356,1080,1356,1080,1356,1080,1775,1740,1112,714,1112,714,1112,714,941,801,941,801,941,801,941,801,998,686,998,708,998,700,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1822,1464,998,927,998,959,809,959,809,959,809,497,1130,1260,1101,1076,1088,1076,1122,1181,947,1279,1406,1101,1076,1072,1000,1317,970,941,1020,1294,1162,1603,592,550,1064,931,577,948,1801,1322,1100,1356,1428,1184,1583,1342,1252,1076,1112,941,801,939,882,736,1087,686,998,1478,1234,1360,1314,1090,1020,959,809,970,970,970,870,1038,1038,872,801,1076,499,809,1175,667,2219,2069,1885,1539,1351,960,1975,1812,1566,1185,981,516,470,1356,1080,1314,1076,1314,1076,1314,1076,1314,1076,1314,1076,1019,1185,981,1185,981,1563,1583,1292,1100,1292,964,1064,931,1356,1080,1356,1080,970,970,490,2197,2069,1885,1292,964,1832,1236,1322,1076,1185,981,1563,1583,1359,1084,1185,981,1185,981,1000,1019,1000,1019,516,470,516,470,1356,1080,1356,1080,1112,714,1112,714,1314,1076,1314,1076,941,801,998,686,970,970,1276,1076,1316,1229,1038,1038,1007,844,1185,981,1000,1019,1356,1080,1356,1080,1356,1080,1356,1080,998,927,649,1259,686,490,1683,1682,1185,1092,866,861,998,801,809,916,916,1131,1349,1173,1000,1019,673,576,1290,1076,1129,767,1184,994];
const FONT_ASCENT = 0.75;
const FONT_DESCENT = -0.25;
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

// Kedudukan gambar bangunan (dari jejak alfa city.png 1448x1086, bbox 42,133,1410,946)
const IMG_SCALE = 57 / (1410 - 42);
const IMAGE_X = 87 - 42 * IMG_SCALE;
const IMAGE_BASE = (1086 - 946) * IMG_SCALE;
const IMAGE_W = 1448 * IMG_SCALE;
const IMAGE_H = 1086 * IMG_SCALE;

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
  source_x: number;
  source_y: number;
  /** Kotak kumpulan tajuk dalam koordinat halaman (mata, asal di kiri atas) */
  rect: [number, number, number, number];
  /** Kotak tanpa offset — untuk mengehadkan seretan */
  baseRect: [number, number, number, number];
}

export function titleGeometry(cfg: InfografikConfig): TitleGeometry {
  const s = BIND_S, tx = BIND_TX, ty = BIND_TY, w = PAGE_W, h = PAGE_H;
  const lineFactor = Math.max(1, 1 / (FONT_ASCENT - FONT_DESCENT));
  const defaultX = (30 * MM + w - 7 * MM) / 2;
  const rects: number[][] = [];
  for (const [key, y] of [['title', 791], ['subtitle', 763], ['english', 744]] as const) {
    if (!cfg[key]) continue;
    const size = cfg.fonts[key];
    const width = stringWidth(cfg[key], size) * s;
    const baseline = h - (y * s + ty) - HEADING_UP;
    const asc = FONT_ASCENT * lineFactor * size * s;
    const desc = FONT_DESCENT * lineFactor * size * s;
    rects.push([defaultX - width / 2, baseline - asc, defaultX + width / 2, baseline - desc]);
  }
  const g = [
    Math.min(...rects.map((r) => r[0])), Math.min(...rects.map((r) => r[1])),
    Math.max(...rects.map((r) => r[2])), Math.max(...rects.map((r) => r[3])),
  ] as [number, number, number, number];
  const dx = Math.max(30 * MM - g[0], Math.min(w - 7 * MM - g[2], cfg.title_offset.x));
  const dy = Math.max(15 * MM - g[1], Math.min(h - 15 * MM - g[3], cfg.title_offset.y));
  return {
    offset: { x: dx, y: dy },
    source_x: (defaultX + dx - tx) / s,
    source_y: 791 + (HEADING_UP - dy) / s,
    rect: [g[0] + dx, g[1] + dy, g[2] + dx, g[3] + dy],
    baseRect: g,
  };
}

function positions(values: Record<string, number>, fonts: Record<FontKey, number>): Record<string, number> {
  const ordered = Object.keys(values).sort((a, b) => values[a] - values[b]);
  const gaps = ordered.slice(1).map((k) =>
    Math.max(22, fonts.values + 6, fonts.labels * (['bm', 'chart', 'zero'].includes(k) ? 2 : 1) + 6));
  const keys = Object.keys(values);
  if (keys.length === 12 && KEYS.every((k) => Math.abs(values[k] - DEFAULT.values[k]) < 1e-10)) {
    if (ordered.slice(1).every((b, i) => DEFAULT_Y[b as LevelKey] - DEFAULT_Y[ordered[i] as LevelKey] >= gaps[i])) {
      return { ...DEFAULT_Y };
    }
  }
  const low = values[ordered[0]];
  const span = values[ordered[ordered.length - 1]] - low;
  const extra = 434 - gaps.reduce((a, b) => a + b, 0);
  if (extra < 0) fail('Kurangkan saiz fon atau bilangan aras supaya label muat pada A4.');
  const pos: Record<string, number> = { [ordered[0]]: 190 };
  let minimum = 0;
  ordered.slice(1).forEach((k, i) => {
    minimum += gaps[i];
    pos[k] = 190 + minimum + (extra * (values[k] - low)) / span;
  });
  return pos;
}

// ---------------------------------------------------------------------------
// Penulis SVG kecil yang meniru API kanvas reportlab (asal di kiri bawah)
// ---------------------------------------------------------------------------

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n: number) => (Math.abs(n) < 1e-9 ? '0' : Number(n.toFixed(4)).toString());

type Pt = [number, number];

class PathBuilder {
  d: string[] = [];
  moveTo(x: number, y: number) { this.d.push(`M${f(x)} ${f(y)}`); return this; }
  lineTo(x: number, y: number) { this.d.push(`L${f(x)} ${f(y)}`); return this; }
  curveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
    this.d.push(`C${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)} ${f(x)} ${f(y)}`); return this;
  }
  rect(x: number, y: number, w: number, h: number) {
    this.d.push(`M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`); return this;
  }
  close() { this.d.push('Z'); return this; }
  toString() { return this.d.join(''); }
}

class SvgCanvas {
  out: string[] = [];
  defs: string[] = [];
  private depth: number[] = [];
  private open = 0;
  private fillCol = '#000000';
  private strokeCol = '#000000';
  private lw = 1;
  private dash: number[] = [];
  private fillAlpha = 1;
  private stack: { fillCol: string; strokeCol: string; lw: number; dash: number[]; fillAlpha: number }[] = [];
  private clipId = 0;
  inDiagram = false;

  saveState() {
    this.stack.push({ fillCol: this.fillCol, strokeCol: this.strokeCol, lw: this.lw, dash: [...this.dash], fillAlpha: this.fillAlpha });
    this.depth.push(this.open);
    this.open = 0;
  }
  restoreState() {
    for (; this.open > 0; this.open--) this.out.push('</g>');
    this.open = this.depth.pop() ?? 0;
    Object.assign(this, this.stack.pop());
  }
  private group(attr: string) { this.out.push(`<g ${attr}>`); this.open++; }
  translate(x: number, y: number) { this.group(`transform="translate(${f(x)} ${f(y)})"`); }
  scale(x: number, y: number) { this.group(`transform="scale(${f(x)} ${f(y)})"`); }
  clipPath(p: PathBuilder) {
    const id = `ifg-clip-${++this.clipId}`;
    this.defs.push(`<clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="${p}"/></clipPath>`);
    this.group(`clip-path="url(#${id})"`);
  }
  setFill(c: string) { this.fillCol = c; }
  setStroke(c: string) { this.strokeCol = c; }
  setLineWidth(w: number) { this.lw = w; }
  setDash(d: number[] = []) { this.dash = d; }
  setFillAlpha(a: number) { this.fillAlpha = a; }
  private fa() { return this.fillAlpha < 1 ? ` fill-opacity="${f(this.fillAlpha)}"` : ''; }

  fillPath(p: PathBuilder) { this.out.push(`<path d="${p}" fill="${this.fillCol}"${this.fa()}/>`); }
  strokePath(p: PathBuilder) {
    const dash = this.dash.length ? ` stroke-dasharray="${this.dash.join(' ')}"` : '';
    this.out.push(`<path d="${p}" fill="none" stroke="${this.strokeCol}" stroke-width="${f(this.lw)}"${dash}/>`);
  }
  circle(x: number, y: number, r: number) {
    this.out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${this.fillCol}"${this.fa()}/>`);
  }
  image(href: string, x: number, y: number, w: number, h: number) {
    const op = this.fillAlpha < 1 ? ` opacity="${f(this.fillAlpha)}"` : '';
    this.out.push(`<image href="${href}" x="0" y="0" width="${f(w)}" height="${f(h)}" preserveAspectRatio="none" transform="matrix(1 0 0 -1 ${f(x)} ${f(y + h)})"${op}/>`);
  }
  /** Teks pada garis dasar (x,y); diterbalikkan semula supaya tegak. */
  drawString(x: number, y: number, t: string, size: number, anchor: 'start' | 'middle' = 'start', extraAttr = '') {
    const sy = this.inDiagram ? -1 / DIAGRAM_Y_SCALE : -1;
    const a = anchor === 'middle' ? ' text-anchor="middle"' : '';
    this.out.push(
      `<text transform="matrix(1 0 0 ${f(sy)} ${f(x)} ${f(y)})" font-family="${FONT_FAMILY}" font-size="${f(size)}" fill="${this.fillCol}"${this.fa()}${a} xml:space="preserve"${extraAttr}>${esc(t)}</text>`,
    );
  }
}

export interface RenderResult {
  svg: string;
  config: InfografikConfig;
  title: TitleGeometry;
  positions: Record<string, number>;
}

/** Hasilkan rajah sebagai SVG A4 (unit mata). `cityHref` = URL gambar bangunan. */
export function renderSvg(data: any, cityHref: string): RenderResult {
  const cfg = normalise(data);
  const vals: Record<string, number> = { ...cfg.values };
  const allKeys: string[] = [...KEYS];
  const allNames: string[] = [...NAMES];
  cfg.extras.forEach((row, i) => {
    const key = `extra_${i}`;
    allKeys.push(key); allNames.push(row.label); vals[key] = row.value;
  });
  const pos = positions(vals, cfg.fonts);

  const printed = allKeys.map((k, i) => {
    const name = (KEYS as readonly string[]).includes(k) ? cfg.level_names[k as LevelKey] : allNames[i];
    const date = k === 'ehw' ? cfg.ehw_date : k === 'elw' ? cfg.elw_date : '';
    return name + (date ? ` (${date})` : '');
  });
  const rightText = (PAGE_W - 7 * MM - BIND_TX) / BIND_S;
  const labelWidth = Math.max(...printed.map((t) => stringWidth(t, cfg.fonts.labels)));
  const LABEL_X = Math.min(499, rightText - labelWidth - 0.5);
  const PLOT_R = LABEL_X - 6;
  if (PLOT_R < 390) fail('Nama aras terlalu panjang untuk A4 pada saiz fon ini. Ringkaskan nama tersebut; saiz fon tidak dikecilkan secara automatik.');
  for (const [key, limit] of [['title', 510], ['subtitle', 510], ['english', 510], ['note', 529]] as const) {
    if (stringWidth(cfg[key], cfg.fonts[key]) > limit) fail('Teks terlalu panjang pada saiz fon dipilih. Ringkaskan teks atau pilih saiz fon lain.');
  }
  const TITLE = titleGeometry(cfg);

  // Kedudukan gelombang MSL pada pantai yang sama dengan rajah asal
  const curves: Pt[][] = [
    [[155, pos.bm - 14], [172, pos.bm - 14], [174, 531], [184, 492]],
    [[184, 492], [193, 452], [202, 399], [213, 352]],
    [[213, 352], [224, 310], [225, 278], [241, 249]],
    [[241, 249], [260, 213], [285, 211], [316, 192]],
    [[316, 192], [425, 172], [495, 160], [562, 156]],
  ];
  const samples: Pt[] = [];
  for (const pts of curves) {
    for (let j = 0; j <= 200; j++) {
      const t = j / 200;
      const wts = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      samples.push([0, 1].map((ax) => wts.reduce((a, wv, n) => a + wv * pts[n][ax], 0)) as Pt);
    }
  }
  const isDefault = allKeys.length === 12 && KEYS.every((k) => vals[k] === DEFAULT.values[k]);
  let WAVE_X = 203;
  if (!isDefault) {
    let best = samples[0];
    for (const p of samples) if (Math.abs(p[1] - pos.msl) < Math.abs(best[1] - pos.msl)) best = p;
    WAVE_X = Math.min(PLOT_R, Math.max(85, best[0]));
  }

  const V = vals;
  const Y = (k: string) => pos[k];
  const c = new SvgCanvas();
  const navy = '#163D4D';

  const txt = (t: string, x: number, y: number, size = 9, col = navy) => {
    c.setFill(col); c.drawString(x, y, t, size);
  };
  const right = (t: string, x: number, y: number, size = 9, col = navy) => txt(t, x - stringWidth(t, size), y, size, col);
  const line = (x: number, y: number, x2: number, y2: number, col: string, lw = 0.6, dash?: number[]) => {
    c.setStroke(col); c.setLineWidth(lw); c.setDash(dash ?? []);
    c.strokePath(new PathBuilder().moveTo(x, y).lineTo(x2, y2)); c.setDash();
  };
  const poly = (points: Pt[], col: string) => {
    const p = new PathBuilder().moveTo(...points[0]);
    for (const pt of points.slice(1)) p.lineTo(...pt);
    p.close(); c.setFill(col); c.fillPath(p);
  };
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    c.setFill(col); c.fillPath(new PathBuilder().rect(x, y, w, h));
  };
  const circle = (x: number, y: number, r: number, col: string) => { c.setFill(col); c.circle(x, y, r); };

  const W = PAGE_W, H = PAGE_H;
  rect(0, 0, W, H, '#FBFCFA');

  // ---- Bahagian rajah (diregang menegak 1.15x, teks dikompensasi) ----
  c.inDiagram = true;
  c.saveState();
  c.translate(0, 136 - DIAGRAM_DOWN / BIND_S); c.scale(1, DIAGRAM_Y_SCALE); c.translate(0, -136);
  const L = 85, R = PLOT_R;
  c.saveState();
  c.clipPath(new PathBuilder().rect(L, 136, R - L, 541));
  rect(L, 142, R - L, 535, '#FBFCFA');
  const colours: Record<string, string> = {
    zero: '#29748C', chart: '#337F98', elw: '#3A8BA3', datum: '#499AB0', mlws: '#63ADC0', mlwn: '#85C2CF',
    lsd: '#9ECFD8', msl: '#B8DFE5', mhwn: '#CDE8EC', mhws: '#E0F0F1', ehw: '#E0F0F1',
  };
  const seaKeys = KEYS.filter((k) => k !== 'bm' && V[k] <= V.ehw).sort((a, b) => V[a] - V[b]);
  rect(L, 142, R - L, Y('zero') - 142, '#286D85');
  for (let i = 0; i + 1 < seaKeys.length; i++) {
    const lo = seaKeys[i], hi = seaKeys[i + 1];
    rect(L, Y(lo), R - L, Y(hi) - Y(lo), colours[lo] ?? '#D9ECF0');
  }

  const ground = Y('bm') - 14;
  const coastPath = () =>
    new PathBuilder().moveTo(L, ground).lineTo(155, ground)
      .curveTo(172, ground, 174, 531, 184, 492)
      .curveTo(193, 452, 202, 399, 213, 352)
      .curveTo(224, 310, 225, 278, 241, 249)
      .curveTo(260, 213, 285, 211, 316, 192)
      .curveTo(425, 172, 495, 160, 562, 156);
  const land = coastPath().lineTo(R, 136).lineTo(L, 136).close();
  c.setFill('#DCC7A4'); c.fillPath(land);
  c.saveState();
  c.clipPath(coastPath().lineTo(R, 136).lineTo(L, 136).close());
  poly([[L, 136], [R, 136], [R, 230], [330, 235], [250, 227], [180, 241], [L, 233]], '#A48B6E');
  poly([[L, 233], [180, 241], [250, 227], [330, 235], [R, 230], [R, 320], [330, 327], [240, 312], [155, 330], [L, 318]], '#BBA07A');
  poly([[L, 318], [155, 330], [240, 312], [330, 327], [R, 320], [R, 416], [312, 421], [245, 408], [169, 428], [L, 418]], '#CCB18A');
  poly([[L, 418], [169, 428], [245, 408], [312, 421], [R, 416], [R, 510], [L, 510]], '#DBC19B');
  for (const [x, y] of [[110, 270], [161, 300], [213, 240], [125, 365], [183, 395], [223, 343], [115, 470], [170, 453]]) {
    line(x, y, x + 7, y + 1, '#B29B7E', 0.65);
  }
  c.restoreState();
  c.setStroke('#9F947C'); c.setLineWidth(0.9); c.strokePath(coastPath());
  poly([[L, ground], [155, ground], [164, ground - 3], [164, ground + 2], [155, ground + 5], [L, ground + 5]], '#7F9D72');

  c.saveState(); c.setFillAlpha(0.7);
  c.image(cityHref, IMAGE_X, ground + 5 - IMAGE_BASE, IMAGE_W, IMAGE_H);
  c.restoreState();

  const stationOffset = ground + 5 - 509;
  const stationScale = 0.62;
  c.saveState();
  c.translate(-30, 0);
  for (const [pileX, pileBottom] of [[207, 480], [269, 220]]) {
    c.saveState(); c.setFillAlpha(0.68);
    rect(pileX + 2, pileBottom, 4, ground - pileBottom, '#A9B8B4');
    rect(pileX + 2.5, pileBottom, 0.8, ground - pileBottom, '#D5DED6');
    c.restoreState();
    c.saveState(); c.setFillAlpha(0.56);
    if (pileBottom < Y('msl')) rect(pileX + 2, pileBottom, 4, Y('msl') - pileBottom, '#7FB2BB');
    c.restoreState();
  }
  const wl = 322.24, wr = 335.24, wb = 270;
  rect(wl, wb, wr - wl, ground - wb, '#799493');
  rect(wl + 2, wb + 3, wr - wl - 4, ground - wb - 3, '#E1ECE8');
  rect(wl + 2, wb + 3, wr - wl - 4, Y('msl') - wb - 3, '#5BA5BD');
  for (const cy of [ground - 18, 450, 355, 285]) rect(wl - 2, cy, wr - wl + 4, 3, '#667E81');

  poly([[185, ground + 5], [355, ground + 5], [360, ground + 8], [190, ground + 8]], '#D5DDD5');
  rect(185, ground, 170, 5, '#8DA2A4');
  c.saveState();
  c.translate(215.9, ground * (1 - stationScale));
  c.scale(stationScale, stationScale);
  c.translate(464, stationOffset);
  c.scale(-1, 1);
  poly([[239, 501], [330, 501], [359, 505], [359, 511], [330, 507], [239, 507]], '#789195');
  poly([[239, 511], [251, 515], [330, 515], [359, 511], [330, 507], [239, 507]], '#BAC7C5');
  poly([[330, 507], [359, 511], [359, 505], [330, 501]], '#91A6A5');
  line(239, 507, 330, 507, '#E2E8E1', 0.85);
  poly([[246, 512], [264, 507.8], [305, 507.8], [326, 512], [323, 514], [289, 513], [251, 513], [236, 523]], '#8B9D9D');
  for (const x of [239, 261, 286, 309]) line(x, 515, x, 535, '#7E9299', 1.15);
  line(239, 535, 309, 535, '#7E9299', 1.15);
  line(239, 525, 309, 525, '#A6B5B9', 0.7);

  c.saveState();
  c.translate(282, 509); c.scale(0.62, 0.62); c.translate(-282, -509);
  c.translate(12, 0);
  c.translate(0, -254.5);
  c.scale(1, 1.5);
  poly([[234, 513], [251, 509], [251, 558], [234, 562]], '#123C5D');
  poly([[251, 509], [289, 509], [289, 558], [251, 558]], '#0B4B78');
  poly([[289, 509], [308, 513], [308, 562], [289, 558]], '#17678F');
  line(251, 509, 251, 558, '#2D7298', 0.7);
  line(289, 509, 289, 558, '#073B62', 1);
  rect(255, 534, 26, 21, '#D8E6D8');
  rect(256, 535, 24, 19, '#F0F0DC');
  circle(259, 551, 1.3, '#7A8E63');
  [15, 18, 17, 13, 17].forEach((width, j) => line(260, 549 - j * 2.4, 260 + width, 549 - j * 2.4, '#738E87', 0.45));
  for (const [x, y] of [[256, 535], [280, 535], [256, 554], [280, 554]]) circle(x, y, 0.45, '#788F91');
  poly([[285, 539], [295, 539], [302, 542], [302, 555], [295, 553], [285, 553]], '#DBE3DE');
  line(285, 539, 295, 539, '#AABBB7', 0.7);
  line(290, 539, 283, 530, '#192F3F', 0.9);
  line(283, 530, 283, 517, '#192F3F', 0.9);
  poly([[298, 515], [307, 517], [307, 558], [298, 556]], '#E9E9D9');
  poly([[300, 517], [305, 518], [305, 555], [300, 554]], '#274E65');
  for (const x of [300, 302, 304, 306]) line(x, 517 + (x - 300) * 0.15, x, 555 + (x - 300) * 0.15, '#D5DDD7', 0.8);
  for (const y of [524, 535, 546, 554]) line(298, y, 307, y + 1.5, '#D5DDD7', 0.7);
  circle(300, 542, 0.8, '#BCBC9C');
  const roof: Pt[] = [[227, 563], [248, 568], [292, 568], [316, 563], [294, 559], [248, 559]];
  poly(roof.map(([x, y]) => [x, y - 6] as Pt), '#BECBC7');
  poly([[227, 557], [248, 553], [248, 559], [227, 563]], '#B6C4C1');
  poly([[248, 553], [294, 553], [294, 559], [248, 559]], '#D2DAD3');
  poly([[294, 553], [316, 557], [316, 563], [294, 559]], '#BFCFC9');
  poly(roof, '#EBEEE6');
  line(248, 559, 294, 559, '#FAFAF5', 1);
  c.restoreState();
  for (const [x, y] of [[239, 507], [274, 507], [309, 507], [330, 507], [359, 511]]) line(x, y, x, y + 21, '#9AAEAF', 1.4);
  line(239, 528, 330, 528, '#A7B9B9', 1.4);
  line(330, 528, 359, 532, '#A7B9B9', 1.4);
  line(239, 517, 330, 517, '#6E969F', 1);
  line(330, 517, 359, 521, '#6E969F', 1);
  line(235, 510, 235, 548, '#8F9F9E', 2.3);
  line(234.5, 511, 234.5, 548, '#E1E6DC', 0.6);
  for (const my of [517, 548]) line(232, my, 239, my, '#5F737A', 1.3);
  line(235, 548, 180, 548, '#8B9B9D', 1.7);
  line(235, 545, 180, 545, '#607D89', 0.7);
  rect(177, 544, 7, 4, '#425963');
  poly([[175, 544], [185, 544], [186, 540], [176, 539]], '#758E97');
  c.saveState();
  c.setStroke('#A7BCC1'); c.setLineWidth(0.65);
  for (const [wy, hw] of [[530, 4], [522, 6], [513, 8]]) {
    c.strokePath(new PathBuilder().moveTo(180 - hw, wy).curveTo(180 - hw * 0.55, wy - 2.5, 180 + hw * 0.55, wy - 2.5, 180 + hw, wy));
  }
  c.restoreState();
  c.restoreState();
  c.restoreState();

  const bmX = 151;
  poly([[bmX - 8, ground], [bmX - 6, ground + 10], [bmX + 6, ground + 10], [bmX + 8, ground]], '#A8B2AA');
  line(bmX - 6, ground + 10, bmX + 6, ground + 10, '#7B8C86', 0.6);
  c.setFill('#B99451');
  c.fillPath(new PathBuilder().moveTo(bmX - 3, ground + 12).curveTo(bmX - 3, ground + 14.7, bmX + 3, ground + 14.7, bmX + 3, ground + 12).close());
  txt('BM', bmX - 7, ground + 19, 9, '#000000');
  txt('DARATAN', 99, ground - 29, 8.6, '#000000');
  txt('LAUT', 350, 495, 8.6, '#000000');

  const surface = new PathBuilder().moveTo(WAVE_X, Y('msl'));
  for (let i = 0; i <= Math.trunc(R - WAVE_X); i++) {
    const x = WAVE_X + i;
    surface.lineTo(x, Y('msl') + 1.4 * Math.sin(((x - 245) * 2 * Math.PI) / 64));
  }
  c.setStroke('#000000'); c.setLineWidth(0.7); c.strokePath(surface);
  c.restoreState(); // tamat keratan (clip)

  // Pudarkan tepi ilustrasi ke dalam halaman
  c.saveState();
  c.setFill('#FBFCFA');
  for (let i = 0; i < 60; i++) {
    const t = (i + 0.5) / 60;
    c.setFillAlpha((1 - t) ** 1.5);
    c.fillPath(new PathBuilder().rect(L + (i * 16) / 60, 136, 16 / 60 + 0.01, 541));
    c.fillPath(new PathBuilder().rect(R - ((i + 1) * 18) / 60, 136, 18 / 60 + 0.01, 541));
    c.fillPath(new PathBuilder().rect(L, 136 + (i * 34) / 60, R - L, 34 / 60 + 0.01));
  }
  c.restoreState();

  // Garis rujukan, nilai dan nama aras
  allKeys.forEach((k, i) => {
    const col = '#000000';
    const v = V[k];
    const y = Y(k);
    const fs = cfg.fonts.values;
    const valueText = `${v.toFixed(3)} m`;
    const valueRight = Math.max(79, 31 + stringWidth(valueText, fs));
    const refLeft = Math.max(L, valueRight + 6);
    if (k !== 'msl') line(refLeft, y, R, y, col, k === 'zero' ? 0.65 : 0.5, k === 'zero' ? undefined : [3, 4]);
    else line(refLeft, y, WAVE_X, y, col, 0.5, [3, 3]);
    right(valueText, valueRight, y - fs * 0.33, fs, col);
    const ls = cfg.fonts.labels;
    const ly = y - (FONT_ASCENT * 1000 * ls) / 2000;
    txt(printed[i], LABEL_X, ly, ls, col);
  });

  c.restoreState();
  c.inDiagram = false;
  line(33, 125 - DIAGRAM_DOWN / BIND_S, 562, 125 - DIAGRAM_DOWN / BIND_S, '#D6E0DB', 0.75);
  txt(cfg.note, 33, 107 - DIAGRAM_DOWN / BIND_S, cfg.fonts.note, '#000000');

  // Tajuk (kumpulan tiga baris — boleh diseret)
  c.out.push('<g data-role="title">');
  for (const [key, delta] of [['title', 0], ['subtitle', 28], ['english', 47]] as const) {
    c.setFill('#222222');
    c.drawString(TITLE.source_x, TITLE.source_y - delta, cfg[key], cfg.fonts[key], 'middle');
  }
  c.out.push('</g>');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}">` +
    `<defs>${c.defs.join('')}</defs>` +
    `<rect x="0" y="0" width="${f(W)}" height="${f(H)}" fill="#FBFCFA"/>` +
    `<g transform="matrix(${f(BIND_S)} 0 0 ${f(-BIND_S)} ${f(BIND_TX)} ${f(H - BIND_TY)})">` +
    c.out.join('') +
    `</g></svg>`;

  return {
    svg,
    config: { ...cfg, title_offset: TITLE.offset },
    title: TITLE,
    positions: Object.fromEntries(allKeys.map((k) => [k, Math.round(pos[k] * 100) / 100])),
  };
}

export const PAGE_MM = { left: 30, rightMin: 7 };
export const MM_TO_PT = MM;
