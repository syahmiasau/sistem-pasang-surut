import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRaw, mypsgsurutCsv, portalCsv, perbaniCsv, perbaniRows, checkMslSm, outputNames, STAP_STATIONS, type Tide } from './ramalan.ts';

/** Sheet raw kecil: blok JANUARY/FEBRUARY, hari 1 & 2 Januari, hari 1 Februari */
function sampleRows(): unknown[][] {
  const blank = () => new Array(32).fill(null);
  const rows: unknown[][] = [
    ['JANUARY                         FEBRUARY'],
    ['TIME  HEIGHT       TIME  HEIGHT'],
    ['H.M.', null, null, '(cm)'],
  ];
  const day = (cells: [unknown, unknown, unknown, unknown][], right?: [unknown, unknown, unknown, unknown][]) => {
    for (let i = 0; i < 4; i++) {
      const r = blank();
      if (cells[i]) cells[i].forEach((v, k) => (r[k] = v));
      if (right && right[i]) right[i].forEach((v, k) => (r[16 + k] = v));
      rows.push(r);
    }
  };
  day(
    [[1, 5, 35, 181], ['F', 11, 52, 86], [null, 18, 50, 201]],
    [[1, 2, 18, 108], ['M', 8, 30, 138], [null, 13, 50, 112], [null, 20, 57, 181]],
  );
  day([[2, 1, 30, 112], ['SA', 7, 13, 161], [null, ' 13', 12, 40], [null, 20, 18, 0]]);
  return rows;
}
const opt = { id: 1, negeri: 2, stesen: 1, msl: 132, sm: 165 };

test('baca jadual raw ikut kiraan Excel: susunan grid, H/L ikut ketinggian, jam teks tercicir', () => {
  const { tides, warnings } = parseRaw(sampleRows(), 2027);
  assert.equal(tides.length, 10);
  assert.deepEqual(tides.slice(0, 6).map((t) => `${t.d}/${t.mo} ${t.h}:${t.mi} ${t.ht}${t.type}`), [
    // 2/1 13:12 (jam teks " 13") tercicir seperti Excel, tetapi masih dikira sebagai jiran untuk H/L
    '1/1 5:35 181H', '1/1 11:52 86L', '1/1 18:50 201H', '2/1 1:30 112L', '2/1 7:13 161H', '2/1 20:18 0L',
  ]);
  assert.equal(tides[6].type, 'L'); // 1/2 2:18 108 < 138 (2/1 bukan jiran, jarak > 24 jam)
  assert.ok(warnings.some((w) => w.includes('B10') && w.includes('teks') && w.includes('diabaikan')));
});

test('format CSV sama seperti fail STAP', () => {
  const { tides } = parseRaw(sampleRows(), 2027);
  const my = mypsgsurutCsv(tides, opt).split('\r\n');
  assert.equal(my[0], 'STAP_ID,STAP_NEGERI,STAP_STESEN,STAP_TARIKH,STAP_BULAN,STAP_TAHUN,STAP_JAM,STAP_MINIT,STAP_KETINGGIAN,TYPE');
  assert.equal(my[1], '1,2,1,1,1,2027,5,35,181,H');
  const pt = portalCsv(tides, opt).split('\r\n');
  assert.equal(pt[0], 'STAP_ID,STAP_NEGERI,STAP_STESEN,STAP_TARIKH,STAP_BULAN,STAP_TAHUN,STAP_JAM,STAP_MINIT,');
  assert.equal(pt[1], '<Leave it blank>,<Masukkan ID Negeri>,<Masukkan ID Stesen>,<Masukkan Tarikh>,<Masukkan Bulan>,<Masukkan Tahun>,<Masukkan Jam>,<Masukkan Minit>,');
  assert.equal(pt[2], '1,2,1,1,1,2027,5,35,49');
  assert.ok(portalCsv(tides, opt).includes('1,2,1,2,1,2027,20,18,-132\r\n'));
  // jam + minit + tinggi = 0 diabaikan (SUM = 0 dalam formula Excel)
  const z = parseRaw([['JANUARY  FEBRUARY'], [1, 9, 5, -14, ...new Array(28).fill(null)], [null, 14, 53, 193, ...new Array(28).fill(null)]], 2027);
  assert.deepEqual(z.tides.map((t) => t.h), [14]);
  assert.ok(z.warnings.some((w) => w.includes('SUM = 0')));
  assert.ok(perbaniCsv(tides, opt).startsWith('STAP_STESEN,STAP_TARIKH,STAP_BULAN,STAP_TAHUN,STAP_JAM,STAP_MINIT,STAP_KETINGGIAN,STAP_SM,STAP_STATUS\r\n'));
});

