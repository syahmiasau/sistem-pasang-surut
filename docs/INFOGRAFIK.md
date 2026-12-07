# Modul Infografik Aras (v4 · Calibri)

Editor rajah aras pasang surut A4 potret (BM, EHW, MHWS … Zero of Tide Gauge).
Port TypeScript daripada **Editor_Infografik v4**; semua grafik latar (rumah, daratan,
kabin, jeti, tiang, BM, telaga) ialah vektor dalam `src/modules/infografik/assets/scene.svg`.

## Panduan pengguna

- Tajuk gaya buku (seperti Harmonik): tajuk tebal, subtajuk condong (bahasa Inggeris, lalai *TIDAL LEVELS*) dan garisan berganda.
  Semua teks rajah dalam bahasa Inggeris; nama bulan dan nota Melayu lama ditukar secara automatik semasa dicetak.
- Sunting tajuk dan subtajuk. Seret kumpulan tajuk dalam pratonton untuk
  mengalihkan ketiga-tiga baris bersama (kekunci anak panah juga boleh; Shift = 10 mata).
- Sunting nama dan nilai setiap aras. Tarikh EHW/ELW mempunyai ruangan sendiri.
- **Tambah jenis aras**: sehingga enam aras tambahan.
- Nilai berdekatan diberi ruang minimum supaya label tidak bertindih (jarak tidak mengikut skala;
  nota *NOT TO SCALE* dicetak di bucu kanan bawah rajah).
- Ikon di bucu kanan atas pratonton membuka **skrin penuh**. Klik sekali lagi atau tekan Esc untuk keluar.
- **Simpan tetapan** / **Buka tetapan** menggunakan fail JSON. Tetapan juga disimpan automatik dalam
  pelayar (tetapan daripada versi lama dibaca semula secara automatik).
- **Muat turun PDF** menghasilkan A4 **vektor** (teks boleh dipilih). Cetak pada *Actual Size / 100%*
  untuk mengekalkan margin jilidan kiri 30 mm.

### Isi daripada fail SHD

Klik **Isi daripada fail SHD** dan pilih fail SHD JUPEM (cth. `SHD22_Langkawi.TXT`). Editor mengira:

| Medan | Kaedah |
|---|---|
| MSL | Purata aras laut min bulanan (MMSL) bagi semua bulan yang mempunyai data dalam julat tahun dipilih |
| EHW / ELW | Bacaan sejam tertinggi / terendah, berserta bulan dan tahun (cth. *May 2022*) |
| Nota | `* Derived from N years of observations ( Y1 - Y2 ).` |
| Tajuk | Nama stesen daripada kod SHD (pilihan, tidak ditanda secara lalai) |

Pilih julat tahun (tahun dengan kurang 180 hari sah tidak dicadangkan), tanda medan yang mahu diisi, kemudian
**Masukkan nilai**. MHWS, MHWN, MLWN, MLWS, BM, Datum dan Chart Datum memerlukan analisis harmonik atau ukur aras,
jadi tidak diubah. Ctrl+Z membatalkan pengisian.

### Stesen tersimpan

Isi tetapan sesuatu stesen, taip nama (lalai = tajuk) dan klik **Simpan stesen**. Pilih stesen dalam senarai untuk
membukanya semula. **Eksport senarai** / **Import senarai** memindahkan semua stesen sebagai satu fail JSON.
Senarai disimpan dalam pelayar ini sahaja — eksport sebagai sandaran.

### Eksport

- **PDF** — A4 vektor (untuk cetakan / buku).
- **PNG** — A4 2480 × 3508 piksel, 300 dpi (untuk Word, slaid, media sosial).
- **SVG** — vektor dengan fon terbenam (untuk Illustrator / Inkscape).

### Undo, Redo dan semakan aras

Ctrl+Z / Ctrl+Y (atau Ctrl+Shift+Z) dan butang **Undo** / **Redo** membatalkan atau mengulang perubahan
(taipan berturut-turut digabungkan). Jika susunan aras kelihatan tidak logik — contohnya MHWS lebih rendah
daripada MHWN — kotak amaran kuning dipaparkan. Ia hanya amaran; rajah tetap dijana.

