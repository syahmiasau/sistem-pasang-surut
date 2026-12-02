# MY PASANG SURUT JUPEM

**Syahmi Tides Data Pro**

Satu aplikasi web yang menggabungkan alat pemprosesan data pasang surut format **SHD** (JUPEM):

| Modul | Fungsi |
|---|---|
| **T CURVE** | Penjana graf pasang surut bulanan, fasa bulan, laporan tahunan, ringkasan aras laut min (MSL), direktori stesen |
| **M TABLE** | Jadual ketinggian sejam (Table of Hourly Heights), aras laut min harian & bulanan, hidrograf, pratonton buku & PDF, pengurusan berbilang stesen |
| **Analisis Aras Laut** | Pembukuan aras laut: tertinggi, terendah, min bulanan & tahunan, graf variasi bulanan, penyunting data, eksport PDF/CSV |
| **Infografik Aras** | Editor rajah aras pasang surut A4 (BM, EHW, MHWS … Zero of Tide Gauge): tukar nilai/nama/fon, tambah aras, seret tajuk, eksport PDF (fon Calibri), simpan/buka tetapan JSON |
| **Analisis Harmonik** | Pembukuan pemalar harmonik daripada fail .rpt (Totis): H (cm), fasa κ & g, halaman Aras Air / Datum, PDF buku (Calibri, margin jilid boleh laras) & CSV |
| **Cerapan vs Ramalan** | Kawalan mutu (QC) data cerapan berbanding ramalan, pengesanan anomali, pembetulan graf, penukar format, penerbitan buku JUPEM |

Halaman **Home** memaparkan semua modul; tukar halaman melalui bar navigasi di bahagian atas. Data yang dimuatkan dalam setiap modul kekal apabila bertukar tab.
Pautan terus: `.../#home`, `.../#tcurve`, `.../#rekod`, `.../#analisis`, `.../#perbandingan`, `.../#infografik` atau `.../#harmonik`.

## Jalankan di komputer

Perlu [Node.js](https://nodejs.org) 20 atau lebih baharu.

```bash
npm install
npm run dev        # buka http://localhost:3000
npm run build      # hasil binaan dalam folder dist/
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
    infografik/           # Editor Infografik Aras (port pelayar daripada versi Python)
public/harmonik/index.html  # Pembukuan Analisis Harmonik (halaman kendiri, dipaparkan dalam tab)
server.ts                 # pelayan pilihan untuk laporan AI Gemini
public/assets/SHD22_Langkawi.TXT   # data contoh Pulau Langkawi 2022
```

## Ujian

```bash
node --experimental-strip-types --test src/modules/rekod/utils/shdParser.test.ts src/modules/infografik/engine.test.ts
```