test('perbani: tertinggi setiap bulan, STATUS 2 hanya bagi bulan pertama yang mencapai nilai tertinggi', () => {
  const t = (mo: number, ht: number): Tide => ({ d: 1, mo, y: 2027, h: 1, mi: 0, ht, type: 'H' });
  const rows = perbaniRows([t(1, 290), t(1, 250), t(2, 300), t(3, 300)], opt);
  assert.deepEqual(rows.map((r) => [r[2], r[6], r[8]]), [[1, 158, 1], [2, 168, 2], [3, 168, 1]]);
  // Pilihan aras DL: nilai raw tanpa tolak MSL (sama nilai MAX Excel convert)
  const dl = perbaniRows([t(1, 290), t(1, 250), t(2, 300), t(3, 300)], { ...opt, perbaniDatum: 'dl' });
  assert.deepEqual(dl.map((r) => [r[2], r[6], r[8]]), [[1, 290, 1], [2, 300, 2], [3, 300, 1]]);
});

test('semak MSL & STAP_SM: kesan tertukar atau berbeza daripada raw', () => {
  assert.deepEqual(checkMslSm('LBU', 100, 159, 100), []);
  assert.deepEqual(checkMslSm('LBU', 100, 159), []);
  const w = checkMslSm('LBU', 159, 159, 100);
  assert.ok(w.some((x) => x.includes('AH4 = 100')));
  assert.ok(w.some((x) => x.includes('sama dengan STAP_SM')));
  assert.ok(checkMslSm('LBU', 159, 170).some((x) => x.includes('sepatutnya 100')));
  assert.ok(checkMslSm('LBU', 100, 100).some((x) => x.includes('sama dengan STAP_SM')));
});

test('nama fail ikut stesen dan tahun', () => {
  const n = outputNames(STAP_STATIONS[0], 2027);
  assert.equal(n.mypsgsurut, '1.LAN2027 mypsgsurut.csv');
  assert.equal(n.portal, '1.LAN2027 hlw portal.csv');
  assert.equal(n.perbani, '1.lan perbani 2027.csv');
});

test('jam dalam lajur hari ("25   1", "TH   8", 13) dan hari dalam satu sel teks', () => {
  const blank = () => new Array(32).fill(null);
  const row = (cells: unknown[]) => { const r = blank(); cells.forEach((v, k) => (r[k] = v)); return r; };
  const rows: unknown[][] = [
    ['JANUARY                         FEBRUARY'],
    ['TIME  HEIGHT\nH.M.  (cm)\n25   2  8 134\nTH   7 36  77\n13 42 155\n20 43  49'],
    row(['25   1', null, 4, 24]),
    row(['TH   6', null, 54, 214]),
    row([13, null, 2, 3]),
    row([19, null, 28, 236]),
  ];
  const { tides, warnings } = parseRaw(rows, 2027);
  const s = tides.map((x) => `${x.d}/${x.mo} ${x.h}:${x.mi} ${x.ht}${x.type}`);
  // sel jam kosong dibaca sebagai jam 0 seperti formula Excel (rujukan LUM 25/2 00:04, PTK 25/2 00:54)
  assert.deepEqual(s.slice(0, 4).map((x) => x.split(' ').slice(0, 2).join(' ')), ['25/1 0:4', '25/1 0:54', '25/1 0:2', '25/1 0:28']);
  assert.ok(warnings.some((w) => w.includes('jam 0')));
  // blok teks diletakkan pada bulan yang belum ada data hari 25 (Februari)
  assert.deepEqual(s.slice(4).map((x) => x.slice(0, -1)), ['25/2 2:8 134', '25/2 7:36 77', '25/2 13:42 155', '25/2 20:43 49']);
  assert.ok(warnings.some((w) => w.includes('satu sel teks')));
});

test('H/L ikut ketinggian jiran, amaran jika dua H/L berturut-turut (rekod tertinggal)', () => {
  const blank = () => new Array(32).fill(null);
  const rows: unknown[][] = [['JANUARY  FEBRUARY']];
  [[1, 4, 257], [null, 11, 8], [null, 17, 227]].forEach(([d, h, ht]) => { const x = blank(); x.splice(0, 4, d, h, 0, ht); rows.push(x); });
  [[2, 5, 248]].forEach(([d, h, ht]) => { const x = blank(); x.splice(0, 4, d, h, 0, ht); rows.push(x); });
  const { tides, warnings } = parseRaw(rows, 2027);
  assert.deepEqual(tides.map((t) => t.type), ['H', 'L', 'H', 'H']);
  assert.ok(warnings.some((w) => w.includes('Dua H berturut-turut') && w.includes('2/1 5:00')));
});

