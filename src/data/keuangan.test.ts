import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bacaPdf } from './bacaPdf'
import { bacaPengaturan, bukaDb, type Transaksi } from './db'
import { bacaMutasiJago, namaSama } from './jago'
import { buatAturan, KATEGORI_BAWAAN, PINDAH, tentukanKategori } from './kategori'
import {
  hapusKategori,
  hitungSerupa,
  ringkas,
  siapkanMutasi,
  simpanCatatan,
  simpanKategori,
  simpanMutasi,
  terapkanAturan,
  ubahKategori,
} from './keuangan'
import { buatPdfTiruan, KANTONG_TIRUAN } from './laporanTiruan'

const baca = async (...a: Parameters<typeof buatPdfTiruan>) => bacaMutasiJago(await bacaPdf(buatPdfTiruan(...a)))
const semua = async () => (await bukaDb()).getAll('transaksi')
const ambil = async (id: string) => (await (await bukaDb()).get('transaksi', `jago:${id}`))!

beforeEach(async () => {
  const db = await bukaDb()
  await db.clear('transaksi')
  await db.clear('aturan')
  await db.clear('kategori')
  for (const k of KATEGORI_BAWAAN) await db.put('kategori', k)
})

test('isi awal: budget 13,5 juta dan sepuluh kategori', async () => {
  expect(await bacaPengaturan('budgetBulanan')).toBe(13_500_000)
  expect(await (await bukaDb()).count('kategori')).toBe(10)
})

test('membaca semua transaksi dari beberapa kantong dan halaman', async () => {
  const isi = await baca()
  expect(isi.periode).toBe('Oktober 2026')
  expect(isi.tidakCocok).toEqual([])
  expect(isi.transaksi).toHaveLength(KANTONG_TIRUAN.flatMap((k) => k.isi).length)
  expect(isi.transaksi[0]).toMatchObject({
    id: 'jago:A-01',
    tanggal: '2026-10-01',
    jam: '10.00',
    nama: 'PT MAJU KARANGAN',
    jumlah: 9_000_000,
    rincian: 'Transfer Masuk',
    catatan: 'GAJI OKT',
    kantong: 'Kantong Utama',
    rekening: '111122223333',
  })
  expect(isi.transaksi.find((t) => t.id === 'jago:B-05')).toMatchObject({ jumlah: -42_750.5, kantong: 'Jajan' })
})

test('ringkasan yang tidak sama dengan isi file dilaporkan', async () => {
  expect((await baca(undefined, { ringkasanSalah: true })).tidakCocok).toEqual(['Kantong Utama', 'Kosong', 'Jajan'])
})

test('file selain laporan Jago ditolak', () => {
  expect(() => bacaMutasiJago([[{ teks: 'Tagihan listrik', x: 20, y: 700, tinggi: 10 }]])).toThrow(/Bank Jago/)
  expect(() => bacaMutasiJago([])).toThrow(/Bank Jago/)
})

test('kategori otomatis dan pindah dana', async () => {
  const { baru } = await siapkanMutasi(await baca())
  const k = Object.fromEntries(baru.map((t) => [t.id.slice(5), t.kategori]))
  expect(k).toMatchObject({
    'A-01': null,
    'A-02': PINDAH,
    'A-03': PINDAH,
    'A-04': 'lainnya',
    'A-05': PINDAH,
    'A-06': PINDAH,
    'A-07': 'lainnya',
    'A-08': null,
    'B-01': PINDAH,
    'B-02': 'makan',
    'B-04': 'transport',
    'B-05': 'kesehatan',
    'B-06': 'lainnya',
    'B-20': 'belanja',
  })
  const r = ringkas(baru)
  expect(r.masuk).toBe(9_000_000.01)
  expect(r.keluar).toBe(2_500 + 300_000 + 25_000 + 30_000 + 18_500 + 42_750.5 + 10_000 + 14 * 11_000 + 91_000)
  expect(r.jumlahPindah).toBe(5)
})

test('upload ulang dan periode tumpang tindih tidak menggandakan atau menimpa koreksi', async () => {
  const sebagian = KANTONG_TIRUAN.map((k) => ({ ...k, isi: k.isi.slice(0, 3) }))
  await simpanMutasi((await siapkanMutasi(await baca(sebagian))).baru)
  expect(await semua()).toHaveLength(6)
  await ubahKategori('jago:B-02', 'hiburan')

  const penuh = await siapkanMutasi(await baca())
  expect(penuh.sudahAda).toBe(6)
  await simpanMutasi(penuh.baru)
  await simpanMutasi(penuh.baru)
  expect(await semua()).toHaveLength(28)
  expect((await ambil('B-02')).kategori).toBe('hiburan')
  expect((await siapkanMutasi(await baca())).baru).toEqual([])
})

