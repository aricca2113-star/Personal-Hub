import { Fragment } from 'react'

const PANDUAN: { judul: string; isi: { nama: string; butir: string[]; berurut?: boolean }[] }[] = [
  {
    judul: 'Memakai tiap bagian',
    isi: [
      {
        nama: 'Beranda',
        butir: [
          'Menampilkan sisa budget, kebiasaan, latihan, dan protein hari ini.',
          'Centang kebiasaan langsung di sini.',
          'Tiga tombol cepat dipakai untuk mencatat pengeluaran, jurnal, dan makan.',
        ],
      },
      {
        nama: 'Keuangan',
        butir: [
          'Catat pengeluaran: untuk belanja tunai.',
          'Upload mutasi: pilih laporan bulanan Bank Jago (PDF), periksa pratinjaunya, lalu simpan. File yang sama tidak akan tercatat dua kali.',
          'Kategori salah? Ketuk transaksinya, pilih yang benar, lalu pilih Ingat supaya upload berikutnya ikut benar.',
          'Budget bulanan dan budget tiap kategori diatur di Pengaturan.',
        ],
      },
      {
        nama: 'Olahraga',
        butir: [
          'Latihan: isi beban dan repetisi, centang yang sudah dikerjakan, lalu tekan Selesai latihan.',
          'Jenis hari bisa diganti untuk hari ini saja. Jadwal tetapnya ada di Jadwal mingguan.',
          'Makan: tekan Tambah di waktu makannya, pilih makanan, lalu isi porsinya. Salin dari kemarin mengisi menu yang sama.',
          'Kemajuan: lihat grafik beban dan rata-rata protein.',
        ],
      },
      {
        nama: 'Target dan kebiasaan',
        butir: [
          'Target bisa dihitung dari daftar tahap atau dari angka.',
          'Kebiasaan yang lupa dicentang bisa disusulkan sampai 7 hari ke belakang: ketuk harinya di kartu kebiasaan.',
        ],
      },
      {
        nama: 'Jurnal',
        butir: [
          'Satu catatan per hari. Ketuk tanggal di kalender untuk membaca atau menulis hari lain.',
          'Tulisan yang belum disimpan tetap aman sebagai draf.',
        ],
      },
      {
        nama: 'Perpustakaan',
        butir: [
          'Tambah cepat cukup dengan judul dan link. Sisanya bisa dilengkapi nanti.',
          'Buka satu bahan untuk menyalin sitasinya. File PDF tidak disimpan di sini, cukup link-nya.',
        ],
      },
      {
        nama: 'Weekly review',
        butir: ['Angkanya terisi sendiri dari bagian lain. Kamu cukup mengisi refleksi, misalnya setiap Senin.'],
      },
    ],
  },
  {
    judul: 'Backup dan restore',
    isi: [
      {
        nama: 'Menyimpan backup',
        berurut: true,
        butir: [
          'Buka Pengaturan, lalu tekan Simpan backup. File masuk ke folder Download.',
          'Salin file itu ke tempat lain, misalnya Google Drive. Kalau HP hilang, hanya salinan itu yang tersisa.',
          'Ulangi setiap minggu. Beranda mengingatkan kalau sudah lebih dari 7 hari.',
        ],
      },
      {
        nama: 'Mengembalikan data (restore)',
        berurut: true,
        butir: [
          'Buka Pengaturan, tekan Restore dari file, lalu pilih file yang namanya diawali personal-hub-backup.',
          'Periksa tanggal backup yang ditampilkan.',
          'Tekan Ganti data. Semua data di perangkat itu diganti dengan isi backup, bukan digabung.',
        ],
      },
    ],
  },
  {
    judul: 'Pindah data dari HP ke laptop',
    isi: [
      {
        nama: 'Langkahnya',
        berurut: true,
        butir: [
          'Di HP: buka Pengaturan, lalu tekan Simpan backup.',
          'Kirim filenya ke laptop, misalnya lewat Google Drive atau kabel USB.',
          'Di laptop: buka aplikasi ini di Chrome dengan alamat yang sama seperti di HP.',
          'Buka Lainnya, Pengaturan, Restore dari file, lalu pilih file tadi dan tekan Ganti data.',
        ],
      },
      {
        nama: 'Yang perlu diingat',
        butir: [
          'HP dan laptop tidak tersambung otomatis. Catat harian cukup di HP, dan pakai laptop untuk melihat.',
          'Kalau sempat mencatat di laptop, simpan backup di laptop lalu restore di HP sebelum mencatat lagi di HP. Kalau tidak, salah satu catatan akan tertimpa.',
        ],
      },
    ],
  },
  {
    judul: 'Bertanya ke Claude',
    isi: [
      {
        nama: 'Langkahnya',
        berurut: true,
        butir: [
          'Buka Pengaturan, lalu Ekspor untuk Claude.',
          'Pilih rentang waktu dan bagian yang mau disertakan, lalu simpan filenya.',
          'Buka Claude, upload file dari folder Download, lalu tempel salah satu contoh pertanyaan.',
        ],
      },
      {
        nama: 'Bedanya dengan backup',
        butir: ['File untuk Claude hanya untuk dibaca. Untuk mengembalikan data, pakai file backup.'],
      },
    ],
  },
]

export default function Panduan() {
  return PANDUAN.map(({ judul, isi }) => (
    <section className="kartu panduan" key={judul}>
      <h2>{judul}</h2>
      {isi.map(({ nama, butir, berurut }) => {
        const Daftar = berurut ? 'ol' : 'ul'
        return (
          <Fragment key={nama}>
            <h3>{nama}</h3>
            <Daftar className="poin">
              {butir.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </Daftar>
          </Fragment>
        )
      })}
    </section>
  ))
}