test('rekod pertama bulan dibanding dengan rekod bulan sebelumnya (SDK 28/2 204 -> 1/3 87 -> 86 ialah L)', () => {
  const blank = () => new Array(32).fill(null);
  const put = (r: unknown[], k: number, c: unknown[]) => { c.forEach((v, j) => (r[k + j] = v)); return r; };
  const rows: unknown[][] = [
    ['JANUARY  FEBRUARY'],
    put(blank(), 28, [28, 2, 30, 104]), put(blank(), 28, ['SU', 7, 10, 89]), put(blank(), 28, [null, 15, 23, 204]),
    ['MARCH  APRIL'],
    put(blank(), 0, [1, 2, 0, 87]), put(blank(), 0, ['M', 4, 30, 86]), put(blank(), 0, ['S', 16, 20, 193]),
    put(blank(), 0, [2, 3, 30, 72]),
  ];
  const { tides } = parseRaw(rows, 2027);
  assert.deepEqual(tides.map((t) => `${t.d}/${t.mo} ${t.ht}${t.type}`), ['28/2 104H', '28/2 89L', '28/2 204H', '1/3 87L', '1/3 86L', '1/3 193H', '2/3 72L']);
  // H/L tidak lagi terbalik selepas rekod tertinggal sehingga hujung bulan
  assert.equal(tides.filter((t) => t.mo === 3 && t.type === 'H').map((t) => t.ht).join(), '193');
});

test('kumpulan teranjak (lajur kosong tambahan), baris teranjak ke kiri, dan semakan hari', () => {
  const blank = () => new Array(34).fill(null);
  const row = (cells: [number, unknown][]) => { const r = blank(); cells.forEach(([k, v]) => (r[k] = v)); return r; };
  const hm = blank();
  [0, 4, 8, 12, 16, 20, 24, 29].forEach((k) => (hm[k] = 'H.M.'));
  const rows: unknown[][] = [
    ['JANUARY  FEBRUARY'],
    hm,
    row([[29, 25], [30, 12], [31, 12], [32, 168]]),
    row([[29, 'TH'], [30, 21], [31, 8], [32, 14]]),
    row([[29, 13], [30, 30], [31, 140]]),
  ];
  const { tides, warnings } = parseRaw(rows, 2027);
  // susunan ikut grid (seperti Excel); baris teranjak ke kiri dibaca [jam, minit, tinggi]
  assert.deepEqual(tides.map((t) => `${t.d}/${t.mo} ${t.h}:${t.mi} ${t.ht}`), ['25/2 12:12 168', '25/2 21:8 14', '25/2 13:30 140']);
  assert.ok(warnings.some((w) => w.includes('teranjak')));
  assert.ok(!warnings.some((w) => w.includes('sepadan')));
  const bad = parseRaw([['JANUARY  FEBRUARY'], hm, row([[29, 25], [30, 1], [31, 0], [32, 1]]), row([[29, 'F'], [30, 7], [31, 0], [32, 2]])], 2027);
  assert.ok(bad.warnings.some((w) => w.includes('"F" tidak sepadan')));
});

test('Excel semakan: grid raw ikut susunan fail contoh (6 baris sehari, 4 lajur sekumpulan)', async () => {
  const { rawGrid } = await import('./convertXlsx.ts');
  const tides = [
    { d: 1, mo: 1, y: 2027, h: 5, mi: 35, ht: 181, type: 'H' as const },
    { d: 1, mo: 1, y: 2027, h: 11, mi: 52, ht: 86, type: 'L' as const },
    { d: 9, mo: 2, y: 2027, h: 1, mi: 28, ht: 277, type: 'H' as const },
  ];
  const g = rawGrid(tides, [{ d: 9, mo: 2, off: 2, code: 'E' }], 2027, [1, 2]);
  assert.equal(g.get('B3'), 1);
  assert.equal(g.get('B4'), 'F'); // 1/1/2027 hari Jumaat
  assert.deepEqual([g.get('C3'), g.get('D3'), g.get('E3')], [5, 35, 181]);
  assert.deepEqual([g.get('C4'), g.get('D4'), g.get('E4')], [11, 52, 86]);
  assert.equal(g.get('F3'), 9); // hari 9 Jan, kumpulan kedua
  assert.equal(g.get('B9'), 2); // hari 2 Jan, 6 baris ke bawah
  assert.equal(g.get('V3'), 9); // hari 9 Feb
  assert.equal(g.get('V5'), 'E');
  assert.deepEqual([g.get('W3'), g.get('X3'), g.get('Y3')], [1, 28, 277]);
  assert.equal(g.get('AD27'), undefined); // tiada 29 Feb 2027
  assert.equal(g.get('AD21'), 28);
});

