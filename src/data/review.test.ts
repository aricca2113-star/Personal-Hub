import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { geserHari } from '../format'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, type Target, type Transaksi } from './db'
import { bahanKosong } from './pustaka'
import { buangDrafRefleksi, refleksiKosong, simpanDrafRefleksi, simpanRefleksi } from './refleksi'
import { bacaDataReview, ringkasanSebaris, susunMinggu, susunReview, teksReview, type DataReview } from './review'
import { centangTahap, hapusTarget, simpanTarget, tambahAngka } from './target'

// Semua isi di sini karangan. 2027-01-04 jatuh pada hari Senin; minggu yang diuji 4 sampai 10 Januari.
const SENIN = '2027-01-04'
const hariKe = (n: number) => geserHari(SENIN, n)
const SETELAH = '2027-01-13'

const KOSONG: DataReview = {
  transaksi: [],
  kategori: [
    { id: 'makan', nama: 'Makan', urutan: 1 },
    { id: 'belanja', nama: 'Belanja', urutan: 2 },
    { id: 'tagihan', nama: 'Tagihan', urutan: 3 },
    { id: 'hiburan', nama: 'Hiburan', urutan: 4 },
    { id: 'lainnya', nama: 'Lainnya', urutan: 5 },
  ],
  kebiasaan: [],
  target: [],
  riwayatTarget: [],
  program: [],
  jadwalLatihan: [1, 3, 5].map((hari) => ({ hari, jenis: 'push' as const })),
  hariLatihan: [],
  sesi: [],
  makan: [],
  jurnal: [],
  bahan: [],
}
let nomor = 0
const keluar = (n: number, jumlah: number, kategori = 'makan', sumber: Transaksi['sumber'] = 'tunai'): Transaksi => ({
  id: `t${nomor++}`,
  sumber,
  tanggal: hariKe(n),
  nama: 'Uji',
  jumlah: -jumlah,
  kategori,
})
const bagian = (d: Partial<DataReview>, judul: string, hariIni = SETELAH, tanggal = SENIN) =>
  susunReview({ ...KOSONG, ...d }, tanggal, hariIni).bagian.find((b) => b.judul === judul)!

const TARGET: Target = {
  id: 'a',
  judul: 'Baca buku',
  catatan: '',
  jenis: 'angka',
  tahap: [],
  kini: 2,
  sasaran: 20,
  satuan: 'buku',
  langkah: 1,
}

beforeEach(async () => {
  const db = await bukaDb()
  for (const n of ['target', 'riwayatTarget', 'refleksi', 'drafRefleksi'] as const) await db.clear(n)
})

test('minggu mulai Senin sampai Minggu, juga lewat pergantian tahun', () => {
  expect(susunMinggu('2027-01-03', '2027-01-06')).toMatchObject({
    senin: '2026-12-28',
    minggu: '2027-01-03',
    akhir: '2027-01-03',
    berjalan: false,
  })
  const kini = susunMinggu('2027-01-06', '2027-01-06')
  expect(kini).toMatchObject({ senin: SENIN, akhir: '2027-01-06', berjalan: true })
  expect(kini.hari).toHaveLength(3)
  expect(susunMinggu('2027-01-10', '2027-01-10')).toMatchObject({ senin: SENIN, berjalan: true })
})

test('minggu tanpa data tetap tampil dengan keterangan, tanpa sorotan', () => {
  const r = susunReview(KOSONG, SENIN, SETELAH)
  expect(r.sorotan).toEqual([])
  expect(r.bagian).toHaveLength(6)
  expect(r.bagian.every((b) => b.kosong)).toBe(true)
  expect(ringkasanSebaris(r)).toBe('Belum ada catatan minggu ini.')
  expect(teksReview(r, refleksiKosong(SENIN))).not.toMatch(/undefined|null|NaN/)
})

test('keuangan: tanpa Pindah dana, tiga kategori terbesar, dan perbandingan', () => {
  const transaksi = [
    keluar(0, 60_000),
    keluar(1, 30_000, 'belanja'),
    keluar(2, 20_000, 'tagihan'),
    keluar(6, 10_000, 'hiburan'),
    keluar(3, 999_000, 'pindah'),
    keluar(-3, 100_000),
    keluar(7, 500_000),
  ]
  const b = bagian({ transaksi, budget: 1_000_000 }, 'Keuangan')
  expect(b.utama).toMatchObject({ nilai: 'Rp120.000', ket: 'naik 20% dari minggu sebelumnya (Rp100.000)' })
  expect(b.baris.map((x) => x.nama)).toEqual(['Makan', 'Belanja', 'Tagihan', 'Sisa budget Januari 2027'])
  // Sampai akhir minggu itu saja; -3 jatuh di 1 Januari.
  expect(b.baris[3]).toMatchObject({ nilai: 'Rp780.000', ket: 'per 10 Jan' })
  expect(b.sorotan[0]).toBe('Pengeluaran naik 20% dari minggu sebelumnya')
})

