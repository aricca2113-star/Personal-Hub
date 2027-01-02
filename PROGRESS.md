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
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: daftar cek lolos.

- Upload laporan bulanan Bank Jago (PDF, boleh berkata sandi): dibaca di perangkat, ada pratinjau sebelum disimpan, dan jumlahnya dicocokkan dengan ringkasan di file.
- Transaksi dikenali lewat nomor dari bank, jadi file yang sama atau tumpang tindih tidak menggandakan data.
- Catat pengeluaran tunai, ubah, dan hapus.
- Kategori otomatis dari kata kunci. Koreksi pemilik bisa diterapkan ke transaksi serupa dan diingat untuk upload berikutnya.
- Kelola kategori dan budget per kategori di Pengaturan.
- Halaman Keuangan: pilihan bulan, sisa budget, garis per kategori, tren 6 bulan, dan daftar transaksi.
- Beranda: sisa budget bulan ini dan tombol catat pengeluaran.
- Backup dan restore mencakup semuanya. Backup dari Tahap 1 tetap bisa dipulihkan.

### Tahap 3: Target, kebiasaan, dan jurnal (2 Januari 2027)
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: semua 8 butir daftar cek lolos.

- Target: kartu dengan garis kemajuan dan persentase, dari daftar tahap yang dicentang atau dari angka dengan tombol tambah cepat.
- Kebiasaan: setiap hari atau hari tertentu, target terkait, centang harian, hitungan hari beruntun, dan ringkasan 7 hari terakhir.
- Jurnal: satu catatan per hari dengan 4 tingkat suasana hati, pencarian, dan kalender per bulan.
- Beranda: kebiasaan hari ini bisa dicentang langsung, dan tombol Tulis jurnal membuka catatan hari ini.
- Backup dan restore mencakup semuanya. Backup dari Tahap 1 dan 2 tetap bisa dipulihkan.

### Tahap 4: Olahraga (2 Januari 2027)
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: semua 8 butir daftar cek lolos.

Perbaikan Tahap 3:
- Kebiasaan bisa dicentang susulan atau dibatalkan dengan mengetuk hari di ringkasan 7 hari. Hitungan beruntun ikut berubah.
- Tulisan jurnal yang belum disimpan tersimpan sebagai draf, tetap ada setelah aplikasi ditutup, dan diingatkan di Beranda dan halaman Jurnal.

Olahraga:
- Latihan: daftar Push, Pull, Leg yang bisa diatur, jadwal mingguan, ganti jenis untuk satu hari, pencatatan saat latihan dengan angka sesi terakhir, dan riwayat sesi.
- Makan: catatan per waktu makan, daftar makanan pribadi dengan 21 contoh bertanda perkiraan, total protein vs target, dan salin dari kemarin.
- Kemajuan: grafik beban per latihan, sesi per minggu, dan rata-rata protein 7 hari terakhir.
- Beranda: jenis latihan dan protein hari ini.
- Backup dan restore mencakup semuanya, termasuk draf jurnal. Backup dari Tahap 1, 2, dan 3 tetap bisa dipulihkan dan mendapat contoh program dan makanan.

### Tahap 5: Perpustakaan riset (2 Januari 2027)
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: daftar cek lolos.

- Bahan: enam jenis, penulis lebih dari satu, link sumber dan link file, label topik, poin penting, ringkasan, dan status baca. Tanggal ditambahkan dan tanggal selesai dibaca tersimpan untuk weekly review.
- Tambah cepat cukup dengan judul dan link. Isian lengkap yang belum disimpan aman sebagai draf.
- Pencarian, saring per label dan status baca, ganti nama dan hapus label.
- Salin sitasi APA edisi 7 untuk daftar pustaka dan dalam teks, dengan pemberitahuan data yang belum diisi.
- Di laptop, daftar dan rincian berdampingan.
- Backup dan restore mencakup semuanya. Backup dari Tahap 1 sampai 4 tetap bisa dipulihkan.

