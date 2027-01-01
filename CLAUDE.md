Baca SPEC.md dan PROGRESS.md di awal setiap sesi. Kerjakan satu tahap saja per sesi, lalu perbarui PROGRESS.md.
Pemilik bukan programmer: tulis laporan dalam bahasa Indonesia tanpa istilah teknis.
Repository ini publik: jangan pernah menyimpan mutasi, backup, atau data pribadi pemilik di sini.

- Uji: `npm test`. Periksa dan rakit: `npm run build`.
- Perubahan di `main` otomatis terbit ke GitHub Pages (`.github/workflows/deploy.yml`).
- Tempat penyimpanan baru: naikkan `VERSI_DATA` dan tambah langkah `upgrade` di `src/data/db.ts`. Backup ikut otomatis, kecuali untuk file (misalnya PDF), yang perlu diubah ke teks dulu.
- Uji mutasi bank hanya dengan data karangan dari `src/data/laporanTiruan.ts`. Jangan menyalin nama, nomor, atau angka dari file asli ke kode, uji, atau dokumen.
