import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLevels, DEFAULT, renderSvg, setPngDpi, standaloneSvg, a4Pixels } from './engine.ts';
import { readShd, summarise, monthLabel } from './shdLevels.ts';
import { loadStations, upsertStation, deleteStation, exportStations, importStations } from './stations.ts';

const shd = readFileSync(new URL('../../../public/assets/SHD22_Langkawi.TXT', import.meta.url), 'utf8');
const scene = readFileSync(new URL('./assets/scene.svg', import.meta.url), 'utf8');

test('SHD Langkawi: MSL, EHW, ELW dan nota dikira', () => {
  const [st] = readShd(shd);
  assert.equal(st.stationName, 'PULAU LANGKAWI');
  assert.deepEqual(st.years.map((y) => y.year), [2021, 2022, 2023]);
  assert.deepEqual(st.suggested, [2022, 2022], 'tahun separa (17 & 7 hari) tidak dicadangkan');
  const s = summarise(st);
  assert.equal(s.ehw.value, 4.1);
  assert.equal(s.ehw.label, 'May 2022');
  assert.equal(s.elw.value, 0.67);
  assert.equal(s.elw.label, 'March 2022');
  assert.ok(s.msl > 2.3 && s.msl < 2.4, `MSL ${s.msl}`);
  assert.equal(s.note, '* Derived from 1 year of observations ( 2022 ).');
  const all = summarise(st, 2021, 2023);
  assert.equal(all.yearCount, 3);
  assert.match(all.note, /3 years of observations \( 2021 - 2023 \)/);
  assert.throws(() => summarise(st, 1990, 1991), /Tiada data/);
});

test('label bulan (Inggeris)', () => {
  assert.equal(monthLabel('2018-08-03'), 'August 2018');
  assert.equal(monthLabel('2018-12-31'), 'December 2018');
});

test('SHD diisi ke infografik menghasilkan rajah sah', () => {
  const s = summarise(readShd(shd)[0]);
  const cfg = { ...DEFAULT, values: { ...DEFAULT.values, msl: s.msl, ehw: s.ehw.value, elw: s.elw.value }, ehw_date: s.ehw.label, elw_date: s.elw.label, note: s.note };
  const r = renderSvg(cfg, scene);
  assert.match(r.svg, /EHW \(May 2022\)/);
});

test('semakan susunan aras', () => {
  assert.deepEqual(checkLevels(DEFAULT), []);
  const w = checkLevels({ ...DEFAULT, values: { ...DEFAULT.values, mhws: 2.0 } });
  assert.ok(w.some((m) => /MHWS \(2\.000 m\) sepatutnya lebih tinggi daripada MHWN/.test(m)), w.join('\n'));
  assert.ok(checkLevels({ ...DEFAULT, values: { ...DEFAULT.values, chart: 1.2 } }).some((m) => /Chart Datum/.test(m)));
  assert.ok(checkLevels({ ...DEFAULT, values: { ...DEFAULT.values, datum: -0.1 } }).some((m) => /di bawah Zero/.test(m)));
});

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
}

test('stesen tersimpan: simpan, ganti, padam, eksport & import', () => {
  const st = memStore();
  upsertStation(st, 'Pulau Pinang', { ...DEFAULT, title: 'PULAU PINANG' });
  upsertStation(st, '  Langkawi ', DEFAULT);
  let list = upsertStation(st, 'langkawi', { ...DEFAULT, note: 'baru' });
  assert.deepEqual(list.map((s) => s.name), ['langkawi', 'Pulau Pinang']);
  assert.equal(loadStations(st)[0].config.note, 'baru');
  assert.throws(() => upsertStation(st, '   ', DEFAULT), /Isi nama/);
  const backup = exportStations(loadStations(st));
  list = deleteStation(st, 'Pulau Pinang');
  assert.equal(list.length, 1);
  const other = memStore();
  const res = importStations(other, backup);
  assert.equal(res.count, 2);
  assert.throws(() => importStations(other, '{"x":1}'), /senarai stesen/);
});

test('SVG kendiri membenamkan fon; PNG diberi 300 dpi', () => {
  const s = standaloneSvg(renderSvg({}, scene).svg, 'AAAA');
  assert.match(s, /^<\?xml/);
  assert.match(s, /@font-face\{font-family:IfgCalibri;font-weight:normal;font-style:normal;src:url\(data:font\/ttf;base64,AAAA\)/);
  const set = standaloneSvg(renderSvg({}, scene).svg, { normal: 'AAAA', bold: 'BBBB', italic: 'CCCC' });
  assert.match(set, /font-weight:bold;font-style:normal;src:url\(data:font\/ttf;base64,BBBB\)/);
  assert.match(set, /font-weight:normal;font-style:italic;src:url\(data:font\/ttf;base64,CCCC\)/);
  assert.deepEqual(a4Pixels(300), { width: 2480, height: 3508 });
  // PNG 1x1 minimum
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  const out = setPngDpi(setPngDpi(png, 300), 300);
  const txt = Buffer.from(out).toString('latin1');
  assert.equal(txt.split('pHYs').length - 1, 1, 'satu ketulan pHYs sahaja');
  const i = txt.indexOf('pHYs');
  assert.equal(Buffer.from(out).readUInt32BE(i + 4), 11811);
  assert.equal(out.length, png.length + 21);
});

test('stesen rosak dalam fail import ditolak, bukan menyebabkan ralat', () => {
  const st = memStore();
  const bad = JSON.stringify({ stations: [
    { name: 'Tiada nilai', config: { values: { msl: 2 } } },
    { name: 'Extras salah', config: { ...DEFAULT, extras: { label: 'x' } } },
    { name: 'Baik', config: DEFAULT },
  ] });
  const r = importStations(st, bad);
  assert.equal(r.count, 1);
  assert.deepEqual(r.list.map((s) => s.name), ['Baik']);
  assert.throws(() => importStations(memStore(), JSON.stringify({ stations: [{ name: 'X', config: { values: {} } }] })), /Tiada stesen sah/);
});

test('tajuk gaya buku: tebal, subtajuk condong, garisan berganda; teks Inggeris', () => {
  const r = renderSvg({ ...DEFAULT, subtitle: 'Aras Pasang Surut', ehw_date: 'Ogos 2018', elw_date: 'MAC 2018',
    note: '* Diperolehi hasil dari cerapan selama 33 tahun ( 1986 - 2018 ).' }, scene);
  assert.match(r.svg, /font-weight="bold"[^>]*>PULAU LANGKAWI</);
  assert.match(r.svg, /font-style="italic"[^>]*>TIDAL LEVELS</);
  assert.ok(!r.svg.includes('Aras Pasang Surut'), 'subtajuk Melayu tidak dicetak');
  assert.match(r.svg, /EHW \(August 2018\)/);
  assert.match(r.svg, /ELW \(MARCH 2018\)/);
  assert.match(r.svg, />\* Derived from 33 years of observations \( 1986 - 2018 \)\.</);
  const rules = r.svg.match(/<rect x="85\.0394" y="[\d.]+" width="476\.2205" height="(2\.2677|0\.5669)" fill="#000000"\/>/g) || [];
  assert.equal(rules.length, 2, 'garisan tebal 0.8 mm + nipis 0.2 mm dari 30 hingga 198 mm');
});