### Tahap 6: Weekly review dan beranda lengkap (2 Januari 2027)
Selesai dan sudah digabungkan. Pemilik mencobanya di HP Android asli: daftar cek lolos. Butir 8 (ajakan refleksi di Beranda) menunggu hari Senin.

Perbaikan Tahap 5:
- Pilihan "Bahasa sitasi" di Pengaturan: Inggris (isi awal) atau Indonesia.

Weekly review:
- Satu halaman per minggu, Senin sampai Minggu, bisa pindah minggu. Isinya keuangan, kebiasaan, target, olahraga, jurnal, dan perpustakaan, dengan 3 sampai 5 kalimat sorotan berbasis aturan.
- Refleksi tiga isian per minggu dengan draf otomatis, dan tombol Salin ringkasan.
- Riwayat kemajuan target mulai disimpan: satu catatan per target per hari saat kemajuannya berubah.

Beranda:
- Disusun ulang: budget, kebiasaan, latihan dan protein, pengingat draf jurnal, tombol cepat, lalu kartu weekly review. Lebih dari 6 kebiasaan diringkas jadi 5 dengan tombol untuk melihat sisanya.
- Hari Senin ada ajakan mengisi refleksi minggu lalu kalau belum diisi.

Backup dan restore mencakup refleksi, drafnya, dan riwayat target. Backup dari Tahap 1 sampai 5 tetap bisa dipulihkan.

### Tahap 7: Ekspor, perapian, dan uji menyeluruh (2 Januari 2027)
Kode selesai. Semua alur Tahap 1 sampai 7 diuji dengan data tiruan di peramban komputer, ukuran layar HP dan laptop. Menunggu pemilik menggabungkan perubahan dan mencoba di HP Android.

Ekspor untuk Claude (di Pengaturan):
- Satu file teks berisi penjelasan isi, ringkasan angka, dan tabel rincian. Rentang dan bagiannya bisa dipilih.
- Peringatan data pribadi muncul sebelum file disimpan. Ada 5 contoh pertanyaan dengan tombol salin.

Pengingat dan keterangan:
- Beranda mengingatkan kalau backup terakhir lebih dari 7 hari lalu, dengan tombol Simpan backup.
- Pengaturan menampilkan tanggal backup terakhir, Panduan, dan versi aplikasi (1.0.0).

Cacat yang ditemukan dan diperbaiki:
- Saat pindah isian dari papan ketik, isian bisa tertutup menu bawah.
- Catatan makan terhapus dengan satu ketukan. Sekarang perlu dua ketukan seperti bagian lain.
- Tombol melebar sepanjang layar di laptop.
- Grafik tanpa data tampil sebagai kotak kosong. Sekarang ada tulisannya, dan semua keadaan kosong memakai bentuk yang sama.
- Tulisan suasana hati terpotong di HP yang sangat sempit.
- Setelah restore, perangkat baru masih menulis "Belum pernah backup".
- Istilah dan pesan berbeda untuk hal yang sama, misalnya jurnal dan catatan harian.

Hasil uji:
- Backup lalu restore di perangkat kosong: semua data sama persis, dari HP ke laptop dan sebaliknya.
- Data 12 bulan (1.839 transaksi, 209 sesi, 2.786 catatan makan, 299 jurnal) di komputer yang diperlambat 4 kali: pindah halaman di bawah 0,4 detik, restore 1,4 detik.
- Tanpa internet: 13 halaman, baca PDF mutasi, dan ekspor berfungsi.
- Pembaruan dari versi Tahap 6: pemberitahuan muncul dan data tetap utuh.

