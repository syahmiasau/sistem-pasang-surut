# Log perubahan

Format berdasarkan [Keep a Changelog](https://keepachangelog.com/); versi mengikut [SemVer](https://semver.org/).

## [1.1.0] — 2026-12-04

### Ditambah
- **Infografik Aras v4 (Calibri)**: grafik latar vektor penuh (`scene.svg`) menggantikan gambar `city.png`;
  tiang kelabu, outline BM lebih jelas, garisan putus-putus lebih panjang dan tebal, nota *NOT TO SCALE*
  dan label *BM*.
- Pratonton infografik **skrin penuh** (ikon atau Esc untuk keluar).
- API integrasi `window.TideEditor` dan acara `tide-editor:change` (serasi Editor v4) — lihat `docs/INFOGRAFIK.md`.
- Aliran kerja **CI** (`.github/workflows/ci.yml`): ujian unit, semakan jenis TypeScript dan binaan untuk setiap Pull Request.
- Skrip `npm test`, `npm run typecheck` dan `npm run check`.

### Diubah
- Susunan menegak aras infografik mengikut algoritma v4 (ruang minimum + pengumpulan blok).
- Saiz fon lalai nama aras 9.1 → 10 (seperti v4). Tetapan tersimpan versi lama dibaca semula secara automatik.
- Penerbitan GitHub Pages kini menjalankan ujian sebelum membina.

### Dibetulkan
- Ujian `analisis/utils/shdParser` gagal dijalankan dalam Node (import tanpa sambungan `.ts`).
- Salinan cetak infografik berkongsi id `clipPath` dengan pratonton (kini id unik setiap salinan).

## [1.0.0]
- Keluaran pertama Sistem Pasang Surut Bersepadu: T CURVE, M TABLE, Analisis Aras Laut, Infografik Aras (v3),
  Analisis Harmonik dan Cerapan vs Ramalan.
