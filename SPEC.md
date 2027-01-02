# HANDOFF: Aplikasi Personal Hub (versi 3)

## 1. Ringkasan
Aplikasi pribadi untuk satu pengguna, dipakai di HP Android (utama) dan
laptop. Pemilik belum pernah coding: AI mengerjakan semua kode, pemilik
hanya mencoba, mereview, dan memutuskan. Jelaskan semua hal tanpa
istilah teknis dan pandu langkah demi langkah.

## 2. Keputusan yang sudah final
- Bentuk: aplikasi web yang bisa di-install (PWA), bisa dipakai offline.
- Biaya: nol. Tanpa server, tanpa database online, tanpa API berbayar.
- Data: tersimpan di perangkat. Tanpa login.
- Pindah data HP <-> laptop: lewat file backup (ekspor/impor). HP adalah
  perangkat utama untuk mencatat harian.
- Tanpa fitur AI di dalam aplikasi. Kategori transaksi dan weekly
  review berbasis aturan.
- Tidak ada halaman portofolio publik.
- Bahasa tampilan: Indonesia. Utamakan nyaman di layar HP.

## 3. Isi aplikasi

### 3.1 Beranda
- Tanggal hari ini, sisa budget bulan ini (dengan garis kemajuan).
- Kebiasaan hari ini (bisa dicentang langsung).
- Latihan hari ini (jenis hari: push/pull/leg/off) dan protein hari ini.
- Tombol cepat: catat pengeluaran, tulis jurnal, buka weekly review.
- Ikon pengaturan di pojok.

### 3.2 Keuangan
- Upload mutasi bank/e-wallet (PDF atau CSV) dan input manual (tunai).
- Kategori otomatis berbasis aturan; koreksi pemilik diingat untuk
  transaksi serupa berikutnya.
- Tampilan: total keluar vs budget bulan ini, garis per kategori,
  daftar transaksi dengan label kategori, tren antar bulan.

### 3.3 Target dan kebiasaan
- Target tahunan, dipecah jadi tahap, dengan persentase kemajuan.
- Kebiasaan harian dengan centang dan hitungan hari beruntun.

### 3.4 Olahraga (tab sendiri)
- Jenis hari: Push, Pull, Leg, Off. Tiap jenis punya daftar latihan
  yang bisa diubah pemilik (nama, set, repetisi, beban kg).
- Saat latihan: centang per latihan, catat beban aktual, tampilkan
  beban sesi terakhir sebagai pembanding, tombol "Selesai latihan".
- Jadwal mingguan: pemilik menentukan jenis hari untuk Senin-Minggu;
  aplikasi membuka latihan sesuai hari ini.
- Makan: catat makanan per waktu makan (sarapan, siang, malam,
  tambahan) dengan gram protein; total harian vs target protein.
- Daftar makanan pribadi: protein per porsi diisi sekali lalu diingat.
  Sediakan daftar awal makanan umum (angka perkiraan, bisa diubah).
- Kemajuan: grafik beban per latihan.

### 3.5 Jurnal harian
- Catatan singkat dan pilihan suasana hati per hari.
- Pencarian dan kalender suasana hati.

### 3.6 Perpustakaan riset
- Simpan data sumber, link, dan catatan; label topik; poin penting;
  status baca. File PDF tidak disimpan di aplikasi, cukup link-nya
  (misalnya ke Google Drive).
- Pencarian dan saring per label dan status baca; salin sitasi format
  APA edisi 7.
- Tanpa ringkasan otomatis (ringkasan dibuat di Claude lalu ditempel).

### 3.7 Weekly review
- Halaman mingguan otomatis: pengeluaran vs budget, kebiasaan yang
  terjaga, kemajuan target, ringkasan latihan dan protein, suasana
  hati, bacaan yang ditambahkan.
- Kolom refleksi yang diisi pemilik.

### 3.8 Pengaturan
- Backup ke satu file dan restore dari file.
- "Ekspor untuk Claude": file data yang mudah dibaca, untuk di-upload
  ke Claude dan ditanyakan di sana.
- Kelola kategori, budget, dan target protein.

## 4. Navigasi dan tampilan
- Menu bawah (HP): Beranda, Keuangan, Olahraga, Target, Lainnya.
- Lainnya berisi: Jurnal, Perpustakaan, Weekly review, Pengaturan.
- Di laptop: menu pindah ke sisi kiri, grafik tampil lebih lebar.
- Gaya: bersih, mengikuti mode terang/gelap perangkat, satu warna
  aksen, kartu ringkasan di atas dan daftar di bawah.