test('Excel semakan: isi templat (sheet, STAP STN, output)', async () => {
  const { buildConvertXlsx } = await import('./convertXlsx.ts');
  const { readFileSync } = await import('node:fs');
  const { unzipSync, strFromU8 } = await import('fflate');
  const tpl = new Uint8Array(readFileSync(new URL('../../../public/templates/ramalan-convert-template.xlsx', import.meta.url)));
  const st = STAP_STATIONS[1]; // PEN
  const tides = [
    { d: 1, mo: 1, y: 2027, h: 5, mi: 35, ht: 181, type: 'H' as const },
    { d: 1, mo: 1, y: 2027, h: 11, mi: 52, ht: 86, type: 'L' as const },
  ];
  const out = unzipSync(buildConvertXlsx(tpl, { tides, marks: [], opt: { id: 2, negeri: 3, stesen: 2, msl: 106, sm: 156 }, station: st, year: 2028 }));
  const wb = strFromU8(out['xl/workbook.xml']);
  assert.match(wb, /name="PEN2028"/);
  assert.match(wb, /name="PEN2028_B"/);
  assert.match(wb, /name="PEN2028_H"/);
  assert.match(wb, /fullCalcOnLoad="1"/);
  const sheets = [...wb.matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(sheets.length, 20);
  assert.deepEqual(sheets.slice(0, 4), ['perbani', 'mypsgsurut', 'portal', 'STAP STN']);
  const stn = strFromU8(out['xl/worksheets/sheet4.xml']);
  assert.match(stn, /<c r="G2"[^>]*><v>2028<\/v><\/c>/);
  const h2 = stn.match(/<c r="H2"[^>]*><v>(\d+)<\/v>/)![1];
  const b3 = stn.match(/<c r="B3"[^>]*><v>(\d+)<\/v>/)![1]; // senarai stesen: B3 = PEN
  assert.equal(h2, b3);
  const ki = strFromU8(out['xl/worksheets/sheet9.xml']);
  assert.match(ki, /<c r="C3"[^>]*><v>5<\/v><\/c><c r="D3"[^>]*><v>35<\/v><\/c><c r="E3"[^>]*><v>181<\/v><\/c>/);
  const portal = strFromU8(out['xl/worksheets/sheet3.xml']);
  assert.match(portal, /<row r="3"[^>]*><c r="A3" s="2"><v>2<\/v><\/c><c r="B3" s="2"><v>3<\/v><\/c><c r="C3" s="2"><v>2<\/v><\/c>/);
  assert.match(portal, /<c r="I3" s="2"><v>75<\/v><\/c>/);
  const perbani = strFromU8(out['xl/worksheets/sheet1.xml']);
  assert.match(perbani, /<row r="1"[^>]*>.*<c r="I1" s="2"><v>2<\/v><\/c><\/row>/);
});

test('tetapan raw: MSL, lokasi dan tahun daripada sheet step2_convert msl', async () => {
  const { readRawSettings, STATION_DEFAULTS } = await import('./ramalan.ts');
  assert.deepEqual(readRawSettings({ AH4: { v: 73 }, AH7: { v: ' MIRI ' }, AH10: { v: 2027 } }), { msl: 73, lokasi: 'MIRI', year: 2027 });
  assert.deepEqual(readRawSettings({ AH4: { v: ' 33 ' } }), { msl: 33, lokasi: undefined, year: undefined });
  assert.deepEqual(readRawSettings(undefined), {});
  // semua 22 stesen ada nilai MSL sandaran dan STAP_SM (paras banjir)
  assert.equal(STAP_STATIONS.filter((s) => STATION_DEFAULTS[s.kod]?.msl === undefined).length, 0);
  assert.equal(STAP_STATIONS.filter((s) => STATION_DEFAULTS[s.kod]?.sm === undefined).length, 0);
  assert.equal(STATION_DEFAULTS.LDU.sm, 150);
  assert.equal(STATION_DEFAULTS.LBU.sm, 159);
});
