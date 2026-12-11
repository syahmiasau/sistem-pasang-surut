import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRaw, mypsgsurutCsv, portalCsv, perbaniCsv, perbaniRows, outputNames, STAP_STATIONS, type Tide } from './ramalan.ts';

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

test('baca jadual raw, susun ikut tarikh dan tentukan H/L', () => {
  const { tides, warnings } = parseRaw(sampleRows(), 2027);
  assert.equal(tides.length, 11);
  assert.deepEqual(tides.slice(0, 7).map((t) => `${t.d}/${t.mo} ${t.h}:${t.mi} ${t.ht}${t.type}`), [
    '1/1 5:35 181H', '1/1 11:52 86L', '1/1 18:50 201H', '2/1 1:30 112L', '2/1 7:13 161H', '2/1 13:12 40L', '2/1 20:18 0L',
  ]);
  // jam yang ditaip sebagai teks tetap dibaca, dengan amaran
  assert.ok(warnings.some((w) => w.includes('B10') && w.includes('teks')));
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
  assert.ok(perbaniCsv(tides, opt).startsWith('STAP_STESEN,STAP_TARIKH,STAP_BULAN,STAP_TAHUN,STAP_JAM,STAP_MINIT,STAP_KETINGGIAN,STAP_SM,STAP_STATUS\r\n'));
});

test('perbani: tertinggi setiap bulan, STATUS 2 hanya bagi bulan pertama yang mencapai nilai tertinggi', () => {
  const t = (mo: number, ht: number): Tide => ({ d: 1, mo, y: 2027, h: 1, mi: 0, ht, type: 'H' });
  const rows = perbaniRows([t(1, 290), t(1, 250), t(2, 300), t(3, 300)], opt);
  assert.deepEqual(rows.map((r) => [r[2], r[6], r[8]]), [[1, 158, 1], [2, 168, 2], [3, 168, 1]]);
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
  assert.deepEqual(s.slice(0, 4), ['25/1 1:4 24L', '25/1 6:54 214H', '25/1 13:2 3L', '25/1 19:28 236H']);
  // blok teks diletakkan pada bulan yang belum ada data hari 25 (Februari)
  assert.deepEqual(s.slice(4).map((x) => x.slice(0, -1)), ['25/2 2:8 134', '25/2 7:36 77', '25/2 13:42 155', '25/2 20:43 49']);
  assert.ok(warnings.some((w) => w.includes('satu sel teks')));
});

test('H/L tetap betul jika satu rekod tertinggal', () => {
  const r = (h: number, ht: number) => [1, h, 0, ht];
  const blank = () => new Array(32).fill(null);
  const rows: unknown[][] = [['JANUARY  FEBRUARY']];
  [[1, 4, 257], [null, 11, 8], [null, 17, 227]].forEach(([d, h, ht]) => { const x = blank(); x.splice(0, 4, d, h, 0, ht); rows.push(x); });
  [[2, 5, 248]].forEach(([d, h, ht]) => { const x = blank(); x.splice(0, 4, d, h, 0, ht); rows.push(x); });
  void r;
  const { tides } = parseRaw(rows, 2027);
  assert.deepEqual(tides.map((t) => t.type), ['H', 'L', 'H', 'H']);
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
  assert.deepEqual(tides.map((t) => `${t.d}/${t.mo} ${t.h}:${t.mi} ${t.ht}`), ['25/2 12:12 168', '25/2 13:30 140', '25/2 21:8 14']);
  assert.ok(warnings.some((w) => w.includes('teranjak')));
  assert.ok(!warnings.some((w) => w.includes('sepadan')));
  const bad = parseRaw([['JANUARY  FEBRUARY'], hm, row([[29, 25], [30, 1], [31, 0], [32, 1]]), row([[29, 'F'], [30, 7], [31, 0], [32, 2]])], 2027);
  assert.ok(bad.warnings.some((w) => w.includes('"F" tidak sepadan')));
});
