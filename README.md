# MY PASANG SURUT JUPEM

[![CI](https://github.com/syahmiasau/sistem-pasang-surut/actions/workflows/ci.yml/badge.svg)](https://github.com/syahmiasau/sistem-pasang-surut/actions/workflows/ci.yml)
[![Deploy](https://github.com/syahmiasau/sistem-pasang-surut/actions/workflows/deploy.yml/badge.svg)](https://github.com/syahmiasau/sistem-pasang-surut/actions/workflows/deploy.yml)

**Syahmi Tides Data Pro**

Satu aplikasi web yang menggabungkan alat pemprosesan data pasang surut format **SHD** (JUPEM):

| Modul | Fungsi |
|---|---|
| **T CURVE** | Penjana graf pasang surut bulanan, fasa bulan, laporan tahunan, ringkasan aras laut min (MSL), direktori stesen |
| **M TABLE** | Jadual ketinggian sejam (Table of Hourly Heights), aras laut min harian & bulanan, hidrograf, pratonton buku & PDF, pengurusan berbilang stesen |
| **Analisis Aras Laut** | Pembukuan aras laut: tertinggi, terendah, min bulanan & tahunan, graf variasi bulanan, penyunting data, eksport PDF/CSV |
| **Infografik Aras** | Editor rajah aras pasang surut A4 v4 · Calibri (grafik vektor): tukar nilai/nama/fon, tambah aras, seret tajuk, skrin penuh, PDF vektor, simpan/buka tetapan JSON, API `window.TideEditor` — lihat [docs/INFOGRAFIK.md](docs/INFOGRAFIK.md) |
| **Analisis Harmonik** | Pembukuan pemalar harmonik daripada fail .rpt (Totis): H (cm), fasa κ & g, halaman Aras Air / Datum, PDF buku (Calibri, margin jilid boleh laras) & CSV |
| **Ramalan STAP** | (Buku Ramalan) Tukar jadual ramalan HLW raw (.xlsx, datum carta) kepada fail STAP: `mypsgsurut.csv` (H/L), `hlw portal.csv` (MSL) dan `perbani.csv` (tertinggi bulanan, STATUS 2 bagi nilai tertinggi); pilihan Excel semakan ikut susunan fail contoh `ramalan mypsgsurut.xlsx` |
| **Cerapan vs Ramalan** | Kawalan mutu (QC) data cerapan berbanding ramalan, pengesanan anomali, pembetulan graf, penukar format, penerbitan buku JUPEM |
| **Pasut** | (Pilihan utama ke-4) Baca dan tapis data tolok, analisis harmonik (MSL, LAT, HAT, ISLW, sehingga 64 juzuk), ramalan bulanan/tahunan dan laporan untuk dicetak. Semua kiraan dibuat dalam pelayar; penerimaan hasil untuk serahan rasmi JUPEM belum disahkan |

Halaman **Home** memaparkan semua modul; tukar halaman melalui bar navigasi di bahagian atas. Data yang dimuatkan dalam setiap modul kekal apabila bertukar tab.
Pautan terus: `.../#home`, `.../#tcurve`, `.../#rekod`, `.../#analisis`, `.../#perbandingan`, `.../#pasut`, `.../#infografik`, `.../#harmonik` atau `.../#ramalan`.

## Jalankan di komputer

Perlu [Node.js](https://nodejs.org) 20 atau lebih baharu.

```bash
npm install
npm run dev        # buka http://localhost:3000
npm run build      # hasil binaan dalam folder dist/
npm test           # ujian unit
npm run check      # semakan jenis + ujian + binaan (sama seperti CI)
```

### Laporan AI Gemini (pilihan)

Butang laporan AI dalam modul **Cerapan vs Ramalan** memerlukan pelayan. Versi web (GitHub Pages / Blogger)
akan memaparkan ringkasan heuristik tempatan sahaja. Untuk laporan AI penuh di komputer sendiri:

```bash
cp .env.example .env      # isikan GEMINI_API_KEY
npm run dev:server        # buka http://localhost:3000
```

## Terbitan ke GitHub Pages

Setiap `push` ke cabang `main` akan membina dan menerbitkan aplikasi secara automatik
(lihat `.github/workflows/deploy.yml`).

Kali pertama sahaja: di GitHub, buka **Settings → Pages → Build and deployment → Source** dan pilih **GitHub Actions**.

Aplikasi akan tersedia di: `https://<nama-pengguna>.github.io/<nama-repo>/`

## Paparkan dalam Blogger

Dalam Blogger, cipta **Halaman** (Pages) atau **Catatan** (Post) baharu, tukar ke paparan **HTML**, dan tampal:

```html
<div style="position:relative;width:100%;height:90vh;min-height:700px;">
  <iframe
    src="https://<nama-pengguna>.github.io/<nama-repo>/"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;"
    title="Sistem Pasang Surut Bersepadu"
    loading="lazy"
    allow="clipboard-write; fullscreen">
  </iframe>
</div>
<p style="text-align:center;font-size:13px;">
  <a href="https://<nama-pengguna>.github.io/<nama-repo>/" target="_blank" rel="noopener">
    Buka dalam skrin penuh
  </a>
</p>
```

Nota: Fungsi **Cetak (Print)** paling baik digunakan melalui pautan "Buka dalam skrin penuh",
kerana pelayar mencetak keseluruhan halaman Blogger apabila aplikasi berada dalam iframe.

## Struktur projek

```
src/
  App.tsx                 # rangka utama + pemilih modul
  index.css               # gaya bersama + tetapan cetakan setiap modul
  modules/
    tcurve/               # T CURVE
    rekod/                # M TABLE
    analisis/             # Analisis Aras Laut
    perbandingan/         # Cerapan vs Ramalan
    infografik/           # Editor Infografik Aras v4 (enjin SVG vektor + scene.svg)
    ramalan/              # Ramalan STAP (raw HLW → mypsgsurut, HLW portal, perbani)
public/harmonik/index.html  # Pembukuan Analisis Harmonik (halaman kendiri, dipaparkan dalam tab)
server.ts                 # pelayan pilihan untuk laporan AI Gemini
public/assets/SHD22_Langkawi.TXT   # data contoh Pulau Langkawi 2022
```

## Ujian & kawalan mutu

```bash
npm test             # semua fail src/**/*.test.ts (Node 22, --experimental-strip-types)
npm run typecheck    # tsc --noEmit
```

Setiap Pull Request disemak secara automatik oleh GitHub Actions (`.github/workflows/ci.yml`):
ujian unit, semakan jenis dan binaan. Penerbitan ke GitHub Pages hanya berlaku selepas ujian lulus.

## Aliran kerja pembangunan

1. Cipta cabang baharu daripada `main` (cth. `git checkout -b ciri-baharu`).
2. Buat perubahan, jalankan `npm run check`.
3. Push dan buka Pull Request — CI mesti lulus sebelum digabungkan ke `main`.
4. Gabungan ke `main` menerbitkan versi baharu ke GitHub Pages secara automatik.
5. Catat perubahan dalam [CHANGELOG.md](CHANGELOG.md) dan naikkan `version` dalam `package.json`.
