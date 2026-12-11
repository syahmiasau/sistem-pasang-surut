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
  day([[2, 1, 30, 112], ['SA', 7, 13, 161], [null, ' 13', 12, 99], [null, 20, 18, 0]]);
  return rows;
}
const opt = { id: 1, negeri: 2, stesen: 1, msl: 132, sm: 165 };

test('baca jadual raw, susun ikut tarikh dan tentukan H/L', () => {
  const { tides, warnings } = parseRaw(sampleRows(), 2027);
  assert.equal(tides.length, 11);
  assert.deepEqual(tides.slice(0, 7).map((t) => `${t.d}/${t.mo} ${t.h}:${t.mi} ${t.ht}${t.type}`), [
    '1/1 5:35 181H', '1/1 11:52 86L', '1/1 18:50 201H', '2/1 1:30 112L', '2/1 7:13 161H', '2/1 13:12 99L', '2/1 20:18 0L',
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

test('perbani: tertinggi setiap bulan, STATUS 2 untuk nilai tertinggi termasuk yang sama', () => {
  const t = (mo: number, ht: number): Tide => ({ d: 1, mo, y: 2027, h: 1, mi: 0, ht, type: 'H' });
  const rows = perbaniRows([t(1, 300), t(1, 250), t(2, 300), t(3, 290)], opt);
  assert.deepEqual(rows.map((r) => [r[2], r[6], r[8]]), [[1, 168, 2], [2, 168, 2], [3, 158, 1]]);
});

test('nama fail ikut stesen dan tahun', () => {
  const n = outputNames(STAP_STATIONS[0], 2027);
  assert.equal(n.mypsgsurut, '1.LAN2027 mypsgsurut.csv');
  assert.equal(n.portal, '1.LAN2027 hlw portal.csv');
  assert.equal(n.perbani, '1.lan perbani 2027.csv');
});