## 5. Catatan untuk Pembangun
- Teknologi: React + Vite, penyimpanan IndexedDB, pembacaan PDF di
  perangkat.
- Kode tinggal di repository GitHub ini. Hosting memakai GitHub Pages
  dari repository yang sama, dengan deploy otomatis setiap ada
  perubahan di cabang utama.
- Deploy disiapkan di Tahap 1, supaya pemilik bisa membuka aplikasinya
  lewat link di HP Android sejak tahap pertama.
- Pemilik tidak paham Git. Kalau ada langkah yang harus pemilik lakukan
  di GitHub (misalnya menyetujui atau menggabungkan perubahan,
  menyalakan Pages), tuliskan tombol mana yang diklik, satu per satu.
- Backup dan restore dibuat di tahap fondasi, bukan di akhir.
- Simpan SPEC.md (isi handoff ini) dan PROGRESS.md (tahap selesai,
  keputusan, masalah terbuka) di repository. Perbarui PROGRESS.md
  setiap akhir tahap dan baca keduanya di awal setiap sesi.
- Kerjakan satu tahap saja per sesi. Jangan lanjut tanpa konfirmasi.
- Jangan menambah fitur di luar dokumen ini tanpa persetujuan pemilik.
- Hemat kuota: jawab ringkas, jangan menjelaskan kode, jangan
  menawarkan pilihan desain. Kalau ada yang perlu diputuskan, tulis di
  laporan dan berhenti.

## 6. Urutan tahap
1. Fondasi: kerangka, navigasi, penyimpanan, backup/restore, deploy ke
   GitHub Pages, bisa di-install di Android.
2. Keuangan.
3. Target, kebiasaan, dan jurnal.
4. Olahraga (latihan, jadwal, makan dan protein).
5. Perpustakaan riset.
6. Weekly review dan beranda lengkap.
7. Ekspor untuk Claude, perapian tampilan, uji menyeluruh di HP dan
   laptop termasuk uji backup lalu restore.

## 7. Format laporan tiap tahap (ditulis Pembangun)
- Yang selesai dibuat
- Cara mencobanya (langkah untuk orang awam)
- Daftar cek untuk pemilik (5-8 butir, bisa dijawab ya/tidak)
- Yang belum beres atau perlu keputusan
- Usulan tahap berikutnya

## 8. Cara kerja
- Pembangun (Claude Code, sesi cloud): membangun sesuai prompt,
  menguji, melapor. Tidak dipakai untuk berdiskusi.
- Perencana (chat terpisah di akun lain): membaca laporan dan catatan
  pemilik, lalu menulis prompt perbaikan atau prompt tahap berikutnya.
- Pemilik: mencoba hasil di HP, memberi catatan, memutuskan, dan
  membawa laporan serta prompt di antara keduanya.

Putaran per tahap:
1. Pemilik menempel prompt tahap ke Pembangun.
2. Pembangun membangun, lalu menulis laporan sesuai bagian 7.
3. Pemilik mencoba hasil dengan daftar cek dari laporan.
4. Pemilik membawa laporan dan catatannya ke Perencana.
5. Perencana memberi prompt berikutnya.

## 9. Yang masih perlu diisi pemilik
- Bank dan e-wallet yang dipakai, plus contoh file mutasinya
- Daftar kategori pengeluaran dan budget per kategori
- 3-5 target tahun ini dan kebiasaan pendukungnya
- Jadwal mingguan latihan dan target protein harian
- Daftar latihan per jenis hari dengan beban saat ini (belum
  diputuskan: diisi sendiri atau memakai contoh program awal)
Semua ini belum dibutuhkan di Tahap 1. Pakai data contoh dulu, dan
minta ke pemilik saat tahap terkait dimulai.

## 10. Prompt pembuka untuk Pembangun
Baca handoff di atas dan simpan sebagai SPEC.md di repository ini.
Kerjakan Tahap 1 saja, termasuk deploy ke GitHub Pages, sampai saya
mendapat link yang bisa dibuka dan di-install di HP Android. Pandu
saya untuk setiap langkah yang harus saya klik sendiri, lalu tulis
laporan sesuai format di bagian 7.