test('keuangan: minggu berjalan dibandingkan dengan hari yang sama, sisa budget untuk sebulan penuh', () => {
  const transaksi = [keluar(0, 50_000), keluar(1, 30_000), keluar(-7, 100_000), keluar(-3, 900_000)]
  const b = bagian({ transaksi, budget: 1_000_000 }, 'Keuangan', hariKe(1), hariKe(1))
  expect(b.utama!.ket).toBe('turun 20% dari Sen–Sel minggu lalu (Rp100.000)')
  expect(b.baris.at(-1)).toMatchObject({ nilai: 'Rp20.000', ket: undefined })
  expect(bagian({ transaksi: [keluar(0, 1)], budget: 1 }, 'Keuangan', hariKe(0), hariKe(0)).utama!.ket).toBe(
    'minggu sebelumnya belum ada catatan',
  )
})

test('keuangan: mutasi bank yang belum masuk tidak dianggap pengeluaran turun', () => {
  const lalu = keluar(-5, 800_000, 'belanja', 'jago')
  const b = bagian({ transaksi: [lalu, keluar(1, 20_000)] }, 'Keuangan')
  expect(b.utama!.ket).toBe('belum bisa dibandingkan; minggu sebelumnya Rp800.000')
  expect(b.sorotan[0]).toBe('Pengeluaran tercatat Rp20.000, mutasi bank belum lengkap')
  expect(b.catatan[0]).toMatch(/sampai 30 Des 2026/)
  // Dua minggu yang sama-sama tanpa mutasi bank tetap bisa dibandingkan.
  const tunai = [keluar(-20, 1, 'makan', 'jago'), keluar(-5, 40_000), keluar(1, 20_000)]
  expect(bagian({ transaksi: tunai }, 'Keuangan').utama!.ket).toMatch(/^turun 50%/)
})

test('keuangan: budget yang lewat jadi sorotan pertama', () => {
  const r = susunReview({ ...KOSONG, transaksi: [keluar(0, 300)], budget: 100 }, SENIN, SETELAH)
  expect(r.sorotan[0]).toBe('Budget Januari 2027 sudah lewat Rp200.')
})

test('kebiasaan: hanya hari berlaku dan sesudah kebiasaan dibuat, beruntun terpanjang di minggu itu', () => {
  const kebiasaan = [
    // Setiap hari, terputus di hari Minggu: beruntun 9 hari sampai Sabtu tetap terlihat.
    {
      id: 'a',
      nama: 'Jalan pagi',
      jadwal: [{ sejak: '2026-12-01', hari: [0, 1, 2, 3, 4, 5, 6] }],
      centang: Array.from({ length: 9 }, (_, i) => hariKe(i - 3)),
    },
    // Senin dan Rabu, dibuat hari Selasa: hanya Rabu yang dihitung.
    { id: 'b', nama: 'Baca', jadwal: [{ sejak: hariKe(1), hari: [1, 3] }], centang: [] },
  ]
  const b = bagian({ kebiasaan }, 'Kebiasaan')
  expect(b.utama).toMatchObject({ nilai: '75%', ket: '6 dari 8 centang' })
  expect(b.baris[0]).toMatchObject({ nilai: '9 hari', ket: 'Jalan pagi' })
  expect(bagian({ kebiasaan }, 'Kebiasaan', hariKe(1), hariKe(1)).utama!.ket).toBe('2 dari 2 centang')
  expect(bagian({ kebiasaan: [kebiasaan[1]] }, 'Kebiasaan', SETELAH, hariKe(-7)).kosong).toMatch(/Tidak ada kebiasaan/)
})

