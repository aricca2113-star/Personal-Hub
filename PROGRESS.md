# Kemajuan

## Tahap selesai

### Tahap 1: Fondasi (1 Januari 2027)
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: semua 8 butir daftar cek lolos.

- Kerangka dan navigasi: menu bawah di HP, menu kiri di laptop, mode terang dan gelap.
- Penyimpanan di perangkat (IndexedDB), baru berisi budget bulanan dan target protein.
- Backup ke file dan restore dari file, dengan konfirmasi sebelum data diganti. Restore yang gagal tidak mengubah data lama.
- Bisa dipasang dan dibuka tanpa internet. Ada pemberitahuan kalau versi baru tersedia.
- Terbit otomatis ke GitHub Pages setiap ada perubahan di `main`.

### Tahap 2: Keuangan (1 Januari 2027)
Kode selesai dan diuji di peramban komputer dengan ukuran layar HP dan laptop. Menunggu pemilik menggabungkan perubahan dan mencoba di HP Android.

- Upload laporan bulanan Bank Jago (PDF, boleh berkata sandi): dibaca di perangkat, ada pratinjau sebelum disimpan, dan jumlahnya dicocokkan dengan ringkasan di file.
- Transaksi dikenali lewat nomor dari bank, jadi file yang sama atau tumpang tindih tidak menggandakan data.
- Catat pengeluaran tunai, ubah, dan hapus.
- Kategori otomatis dari kata kunci. Koreksi pemilik bisa diterapkan ke transaksi serupa dan diingat untuk upload berikutnya.
- Kelola kategori dan budget per kategori di Pengaturan.
- Halaman Keuangan: pilihan bulan, sisa budget, garis per kategori, tren 6 bulan, dan daftar transaksi.
- Beranda: sisa budget bulan ini dan tombol catat pengeluaran.
- Backup dan restore mencakup semuanya. Backup dari Tahap 1 tetap bisa dipulihkan.

## Keputusan
- Restore mengganti semua data, tidak menggabungkan.
- Versi baru dipasang hanya setelah pemilik menekan "Perbarui", supaya isian yang sedang diketik tidak hilang.
- Halaman yang belum dibuat menampilkan nomor tahapnya, bukan data contoh.
- Repository publik, jadi data pribadi tidak boleh masuk ke sini.
- Pindah dana dikenali otomatis untuk: antar kantong, rekening atau dompet digital atas nama pemilik, pencairan dompet digital, dan tarik tunai (pemakaian tunai dicatat manual).
- Transfer ke orang lain dan biaya bank masuk Lainnya sampai pemilik mengubahnya.
- Pindah dana dan Lainnya bisa diganti namanya tetapi tidak bisa dihapus. Menghapus kategori lain memindahkan isinya ke Lainnya.
- Tabungan dan investasi ikut dihitung dalam total keluar; hanya Pindah dana yang dikecualikan.
- Kata kunci bawaan ada di `src/data/kategori.ts` dan sengaja umum. Koreksi pemilik hanya tersimpan di perangkat.

## Masalah terbuka
- Belanja memakai saldo dompet digital atau bank lain tidak terlihat di laporan Jago, kecuali dicatat manual.
- Pembaca mutasi dibuat dari satu contoh laporan. Kantong bersama dan mata uang asing belum pernah diuji.
- Laporan berkata sandi baru diuji dengan file tiruan.
- Tahap 5: backup perlu mendukung file PDF, yang bisa membuat ukurannya besar.
- `npm audit` mencatat 4 peringatan sedang pada alat perakit (`workbox-build`). Tidak ikut ke aplikasi; perbarui saat versi baru tersedia.

## Berikutnya
Tahap 3: Target, kebiasaan, dan jurnal. Perlu dari pemilik: 3-5 target tahun ini dan kebiasaan pendukungnya.
