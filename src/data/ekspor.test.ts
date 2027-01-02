import { expect, test } from 'vitest'
import { hariTanpaBackup } from './backup'
import { BAGIAN_EKSPOR, buatEkspor, contohPertanyaan, type BagianEkspor, type DataEkspor, type Rentang } from './ekspor'
import { KATEGORI_BAWAAN } from './kategori'
import { JADWAL_AWAL, PROGRAM_AWAL } from './olahragaAwal'

// Semua isi di sini karangan.
const KOSONG: DataEkspor = {
  transaksi: [],
  kategori: KATEGORI_BAWAAN,
  kebiasaan: [],
  target: [],
  riwayatTarget: [],
  program: PROGRAM_AWAL,
  jadwalLatihan: JADWAL_AWAL,
  hariLatihan: [],
  sesi: [],
  makan: [],
  jurnal: [],
  bahan: [],
  refleksi: [],
}
const SEMUA = BAGIAN_EKSPOR.map((b) => b.id)
const buat = (d: Partial<DataEkspor>, bagian: BagianEkspor[] = SEMUA, rentang: Rentang = 'semua') =>
  buatEkspor({ ...KOSONG, ...d }, { rentang, bagian }, new Date(2027, 0, 20, 8), '2027-01-20')

const tunai = (tanggal: string, jumlah: number, kategori: string | null, nama = 'Karangan') => ({
  id: `${tanggal}${jumlah}`,
  sumber: 'tunai' as const,
  tanggal,
  nama,
  jumlah,
  kategori,
})

test('hanya bagian yang dipilih yang masuk file', () => {
  const teks = buat({ jurnal: [{ tanggal: '2027-01-19', teks: 'Rahasia karangan', suasana: 3 }] }, ['keuangan'])
  expect(teks).toContain('## Keuangan')
  expect(teks).not.toContain('## Jurnal')
  expect(teks).not.toContain('Rahasia karangan')
  expect(teks).not.toContain('Suasana hati')
})

test('rentang membatasi rincian dan totalnya', () => {
  const transaksi = [
    tunai('2026-10-31', -1_000, 'makan'),
    tunai('2026-11-01', -20_000, 'makan'),
    tunai('2027-01-02', -300_000, 'belanja'),
    tunai('2027-01-03', -9_000_000, 'pindah'),
    tunai('2027-01-04', 5_000_000, null),
  ]
  const bulan = buat({ transaksi, budget: 1_000_000 }, ['keuangan'], 'bulan')
  expect(bulan).toContain('Total keluar: Rp300.000')
  expect(bulan).toContain('| Januari 2027 | 300.000 | 5.000.000 | 700.000 |')
  expect(bulan).not.toContain('2026-11-01')
  expect(buat({ transaksi }, ['keuangan'], 'tiga')).toContain('Total keluar: Rp320.000')
  expect(buat({ transaksi }, ['keuangan'])).toContain('Total keluar: Rp321.000')
})

test('tulisan pemilik tidak merusak tabel, dan nomor panjang disamarkan', () => {
  const teks = buat({
    jurnal: [{ tanggal: '2027-01-19', teks: 'Satu | dua\n\ntiga', suasana: 3 }],
    transaksi: [tunai('2027-01-02', -5_000, 'makan', 'DompetB 080000001234')],
  })
  expect(teks).toContain('| 2027-01-19 (Sel) | Baik | Satu \\| dua<br>tiga |')
  expect(teks).toContain('DompetB …1234')
  expect(teks).not.toContain('080000001234')
  // Tiap baris dalam satu tabel punya jumlah kolom yang sama.
  for (const blok of teks.trim().split('\n\n').filter((b) => b.startsWith('|'))) {
    expect(new Set(blok.split('\n').map((b) => b.split(/(?<!\\)\|/).length)).size).toBe(1)
  }
})

test('hari tanpa catatan makan dihitung belum tercapai, sejak catatan pertama', () => {
  const m = { waktu: 'siang' as const, makanan: 'x', nama: 'Uji', satuan: 'porsi', protein: 50, porsi: 2 }
  const makan = [
    { ...m, id: 'a', tanggal: '2027-01-11' },
    { ...m, id: 'b', tanggal: '2027-01-12', porsi: 1 },
  ]
  const teks = buat({ makan, targetProtein: 100 }, ['olahraga'], 'bulan')
  expect(teks).toContain('Target protein tercapai: 1 dari 10 hari')
  expect(teks).toContain('Rata-rata protein: 75 gram per hari, dari 2 hari yang dicatat')
})

test('kebiasaan dan weekly review memakai hitungan yang sama dengan aplikasi', () => {
  const teks = buat({
    kebiasaan: [
      {
        id: 'k',
        nama: 'Jalan',
        jadwal: [{ sejak: '2027-01-18', hari: [0, 1, 2, 3, 4, 5, 6] }],
        centang: ['2027-01-18'],
      },
    ],
    refleksi: [{ minggu: '2027-01-11', baik: 'Rutin', ubah: '', fokus: 'Tidur' }],
  })
  expect(teks).toContain('| Jalan | Setiap hari | - | 1 hari | 3 hari | 33% | 0 hari |')
  expect(teks).toContain('| 2027-01-19 (Sel) | tidak |')
  expect(teks).toContain('| 2027-01-20 (Rab) | belum |')
  expect(teks).toMatch(/18 Jan – 24 Jan 2027 \(masih berjalan\) \| - \| 33% /)
  expect(teks).toContain('| 11 Jan – 17 Jan 2027 | Rutin | - | Tidur |')
})

test('judul di dalam catatan bahan tidak menjadi judul file', () => {
  const bahan = {
    id: '1',
    jenis: 'buku' as const,
    judul: 'Karangan',
    penulis: [],
    tahun: '',
    terbitan: '',
    volume: '',
    nomor: '',
    halaman: '',
    sumber: '',
    file: '',
    label: [],
    poin: '',
    ringkasan: '# Bab\n\nIsi',
    status: 'belum' as const,
    ditambahkan: '2027-01-05',
  }
  expect(buat({ bahan: [bahan] }, ['perpustakaan'])).toContain('> # Bab\n>\n> Isi')
})

test('tanpa data, tiap bagian tetap punya keterangan', () => {
  const teks = buat({})
  for (const b of BAGIAN_EKSPOR) expect(teks).toContain(`## ${b.nama}`)
  expect(teks).not.toMatch(/undefined|NaN|null/)
})

test('selalu ada lima contoh pertanyaan yang cocok dengan pilihan', () => {
  for (const b of SEMUA) expect(new Set(contohPertanyaan([b])).size).toBe(5)
  expect(contohPertanyaan(SEMUA)).toHaveLength(5)
  expect(contohPertanyaan(['keuangan']).join()).not.toMatch(/jurnal|suasana/)
})

test('pengingat backup muncul setelah lebih dari 7 hari', () => {
  const sejak = new Date(2027, 0, 1, 23).toISOString()
  expect(hariTanpaBackup(sejak, '2027-01-08')).toBeNull()
  expect(hariTanpaBackup(sejak, '2027-01-09')).toBe(8)
})