test('target: riwayat dicatat sekali per hari dan perubahan mingguan dihitung darinya', async () => {
  await simpanTarget(TARGET, hariKe(-10))
  await tambahAngka('a', 1, hariKe(-2))
  await Promise.all([tambahAngka('a', 1, hariKe(1)), tambahAngka('a', 1, hariKe(1))])
  await simpanTarget({ ...TARGET, judul: 'Baca novel', kini: 5 }, hariKe(2))
  await tambahAngka('a', 1, hariKe(8))
  const d = { ...KOSONG, ...(await bacaDataReview()), jadwalLatihan: [] }
  expect(d.riwayatTarget.map((r) => r.tanggal)).toEqual([hariKe(-10), hariKe(-2), hariKe(1), hariKe(8)])

  const b = (tanggal: string) => susunReview(d, tanggal, SETELAH).bagian.find((x) => x.judul === 'Target')!
  expect(b(SENIN).baris[0]).toMatchObject({ nilai: '25%', ket: '5 dari 20 buku, naik 2 buku di minggu itu' })
  expect(b(SENIN).sorotan).toEqual(['Target Baca novel naik 2 buku'])
  expect(b(hariKe(7)).baris[0].ket).toBe('6 dari 20 buku, naik 1 buku minggu ini')
  expect(b(hariKe(-10)).baris[0].ket).toBe('2 dari 20 buku, belum berubah sejak 25 Des')
  expect(b(hariKe(-21)).kosong).toMatch(/belum tercatat .* mulai disimpan 25 Des 2026/)

  await hapusTarget('a')
  expect(await (await bukaDb()).getAll('riwayatTarget')).toEqual([])
})

test('target: kemajuan di hari target dibuat tetap terhitung, tahap dan perubahan sasaran terbaca', async () => {
  const tahap = ['x', 'y'].map((id) => ({ id, nama: id, selesai: false }))
  await simpanTarget({ ...TARGET, jenis: 'tahap', tahap }, SENIN)
  await centangTahap('a', 'x', true, SENIN)
  const isi = async () => bagian(await bacaDataReview(), 'Target').baris[0]
  expect(await isi()).toMatchObject({ nilai: '50%', ket: '1 dari 2 tahap, naik 1 tahap sejak 4 Jan' })
  await simpanTarget({ ...TARGET, id: 'a' }, hariKe(1))
  expect((await isi()).ket).toBe('2 dari 20 buku, dari 0% jadi 10% sejak 4 Jan')
})

test('olahraga: sesi dibanding jadwal, protein, dan beban naik', () => {
  const latihan = (beban: number | null, id = 'bench') => ({ id, nama: id, set: 3, repetisi: 8, beban })
  const sesi = (n: number, ...isi: ReturnType<typeof latihan>[]) => ({
    id: `${hariKe(n)}|push`,
    tanggal: hariKe(n),
    jenis: 'push' as const,
    latihan: isi,
  })
  const makan = (n: number, protein: number) => ({
    id: `m${n}${protein}`,
    tanggal: hariKe(n),
    waktu: 'siang' as const,
    makanan: 'x',
    nama: 'Uji',
    satuan: 'porsi',
    protein,
    porsi: 2,
  })
  const d: Partial<DataReview> = {
    sesi: [
      sesi(-7, latihan(40), latihan(50, 'row')),
      sesi(0, latihan(40), latihan(45, 'row'), latihan(10, 'baru'), latihan(null, 'plank')),
      sesi(2, latihan(42.5), latihan(50, 'row'), latihan(12, 'baru')),
    ],
    // Jumat diliburkan, Selasa jadi hari latihan.
    hariLatihan: [
      { tanggal: hariKe(4), jenis: 'off', berjalan: {} },
      { tanggal: hariKe(1), jenis: 'leg', berjalan: {} },
    ],
    makan: [makan(0, 60), makan(1, 30), makan(1, 30), makan(2, 15)],
    targetProtein: 120,
  }
  const b = bagian(d, 'Olahraga')
  expect(b.utama).toMatchObject({ nilai: '2 sesi', ket: 'dari 3 yang dijadwalkan' })
  expect(b.baris).toMatchObject([
    { nilai: '90 gram', ket: 'dari 3 hari yang dicatat' },
    { nilai: '2 dari 7 hari' },
    { nama: 'Beban naik: baru', nilai: '10 jadi 12 kg' },
    { nama: 'Beban naik: bench', nilai: '40 jadi 42,5 kg' },
  ])
  expect(b.sorotan[0]).toBe('Protein tercapai 2 dari 7 hari')
  expect(bagian({ ...d, makan: [] }, 'Olahraga').catatan).toContain('Makan belum dicatat di minggu itu.')
})

