# Personal Hub

Aplikasi pribadi untuk keuangan, target dan kebiasaan, olahraga dan makan, jurnal, perpustakaan riset, dan weekly review. Bisa dipasang di HP dan laptop, dan dipakai tanpa internet.

- Alamat aplikasi: https://aricca2113-star.github.io/Personal-Hub/
- Rencana lengkap: [SPEC.md](SPEC.md)
- Kemajuan, keputusan, dan masalah terbuka: [PROGRESS.md](PROGRESS.md)

Cara memakai tiap bagian ada di dalam aplikasi: Lainnya > Pengaturan > Panduan.

## Data

- Semua data tersimpan di perangkat masing-masing. Aplikasi tidak mengirim data ke mana pun.
- HP dan laptop tidak tersambung otomatis. Pindahkan data dengan Simpan backup di satu perangkat, lalu Restore dari file di perangkat lain. Restore mengganti semua data di perangkat itu.
- Menghapus data situs di peramban atau kehilangan HP berarti kehilangan data. Simpan file backup di tempat lain.
- File ekspor untuk Claude hanya untuk dibaca, tidak bisa dipakai untuk restore.

Repository ini publik. Jangan mengunggah file mutasi, backup, ekspor, atau data pribadi ke sini.

## Untuk yang melanjutkan

- Siapkan: `npm ci`. Jalankan: `npm run dev`. Uji: `npm test`. Periksa dan rakit: `npm run build`.
- Perubahan di `main` otomatis terbit. Pengguna menekan "Perbarui" untuk memakai versi baru.
- Naikkan `version` di `package.json` setiap ada perubahan yang terbit.
- `src/data/`: penyimpanan, perhitungan, backup, pembaca mutasi, dan ekspor, beserta ujinya.
- `src/halaman/`: satu file per halaman. `src/komponen.tsx`: bagian tampilan yang dipakai bersama. `src/gaya.css`: semua gaya.
