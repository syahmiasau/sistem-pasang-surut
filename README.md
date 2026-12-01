# Sistem Pasang Surut Bersepadu (JUPEM)

Satu aplikasi web yang menggabungkan alat pemprosesan data pasang surut format **SHD** (JUPEM):

| Modul | Fungsi |
|---|---|
| **Buku Rekod Pasang Surut** | Jadual ketinggian sejam (Table of Hourly Heights), aras laut min harian & bulanan, hidrograf, pratonton buku & PDF, pengurusan berbilang stesen |
| **Analisis Aras Laut** | Pembukuan aras laut: tertinggi, terendah, min bulanan & tahunan, graf variasi bulanan, penyunting data, eksport PDF/CSV |

Tukar modul melalui bar di bahagian atas. Data yang dimuatkan dalam setiap modul kekal apabila bertukar tab.
Pautan terus ke modul: `.../#rekod` atau `.../#analisis`.

## Jalankan di komputer

Perlu [Node.js](https://nodejs.org) 20 atau lebih baharu.

```bash
npm install
npm run dev        # buka http://localhost:3000
npm run build      # hasil binaan dalam folder dist/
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
    rekod/                # Buku Rekod Pasang Surut
    analisis/             # Analisis Aras Laut
public/assets/SHD22_Langkawi.TXT   # data contoh Pulau Langkawi 2022
```

## Ujian

```bash
node --experimental-strip-types --test src/modules/rekod/utils/shdParser.test.ts
```
