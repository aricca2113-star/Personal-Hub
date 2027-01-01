# Kemajuan

## Tahap selesai

### Tahap 1: Fondasi (1 Januari 2027)
Kode selesai dan diuji di peramban komputer dengan ukuran layar HP dan laptop. Menunggu pemilik menyalakan Pages, menggabungkan perubahan, dan mencoba di HP Android.

- Kerangka dan navigasi: menu bawah di HP, menu kiri di laptop, mode terang dan gelap.
- Penyimpanan di perangkat (IndexedDB), baru berisi budget bulanan dan target protein.
- Backup ke file dan restore dari file, dengan konfirmasi sebelum data diganti. Restore yang gagal tidak mengubah data lama.
- Bisa dipasang dan dibuka tanpa internet. Ada pemberitahuan kalau versi baru tersedia.
- Terbit otomatis ke GitHub Pages setiap ada perubahan di `main`.

## Keputusan
- Restore mengganti semua data, tidak menggabungkan.
- Versi baru dipasang hanya setelah pemilik menekan "Perbarui", supaya isian yang sedang diketik tidak hilang.
- Halaman yang belum dibuat menampilkan nomor tahapnya, bukan data contoh.
- Repository publik, jadi data pribadi tidak boleh masuk ke sini.

## Masalah terbuka
- Pemasangan di HP Android asli belum dicoba.
- Tahap 5: backup perlu mendukung file PDF, yang bisa membuat ukurannya besar.
- `npm audit` mencatat 4 peringatan sedang pada alat perakit (`workbox-build`). Tidak ikut ke aplikasi; perbarui saat versi baru tersedia.

## Berikutnya
Tahap 2: Keuangan. Perlu dari pemilik: nama bank dan e-wallet, contoh file mutasi, daftar kategori, dan budget per kategori.