test('jurnal dan perpustakaan', () => {
  const jurnal = [
    { tanggal: hariKe(-1), teks: 'lama', suasana: 1 as const },
    { tanggal: hariKe(0), teks: 'a', suasana: 3 as const },
    { tanggal: hariKe(6), teks: '', suasana: 2 as const },
    { tanggal: hariKe(2), teks: 'b', suasana: null },
  ]
  const j = bagian({ jurnal }, 'Jurnal')
  expect(j.utama).toMatchObject({ nilai: '3 catatan', ket: 'dari 7 hari' })
  expect(j.suasana!.map((s) => s.suasana)).toEqual([3, null, null, null, null, null, 2])
  expect(j.sorotan[0]).toBe('Suasana hati baik atau hebat 1 dari 2 hari yang dicatat')

  const b = { ...bahanKosong(), judul: 'Karangan' }
  const p = bagian(
    {
      bahan: [
        { ...b, id: '1', ditambahkan: hariKe(-9), status: 'selesai', selesaiDibaca: hariKe(6) },
        { ...b, id: '2', ditambahkan: hariKe(0) },
        { ...b, id: '3', ditambahkan: hariKe(7) },
      ],
    },
    'Perpustakaan',
  )
  expect(p.baris.map((x) => x.nilai)).toEqual(['1 bahan', '1 bahan'])
})

test('sorotan 3 sampai 5 kalimat, dan teks salinan memuat refleksi', () => {
  const sedikit = susunReview({ ...KOSONG, transaksi: [keluar(0, 5_000)] }, SENIN, SETELAH)
  expect(sedikit.sorotan).toHaveLength(3)
  const jurnal = [{ tanggal: SENIN, teks: 'a', suasana: 4 as const }]
  const bahan = [{ ...bahanKosong(), id: '1', judul: 'K', ditambahkan: SENIN }]
  const makan = [{ id: 'm', tanggal: SENIN, waktu: 'siang' as const, makanan: 'x', nama: 'U', satuan: 'p', protein: 9, porsi: 1 }]
  const kebiasaan = [{ id: 'k', nama: 'Jalan', jadwal: [{ sejak: SENIN, hari: [1] }], centang: [SENIN] }]
  const transaksi = [keluar(0, 5_000), keluar(0, 7_000, 'belanja')]
  const r = susunReview({ ...KOSONG, transaksi, jurnal, bahan, makan, kebiasaan, targetProtein: 5 }, SENIN, SETELAH)
  expect(r.sorotan).toHaveLength(5)
  const teks = teksReview(r, { ...refleksiKosong(SENIN), baik: 'Tidur cukup\nJalan pagi' })
  expect(teks).toMatch(/^Weekly review 4 Jan – 10 Jan 2027\n\nSorotan\n- /)
  expect(teks).toContain('Sen Hebat, Sel -')
  expect(teks).toMatch(/Refleksi\nApa yang berjalan baik:\nTidur cukup\nJalan pagi$/)
})

test('refleksi: draf otomatis, simpan, kosongkan, dan ikut backup bersama riwayat target', async () => {
  const db = await bukaDb()
  const isi = { ...refleksiKosong(SENIN), baik: 'Tidur cukup' }
  await simpanDrafRefleksi(isi)
  expect(await db.getAll('drafRefleksi')).toEqual([isi])
  await simpanRefleksi({ ...isi, fokus: ' ' })
  expect(await db.getAll('drafRefleksi')).toEqual([])
  expect(await db.get('refleksi', SENIN)).toEqual(isi)
  await simpanDrafRefleksi({ ...isi, ubah: 'x' })
  await simpanDrafRefleksi(isi)
  expect(await db.getAll('drafRefleksi')).toEqual([])
  await simpanDrafRefleksi({ ...isi, ubah: 'x' })

  await simpanTarget(TARGET, SENIN)
  const b = await buatBackup()
  await buangDrafRefleksi(SENIN)
  await simpanRefleksi(refleksiKosong(SENIN))
  await hapusTarget('a')
  expect(await db.getAll('refleksi')).toEqual([])
  await pulihkanBackup(bacaFileBackup(JSON.stringify(b)))
  expect((await buatBackup()).data).toEqual(b.data)
  expect(b.data.refleksi).toHaveLength(1)
  expect(b.data.drafRefleksi).toHaveLength(1)
  expect(b.data.riwayatTarget).toHaveLength(1)
})