test('koreksi diterapkan ke yang serupa dan diingat untuk upload berikutnya', async () => {
  const sebagian = KANTONG_TIRUAN.map((k) => ({ ...k, isi: k.isi.filter((t) => t.id !== 'B-03') }))
  await simpanMutasi((await siapkanMutasi(await baca(sebagian))).baru)
  const toko = await ambil('B-20')
  const aturan = buatAturan(toko, 'hiburan')
  expect(hitungSerupa(aturan, await semua(), toko.id)).toBe(13)
  await terapkanAturan(aturan)
  expect((await ambil('B-33')).kategori).toBe('hiburan')
  expect((await ambil('B-02')).kategori).toBe('makan')

  await terapkanAturan(buatAturan(await ambil('B-02'), 'belanja'))
  const { baru } = await siapkanMutasi(await baca())
  expect(baru.map((t) => [t.id, t.kategori])).toEqual([['jago:B-03', 'belanja']])
})

test('koreksi satu rekening sendiri tidak mengubah rekening sendiri yang lain', async () => {
  await simpanMutasi((await siapkanMutasi(await baca())).baru)
  await terapkanAturan(buatAturan(await ambil('A-05'), 'makan'))
  expect((await ambil('A-05')).kategori).toBe('makan')
  expect((await ambil('A-06')).kategori).toBe('makan')
  expect((await ambil('A-03')).kategori).toBe(PINDAH)
})

test('tarik tunai dianggap pindah dana', () => {
  const t = { nama: 'ATM Karangan', rincian: 'Tarik Tunai', jumlah: -100_000 }
  expect(tentukanKategori(t, [], new Set())).toBe(PINDAH)
})

test('nama pemilik dikenali walau terpotong atau beda satu huruf', () => {
  expect(namaSama('BUDI KARANGAN SANTOZO', 'BUDI KARANGAN SANTOSO')).toBe(true)
  expect(namaSama('BUDI KARANGAN SANT', 'BUDI KARANGAN SANTOSO')).toBe(true)
  expect(namaSama('BUDI KARANGAN', 'BUDI KARANGAN SANTOSO')).toBe(false)
  expect(namaSama('BUDI KARANGAN WIJAYA', 'BUDI KARANGAN SANTOSO')).toBe(false)
  expect(namaSama('', '')).toBe(false)
})

test('menghapus kategori memindahkan isinya ke Lainnya; Pindah dana tidak bisa dihapus', async () => {
  await simpanKategori({ nama: 'Kucing', budget: 200_000 })
  const kucing = (await (await bukaDb()).getAll('kategori')).find((k) => k.nama === 'Kucing')!
  await simpanCatatan({ jumlah: 50_000, kategori: kucing.id, tanggal: '2026-10-09', catatan: 'Pakan' })
  await hapusKategori(kucing.id)
  await hapusKategori(PINDAH)
  expect((await semua())[0]).toMatchObject({ kategori: 'lainnya', jumlah: -50_000, sumber: 'tunai' })
  expect(await (await bukaDb()).count('kategori')).toBe(10)
})

test('backup dan restore mencakup transaksi, kategori, dan aturan', async () => {
  await simpanMutasi((await siapkanMutasi(await baca())).baru)
  await simpanCatatan({ jumlah: 15_000, kategori: 'makan', tanggal: '2026-10-09', catatan: 'Bubur' })
  await simpanKategori({ id: 'makan', nama: 'Jajan', budget: 1_000_000 })
  await terapkanAturan(buatAturan(await ambil('B-06'), 'hiburan'))
  const sebelum = await buatBackup()
  const teks = JSON.stringify(sebelum)
  const db = await bukaDb()
  for (const n of ['transaksi', 'kategori', 'aturan'] as const) await db.clear(n)
  await pulihkanBackup(bacaFileBackup(teks))
  expect((await buatBackup()).data).toEqual(sebelum.data)
  expect(sebelum.data.transaksi).toHaveLength(29)
  expect(sebelum.data.aturan).toHaveLength(1)
})

test('backup dari Tahap 1 tetap bisa dipulihkan dan mendapat kategori bawaan', async () => {
  const b = { ...(await buatBackup()), versiData: 1, data: { pengaturan: [{ kunci: 'budgetBulanan', nilai: 5_000_000 }] } }
  await pulihkanBackup(bacaFileBackup(JSON.stringify(b)))
  expect(await bacaPengaturan('budgetBulanan')).toBe(5_000_000)
  expect(await (await bukaDb()).count('kategori')).toBe(10)
  expect(await semua()).toEqual([] as Transaksi[])
})