## Keputusan
- Restore mengganti semua data, tidak menggabungkan.
- Versi baru dipasang hanya setelah pemilik menekan "Perbarui", supaya isian yang sedang diketik tidak hilang.
- Repository publik, jadi data pribadi tidak boleh masuk ke sini.
- Pindah dana dikenali otomatis untuk: antar kantong, rekening atau dompet digital atas nama pemilik, pencairan dompet digital, dan tarik tunai (pemakaian tunai dicatat manual).
- Transfer ke orang lain dan biaya bank masuk Lainnya sampai pemilik mengubahnya.
- Pindah dana dan Lainnya bisa diganti namanya tetapi tidak bisa dihapus. Menghapus kategori lain memindahkan isinya ke Lainnya.
- Tabungan dan investasi ikut dihitung dalam total keluar; hanya Pindah dana yang dikecualikan.
- Kata kunci bawaan ada di `src/data/kategori.ts` dan sengaja umum. Koreksi pemilik hanya tersimpan di perangkat.
- Keputusan pemilik: isi saldo dompet digital tetap Pindah dana.
- Keputusan pemilik: Tabungan dan investasi tetap dihitung dalam total pengeluaran.
- Centang kebiasaan bisa disusulkan untuk 7 hari terakhir termasuk hari ini, juga untuk hari sebelum kebiasaan dibuat. Hari ini yang belum dicentang belum memutus hitungan beruntun.
- Hari berlaku yang diubah mulai dihitung hari itu; hari-hari sebelumnya tetap memakai hari berlaku yang lama.
- Mengganti jenis kemajuan target tidak menghapus isi jenis sebelumnya. Menghapus target tidak menghapus kebiasaan yang terkait.
- Jurnal tidak bisa diisi untuk tanggal yang belum tiba. Catatan yang dikosongkan seluruhnya dihapus dari tanggal itu.
- Tulisan jurnal yang belum disimpan menjadi draf sampai disimpan atau dibuang. Draf belum muncul di kalender dan pencarian.
- Satu sesi per jenis latihan per hari. Sesi hari ini bisa dibuka lagi; sesi lama hanya bisa dilihat dan dihapus.
- Hanya latihan yang dicentang yang masuk sesi. Centang yang lupa disimpan ditawarkan di halaman Olahraga pada hari berikutnya.
- Beban dan repetisi saat latihan dicatat satu angka per latihan, bukan per set. Isian awalnya dari sesi terakhir; beban di daftar latihan hanya dipakai kalau belum ada sesi.
- Riwayat mengikuti latihannya, bukan namanya: ganti nama tetap menyambung, dan latihan yang dihapus lalu ditambah lagi dengan nama sama juga menyambung.
- Mengubah protein makanan hanya berlaku untuk catatan berikutnya. Tanda "perkiraan" hilang setelah angka atau satuannya diubah.
- Salin dari kemarin hanya mengisi waktu makan yang masih kosong. Makan hari-hari sebelumnya bisa dicatat susulan.
- Rata-rata protein hanya menghitung hari yang ada catatannya, termasuk hari ini.
- Keputusan pemilik: beban dan repetisi tetap dicatat per latihan, dan isian awal tetap dari sesi terakhir.
- Keputusan pemilik: file PDF tidak disimpan di aplikasi, hanya data sumber, link, dan catatan.
- Keputusan pemilik: format sitasi APA edisi 7. Isi awalnya istilah Inggris (`&`, `et al.`, `n.d.`); pilihan Indonesia hanya mengganti tiga itu menjadi `dan`, `dkk.`, `t.t.`. Istilah lain seperti `pp.`, `Vol.`, dan `Report No.` tetap.
- Kata terakhir nama penulis dianggap nama belakang, kecuali ditulis "Belakang, Depan" atau ditandai sebagai lembaga.
- Judul di sitasi disalin persis seperti diketik. Halaman buku dan laporan disimpan tetapi tidak masuk sitasi, sesuai APA.
- Label ada selama dipakai: label yang tidak dipakai bahan mana pun hilang sendiri.
- Tanggal selesai dibaca terhapus kalau status diubah dari Selesai, dan bisa diubah di formulir.
- Tambah cepat menebak jenis dari link: DOI jadi jurnal, link penyimpanan file jadi lainnya, sisanya situs web.
- Keputusan pemilik: minggu di weekly review mulai hari Senin.
- Minggu berjalan dibandingkan dengan hari yang sama di minggu lalu (misalnya Sen–Rab), bukan dengan minggu lalu yang utuh.
- Kalau mutasi bank minggu itu belum di-upload sedangkan minggu sebelumnya sudah, persentase naik turun tidak ditampilkan karena tidak adil. Jumlah minggu sebelumnya tetap ditulis.
- Sisa budget di minggu lama dihitung untuk bulan saat minggu itu berakhir, sampai hari Minggu itu, dengan angka budget yang berlaku sekarang.
- Beruntun terpanjang diambil dari hitungan tertinggi yang dicapai di minggu itu.
- Target protein dihitung dari semua hari yang sudah lewat di minggu itu; hari yang tidak dicatat dianggap belum tercapai.
- Beban naik = beban tertinggi minggu itu lebih besar dari sesi terakhir sebelum minggu itu.
- Menghapus target ikut menghapus riwayat kemajuannya. Untuk backup lama, riwayat mulai dari tanggal backup itu.

