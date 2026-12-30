# Log perubahan

Format berdasarkan [Keep a Changelog](https://keepachangelog.com/); versi mengikut [SemVer](https://semver.org/).

## [1.9.1] — 2026-12-30

### Dibaiki (Analisis — Pembukuan Aras Laut)
- Fail SHD/SH dengan `#N/A`, `0` atau hari `0,0` kini dibaca betul. Dahulu `#N/A` dibuang terus, jadi
  bacaan jam seterusnya beranjak ke jam yang salah (jam puncak/surut tersalah). Pembaca kini menggunakan
  pembaca SHD bersama modul Perbandingan dan sentiasa menyimpan 24 jam pada kedudukan sebenar.
- Nama stesen dikenal pasti secara automatik daripada nama fail (cth. `sh_sdk_...` → SANDAKAN,
  `SHD22_Langkawi` → PULAU LANGKAWI) bagi 21 STAPS. Jika tidak dikenal pasti, stesen ditanda merah dan
  boleh dipilih daripada senarai 21 STAPS dalam bar alat; tajuk & jadual buku bertukar serta-merta.
- Editor/Penentukuran kini sentiasa memaparkan stesen & data tahun semasa. Dahulu ia mengekalkan contoh
  Langkawi 2022, jadi "Simpan" boleh menimpa data fail baharu dengan nilai Langkawi.
- Boleh muat naik banyak fail sekaligus (cth. fail bulanan). Hari bertindih digabung sekali sahaja
  (tidak dikira dua kali dalam purata), dan fail dari stesen berbeza ditolak dengan amaran.
- Tahun yang dibuka selepas import ialah tahun yang paling banyak hari sah.
- Nama pendek jadual ikut senarai STAPS (cth. PULAU TIOMAN → TIOMAN), bukan Langkawi sahaja.

### Pengiraan
- Disahkan dengan kiraan bebas: nilai Langkawi 2022 sama tepat dengan buku (cth. Jan 377 / 85 / 218.5,
  tahunan 236.1) dan fail Sandakan 2024–2025 sama bagi setiap bulan.
- Purata tahunan kini dikira daripada purata bulanan yang belum dibundarkan (elak ralat pembundaran berganda).

## [1.9.0] — 2026-12-23

### Diubah (Pasut)
- **Pasut** kini pilihan utama ke-4 di halaman Home dan bar navigasi, dan dibuka terus tanpa popup.
  Kadnya dikeluarkan daripada Pemprosesan Data. Pautan `#pasut` kekal.

## [1.8.0] — 2026-12-23

### Ditambah (Pasut)
- Pilihan ketiga **Pasut** dalam Pemprosesan Data (`#pasut`): baca dan tapis data tolok, analisis harmonik
  (MSL, LAT, HAT, ISLW, sehingga 64 juzuk), ramalan dan laporan. Senarai stesen ikut daftar stesen T CURVE.

## [1.7.3] — 2026-12-23

### Dibaiki (Perbandingan — banyak stesen & banyak tahun)
- Bertukar stesen tidak lagi memadam data yang sedang diproses. Ruang kerja setiap stesen (data, sejarah
  Undo/Redo, tahun, fail Gabungan Data Tahunan) disimpan dan dipulihkan bila stesen itu dipilih semula.
- Fail Gabungan Data Tahunan stesen lain tidak lagi terbawa ke stesen baharu (punca data stesen bercampur).
- "Muatkan ke Ruang Kerja" selepas gabungan kini hanya menggantikan tahun itu; tahun lain stesen yang sama
  dikekalkan, jadi stesen boleh diproses tahun demi tahun. Gabungan kini boleh di-Undo.
- Memilih tahun yang belum ada data tidak lagi menggantikan data pengguna dengan data contoh; tahun itu
  ditambah kosong. Memilih tahun dari senarai kini juga memuatkan tahun itu (dahulu graf kosong).
- Titik data sentiasa disusun ikut masa (tahun → bulan → hari → jam) supaya garis graf tidak berpatah balik
  bila data banyak tahun digabung.

### Dioptimumkan
- Graf setahun / banyak tahun hanya melukis nilai min & max bagi setiap ½ piksel. Puncak, lembah dan jurang
  kekal tepat, tetapi bilangan titik yang dilukis berkurang berpuluh kali ganda. Paparan bulanan tidak berubah.
- Sejarah Undo/Redo dihadkan kepada 30 langkah dan disalin tanpa JSON, jadi memori pelayar tidak penuh bila
  banyak tahun dimuatkan.

## [1.7.2] — 2026-12-22

### Dibaiki (Perbandingan Cerapan & Ramalan)
- Bulan 12 kini dibaca penuh walaupun datanya terpecah dalam fail yang merentas bulan/tahun
  (cth. `281124-151224` + `161224-090125`). Import fail tidak lagi memadam data yang sudah dimuatkan,
  jadi 1–15 Dis tidak hilang dan graf tidak jatuh ke sifar pada 16 Dis.
- Paparan, semakan dan eksport bulan kini ikut **bulan + tahun**; Dis 2024 dan Dis 2025 tidak bercampur.
  Selepas import, aplikasi membuka bulan dan tahun yang paling banyak bacaan dalam fail itu.
- Jam kosong (`#N/A`, `0`, hari `0,0`) dibaca sebagai tiada bacaan, bukan aras 0 cm. Gabungan data tahunan
  tidak lagi mengisi jam kosong dengan 0, jadi tiada "spike" palsu dan peratus kelengkapan dikira betul.
  Eksport SHD tetap menulis 0 bagi jam kosong (piawai JUPEM).
- Gabungan data tahunan tidak lagi meminjam bacaan tarikh sama daripada tahun lain untuk mengisi jam kosong;
  hari tahun lain dilaporkan dalam notis.
- Fail cerapan bertindih dengan nilai berbeza kini dilaporkan (bacaan fail pertama dikekalkan) dan `#N/A`
  dalam satu fail tidak menimpa bacaan sah daripada fail lain.
- Semakan spike: perubahan > 50 cm/jam hanya ditanda jika bacaan juga terkeluar dari lengkung jam sebelum &
  selepas (> 25 cm). Air pasang besar yang licin (cth. Sandakan ~53 cm/jam) bukan lagi ralat.
- Mod isian lalai gabungan tahunan kini "Biarkan kosong" (eksport tetap tulis 0); skrin kini ada dua pilihan sebenar. Interpolasi pasang surut menggunakan model
  anggaran, bukan pemalar harmonik stesen, jadi ia tidak lagi dipilih secara lalai.

## [1.7.1] — 2026-12-14

### Dibaiki (Ramalan STAP)
- Jenis H/L kini ditentukan ikut ketinggian berbanding rekod sebelum & selepas (puncak = H, lembah = L; jika di
  antara kedua-dua jiran, ikut jiran yang lebih hampir nilainya), bukan selang-seli setiap bulan. Rekod pertama bulan
  kini turut dibanding dengan rekod akhir bulan sebelumnya. Contoh: SDK 28/2 204 → 1/3 87 → 86 kini 87 = **L**
  (dahulu H). Selang-seli dahulu menterbalikkan semua H/L selepas satu rekod tertinggal sehingga hujung bulan
  (cth. CHD 373, KUD 474, GET 295, BTU 236 rekod bagi raw 2027).
- Amaran "Dua H/L berturut-turut" menunjukkan kemungkinan rekod tertinggal dalam raw.

## [1.7.0] — 2026-12-11

### Dibaiki (Ramalan STAP)
- MSL sentiasa diambil daripada fail raw (AH4) bagi stesen fail itu, termasuk bila stesen ditukar semula; nilai fail sebelumnya tidak terbawa.
- Amaran merah jika MSL berbeza daripada raw, MSL sama dengan STAP_SM, atau MSL/STAP_SM tertukar, dengan butang pulihkan nilai betul.
- Versi aplikasi dipaparkan; aplikasi kesan jika pelayar masih guna versi lama (cache) dan minta muat semula.

### Ditambah (Ramalan STAP)
- Pilihan aras STAP_KETINGGIAN perbani: MSL (lalai, raw − MSL) atau DL (nilai raw, sama nilai MAX Excel convert).

## [1.6.3] — 2026-12-11

### Ditambah (Ramalan STAP)
- STAP_SM kini automatik untuk semua 22 stesen: nilai PARAS BANJIR daripada jadual "pembahagian penyediaan ramalan 2027"
  (sama dengan nilai rujukan LAN 165, PEN 156, LUM 150, PTK 250). Pengguna hanya perlu memuat fail raw.

## [1.6.2] — 2026-12-11

### Ditambah (Ramalan STAP)
- STAP_SM yang diisi pengguna disimpan dalam pelayar ikut stesen dan diisi semula secara automatik pada kali seterusnya.
  STAP_SM ialah nilai tetap stesen (tiada dalam fail raw dan tidak boleh dikira daripada ramalan setahun).

## [1.6.1] — 2026-12-11

### Dibetulkan (Ramalan STAP)
- Nilai beza DL ke MSL kini dibaca terus daripada fail raw (sheet `step2_convert msl`, sel AH4) setiap kali fail
  dimuat; lokasi (AH7) dan tahun (AH10) juga digunakan jika nama fail tidak menunjukkannya.
- Bila stesen bertukar, MSL dan STAP_SM ditetapkan semula (tidak lagi terbawa daripada stesen sebelumnya). Nilai MSL
  sandaran untuk semua 22 stesen; STAP_SM hanya diketahui bagi LAN, PEN, LUM, PTK, lain-lain dipaparkan "sila isi".

## [1.6.0] — 2026-12-11

### Diubah (Ramalan STAP) — kiraan ikut formula Excel convert
- Susunan rekod ikut grid raw (bulan, hari, baris), seperti `R Tahun Susun`.
- Jam yang disimpan sebagai teks: rekod tercicir (Excel `COUNT` tidak mengira teks), dengan amaran.
- Jam + minit + tinggi = 0: rekod tercicir (`IF(SUM(..)=0,"")`), dengan amaran.
- Jam dalam lajur hari dengan sel jam kosong: dibaca sebagai jam 0 (Excel membaca sel kosong sebagai 0), dengan amaran.
- Jenis H/L selang-seli dalam setiap bulan (jenis pertama ikut banding dengan rekod seterusnya); rekod jam-teks
  masih dikira dalam selang-seli. Amaran jika selang-seli tidak sepadan dengan ketinggian.
- Perbani: aras tertinggi setiap bulan daripada semua rekod (Excel `MAX`), rekod pertama jika sama.
- Disemak dengan folder 3 & 4: LAN (mypsgsurut, portal, perbani) dan LBU (portal) sama sepenuhnya termasuk susunan;
  PEN perbani sama dan H/L PEN kini sama. Beza yang tinggal berpunca daripada data rujukan yang diedit tangan.

## [1.5.1] — 2026-12-11

### Dibetulkan (Ramalan STAP)
- Excel semakan tidak lagi memaparkan ralat "repair" semasa dibuka dalam Excel. Templat kini dibina daripada fail yang
  telah disimpan semula oleh Excel (pembetulan pengguna). Komen dan lukisan Google, `calcChain` serta tanda repair
  dibuang. Nilai cache formula teks (`<v xml:space="preserve">`) juga dibuang dengan betul.
- Disemak: output LAN selepas dikira semula sama sepenuhnya (0 beza sel) dengan fail pembetulan pengguna.

## [1.5.0] — 2026-12-11

### Diubah (Ramalan STAP)
- **Excel semakan (convert)** kini sama susunan dengan fail contoh `N.KODYYYY ramalan mypsgsurut.xlsx`: 20 sheet
  (`perbani`, `mypsgsurut`, `portal`, `STAP STN`, `KODYYYY`, `KODYYYY_B`, `KODYYYY_H`, `R Tahun Susun`, dan pasangan
  `JAN_FEB ki`/`Jan_Feb Data` hingga `NOV_DIS ki`/`Nov_Dis Data`) dengan formula asal. Apps mengisi grid raw
  (termasuk hari dan tanda E/S/N), tahun dan stesen dalam `STAP STN`, serta nilai perbani/mypsgsurut/portal.
  Formula dikira semula bila fail dibuka dalam Excel.
- Templat bersih di `public/templates/ramalan-convert-template.xlsx` (tiada data pasang surut atau nama individu),
  dibina dengan `scripts/build-ramalan-template.py`. Fungsi `CONCAT` diberi awalan `_xlfn.` supaya tidak `#NAME?`.

## [1.4.4] — 2026-12-11

### Ditambah (Ramalan STAP)
- Butang pilihan **Excel semakan (convert)** untuk menyemak proses daripada raw: sheet `convert` (raw DL, MSL, H/L),
  `perbani`, `mypsgsurut`, `portal` dan `tetapan & amaran`. Tidak termasuk dalam "Muat turun semua"; output akhir
  kekal folder 3 dan 4.

## [1.4.3] — 2026-12-11

### Diubah (Ramalan STAP)
- Output akhir hanya fail folder 3 (web MyPasangSurut: `mypsgsurut.csv`) dan folder 4 (web Portal JUPEM:
  `hlw portal.csv`, `perbani.csv`). Muat turun Excel "convert" dibuang kerana ia hanya langkah proses.

## [1.4.2] — 2026-12-11

### Dibetulkan (Ramalan STAP) — disemak dengan raw 22 stesen
- Kedudukan kumpulan hari dibaca daripada baris `H.M.` setiap blok, jadi blok yang ada lajur kosong tambahan
  (cth. KKB) tidak lagi kehilangan data (KKB: 332 → 365 hari).
- Baris yang teranjak satu lajur ke kiri (cth. KUD 25–28 Feb) dibaca dengan betul.
- Amaran baharu jika singkatan hari (M, TU, …) tidak sepadan dengan tarikh (cth. MYY 25–28 Feb).
- Amaran H/L berturut-turut kini menyebut kemungkinan satu rekod tertinggal dalam raw.

## [1.4.1] — 2026-12-11

### Dibetulkan (Ramalan STAP)
- **STAP_ID** kini ikut nombor kod tempat stesen (LAN = 1, PEN = 2, … LBU = 22), sama seperti fail rujukan; masih boleh diubah.
- Nilai beza DL → MSL dan STAP_SM diisi automatik bagi LAN, PEN, LUM, PTK (dan MSL LBU).
- **Perbani STATUS 2** hanya bagi bulan pertama yang mencapai nilai tertinggi (ikut fail PEN & PTK).
- Raw daripada salinan PDF kini dibaca terus: jam dalam lajur hari (`25   1`, `TH   8`, `13`) dan satu hari dalam
  satu sel teks berbilang baris (LBU); rekod berulang diabaikan.
- Jenis H/L dibandingkan dengan purata dua jiran, supaya tetap betul jika satu rekod tertinggal dalam raw.

## [1.4.0] — 2026-12-11

### Ditambah
- **Ramalan STAP** (kumpulan *Buku Ramalan*, `#ramalan`): baca fail raw jadual ramalan HLW (.xlsx, dua bulan
  sebelah-menyebelah) dan jana fail STAP dengan format yang sama seperti fail sedia ada:
  - `N.KODYYYY mypsgsurut.csv` — setiap air pasang/surut dengan jenis H/L automatik (datum carta);
  - `N.KODYYYY hlw portal.csv` — ketinggian ditolak nilai beza DL → MSL, dengan baris panduan portal;
  - `N.kod perbani YYYY.csv` — air pasang tertinggi setiap bulan (MSL), STATUS 2 bagi nilai tertinggi (termasuk yang sama);
  - `N.KODYYYY ramalan mypsgsurut.xlsx` — sheet perbani, mypsgsurut dan portal.
- Amaran untuk sel jam/minit/ketinggian yang disimpan sebagai teks, data tidak lengkap dan H/L berturut-turut.

## [1.3.0] — 2026-12-07

### Diubah
- **Infografik Aras — tajuk gaya buku** (sama seperti Harmonik / "TABLE OF HOURLY HEIGHTS"): tajuk Calibri tebal
  20 pt, subtajuk condong, garisan tebal 0.8 mm dan garisan nipis 0.2 mm dari 30 mm hingga 198 mm.
- **Teks rajah dalam bahasa Inggeris**: subtajuk lalai *TIDAL LEVELS*, nama bulan EHW/ELW (cth. *August 2018*), nota
  *Derived from N years of observations*. Tetapan lama dalam bahasa Melayu ditukar secara automatik semasa dicetak;
  subtajuk Melayu lama tidak lagi dicetak.
- Isi daripada SHD menghasilkan bulan dan nota dalam bahasa Inggeris.
- Pratonton, PDF, PNG dan SVG memuatkan Calibri Bold & Italic (Calibri komputer jika ada, jika tidak Carlito).
- Semua tulisan aplikasi guna Calibri; Buku Rekod: `-` untuk nilai kosong dan YMSL di tengah; MSL T CURVE lebih tebal;
  Harmonik: *TOTAL OF CONSTITUENTS*.

## [1.2.0] — 2026-12-04

### Ditambah (Infografik Aras)
- **Isi daripada fail SHD**: MSL (purata aras laut min bulanan), EHW dan ELW berserta bulan/tahun, nota tempoh
  cerapan dan nama stesen dikira terus daripada cerapan sejam. Pilih stesen dan julat tahun; pratonton dan pilih
  medan sebelum dimasukkan. Tahun separa (< 180 hari) tidak dicadangkan secara lalai.
- **Stesen tersimpan**: simpan beberapa stesen dalam pelayar, buka dengan satu klik, padam, serta eksport/import
  senarai sebagai fail JSON untuk dipindahkan ke komputer lain.
- **Eksport PNG** (A4, 2480×3508 piksel, 300 dpi tercatat dalam fail) dan **SVG** vektor dengan fon terbenam.
- **Undo / Redo**: butang serta Ctrl+Z, Ctrl+Y dan Ctrl+Shift+Z (sehingga 100 langkah).
- **Semakan susunan aras**: amaran jika susunan tidak logik (BM > EHW > MHWS > MHWN > MSL > MLWN > MLWS > ELW,
  Chart Datum di atas MLWS, aras di bawah Zero of Tide Gauge). Rajah tetap dijana.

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