### Fon

Rajah menggunakan Calibri. Jika Calibri dipasang pada komputer, PDF akan membenamkannya
(Chrome/Edge akan meminta kebenaran fon tempatan sekali). Jika tidak, **Carlito** digunakan —
klon Calibri berlesen OFL dengan lebar huruf yang sama, jadi susun atur tidak berubah.
Fail `calibri.ttf` daripada pakej Editor v4 **tidak** dimasukkan ke dalam repo kerana fon
Microsoft tidak boleh diedarkan semula secara terbuka.

## API integrasi `window.TideEditor`

Apabila tab Infografik dibuka (`#infografik`), API serasi Editor v4 tersedia:

```js
const editor = window.TideEditor;
await editor.ready;
await editor.setConfig({
  title: 'PULAU LANGKAWI',
  ehw_date: 'MEI 2022',
  elw_date: 'JUN 2023',
  values: { msl: 2.235 },
  level_names: { msl: 'MSL*' },
});
const tetapan = await editor.getConfig();
```

| Kaedah | Kegunaan |
|---|---|
| `await TideEditor.ready` | Tunggu pratonton pertama siap. |
| `await TideEditor.getConfig()` | Salinan tetapan semasa. |
| `await TideEditor.setConfig(data)` | Isi data; medan yang tidak diberi menggunakan tetapan asal. Ralat dilempar jika data tidak sah. |
| `await TideEditor.reset()` | Pulihkan tetapan asal (Langkawi). |
| `await TideEditor.getSvg()` | Teks SVG pratonton semasa. |
| `await TideEditor.downloadPdf()` | Muat turun PDF A4; panggil daripada tindakan pengguna. |

Setiap perubahan pratonton yang sah mencetuskan acara `tide-editor:change` pada `window`
dengan `event.detail` = salinan tetapan.

## Format tetapan JSON

Kunci aras: `bm`, `ehw`, `mhws`, `mhwn`, `msl`, `lsd`, `mlwn`, `mlws`, `datum`, `elw`, `chart`, `zero`.

Medan lain: `title`, `subtitle`, `english`, `bm_label`, `level_names`, `values`, `fonts`,
`ehw_date`, `elw_date`, `note`, `extras` (≤ 6 × `{ label, value }`) dan `title_offset`
(mata PDF; x positif ke kanan, y positif ke bawah). Dua aras tidak boleh mempunyai nilai yang
sama selepas pembundaran kepada tiga tempat perpuluhan.

| Saiz fon | Min | Maks | Lalai |
|---|---|---|---|
| `title` | 16 | 30 | 23.75 (= 20.16 pt) |
| `subtitle` | 10 | 20 | 14 |
| `english` | 9 | 16 | 12 |
| `values` | 8 | 14 | 10 |
| `labels` | 7 | 12 | 10 |
| `note` | 7 | 12 | 9.5 |

## Peta fail

- `engine.ts` — pengesahan tetapan, susunan aras, penjanaan SVG (tulen, tiada DOM; diuji dalam Node).
- `engine.test.ts` — ujian; nilai rujukan dijana daripada `engine.js` asal Editor v4.
- `shdLevels.ts` — ringkasan MSL / EHW / ELW daripada fail SHD (guna parser modul M TABLE).
- `stations.ts` — senarai stesen tersimpan (localStorage), eksport/import.
- `features.test.ts` — ujian SHD, stesen, semakan aras dan eksport.
- `App.tsx` — borang, pratonton, seret tajuk, skrin penuh, PDF dan API `TideEditor`.
- `assets/scene.svg` — grafik latar vektor (lapisan `sea-bands`, `well-water`, `reference-layer`,
  `title-layer`, `note-layer` diisi oleh enjin).
- `assets/Carlito-Regular.ttf` — fon pengganti Calibri (OFL).