- Keputusan pemilik: istilah sitasi lain (`pp.`, `Vol.`, `Report No.`) tidak diganti.
- Keputusan pemilik: hari tanpa catatan protein tetap dihitung belum tercapai.
- Rentang ekspor memakai bulan kalender: "3 bulan terakhir" berarti bulan ini dan dua bulan sebelumnya.
- Di file ekspor, deretan 8 angka atau lebih pada nama dan catatan transaksi disamarkan, hanya 4 angka terakhir yang tampil. Nomor rekening dan draf tidak ikut.
- Bagian Weekly review di ekspor berisi ringkasan semua bagian, walau bagian lain tidak dipilih.
- Perangkat yang belum pernah backup diingatkan setelah lebih dari 7 hari sejak aplikasi pertama dibuka di versi ini.
- Setelah restore, tanggal backup terakhir mengikuti tanggal file yang dipulihkan.
- Nomor versi aplikasi diambil dari `package.json`. Naikkan setiap ada perubahan yang terbit.

## Masalah terbuka
- Tahap 7 belum diuji di HP Android asli, termasuk tampilan saat papan ketik HP terbuka.
- File ekspor 12 bulan data tiruan sekitar 0,5 MB. Kalau terlalu panjang untuk Claude, pakai rentang yang lebih pendek.
- Jadwal latihan tidak punya riwayat: mengubah jadwal mingguan ikut mengubah jumlah sesi terjadwal di minggu-minggu lama.
- Dua bahan dengan penulis dan tahun yang sama belum diberi tanda 2024a dan 2024b di sitasi.
- Angka protein bawaan adalah perkiraan umum, belum dicocokkan dengan tabel gizi resmi.
- Belanja memakai saldo dompet digital atau bank lain tidak terlihat di laporan Jago, kecuali dicatat manual.
- Pembaca mutasi dibuat dari satu contoh laporan. Kantong bersama dan mata uang asing belum pernah diuji.
- Laporan berkata sandi baru diuji dengan file tiruan.
- `npm audit` mencatat 4 peringatan sedang pada alat perakit (`workbox-build`). Tidak ikut ke aplikasi; perbarui saat versi baru tersedia.

## Berikutnya
Semua tahap di SPEC.md selesai. Yang tersisa: pemilik menggabungkan Tahap 7 dan menjalankan daftar cek akhir di HP dan laptop. Perbaikan berikutnya berdasarkan pemakaian sehari-hari.

Sengaja tidak dikerjakan:
- Sinkron otomatis antara HP dan laptop. Pindah data memakai file backup.
- Claude di dalam aplikasi. Data dibawa lewat file ekspor.
- Menyimpan file PDF di aplikasi.
- Mencatat beban per set.
