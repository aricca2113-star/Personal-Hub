import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, type Kebiasaan, type Target } from './db'
import { buangDraf, cariJurnal, cuplikan, kotakKalender, simpanDraf, simpanJurnal } from './jurnal'
import {
  centangKebiasaan,
  centangTahap,
  hapusTarget,
  hitungBeruntun,
  persentase,
  simpanKebiasaan,
  simpanTarget,
  tambahAngka,
  tujuhHari,
} from './target'

// Semua isi di sini karangan. 2027-01-04 jatuh pada hari Senin.
const SETIAP_HARI = [0, 1, 2, 3, 4, 5, 6]
const KERJA = [1, 2, 3, 4, 5]
const DASAR: Target = {
  id: 'a',
  judul: 'Baca buku',
  catatan: '',
  jenis: 'angka',
  tahap: [],
  kini: 2,
  sasaran: 24,
  satuan: 'buku',
  langkah: 1,
}
const kebiasaan = (hari: number[], centang: string[], sejak = '2027-01-01'): Kebiasaan => ({
  id: 'k',
  nama: 'Jalan pagi',
  jadwal: [{ sejak, hari }],
  centang,
})
const ambil = async (id: string) => (await (await bukaDb()).get('kebiasaan', id))!

beforeEach(async () => {
  const db = await bukaDb()
  for (const n of ['target', 'kebiasaan', 'jurnal', 'drafJurnal'] as const) await db.clear(n)
})

test('persentase dari angka dan dari tahap', () => {
  expect(persentase(DASAR)).toBe(8)
  expect(persentase({ ...DASAR, kini: 30 })).toBe(100)
  expect(persentase({ ...DASAR, kini: 199, sasaran: 200 })).toBe(99)
  const tahap = [true, false, false].map((selesai, i) => ({ id: `${i}`, nama: `Tahap ${i}`, selesai }))
  expect(persentase({ ...DASAR, jenis: 'tahap', tahap })).toBe(33)
  expect(persentase({ ...DASAR, jenis: 'tahap' })).toBe(0)
})

test('tambah cepat dan centang tahap yang beruntun cepat tidak saling menimpa', async () => {
  await simpanTarget({ ...DASAR, tahap: [{ id: 'x', nama: 'X', selesai: false }, { id: 'y', nama: 'Y', selesai: false }] })
  await Promise.all([tambahAngka('a', 1), tambahAngka('a', 1), centangTahap('a', 'x', true), centangTahap('a', 'y', true)])
  const t = (await (await bukaDb()).get('target', 'a'))!
  expect(t.kini).toBe(4)
  expect(t.tahap.every((x) => x.selesai)).toBe(true)
  await tambahAngka('a', -10)
  expect((await (await bukaDb()).get('target', 'a'))!.kini).toBe(0)
})

test('hitungan beruntun: hari ini belum memutus, hari terlewat memutus', () => {
  const k = kebiasaan(SETIAP_HARI, ['2027-01-01', '2027-01-03', '2027-01-04', '2027-01-05'])
  expect(hitungBeruntun(k, '2027-01-05')).toBe(3)
  expect(hitungBeruntun(k, '2027-01-06')).toBe(3)
  expect(hitungBeruntun(k, '2027-01-07')).toBe(0)
  expect(hitungBeruntun(kebiasaan(SETIAP_HARI, []), '2027-01-05')).toBe(0)
})

test('hari yang tidak berlaku tidak memutus hitungan', () => {
  const k = kebiasaan(KERJA, ['2027-01-07', '2027-01-08', '2027-01-11'], '2027-01-07')
  expect(hitungBeruntun(k, '2027-01-10')).toBe(2)
  expect(hitungBeruntun(k, '2027-01-11')).toBe(3)
})

test('mengubah hari berlaku tidak mengubah penilaian hari-hari sebelumnya', async () => {
  await simpanKebiasaan({ nama: 'Jalan pagi', hari: KERJA }, '2027-01-07', 'k')
  for (const t of ['2027-01-07', '2027-01-08', '2027-01-11']) await centangKebiasaan('k', t, true)
  await simpanKebiasaan({ nama: 'Jalan pagi', hari: SETIAP_HARI }, '2027-01-11', 'k')
  const k = await ambil('k')
  expect(k.jadwal).toHaveLength(2)
  expect(hitungBeruntun(k, '2027-01-11')).toBe(3)
  // Mengganti nama saja tidak menambah riwayat jadwal.
  await simpanKebiasaan({ nama: 'Jalan sore', hari: SETIAP_HARI }, '2027-01-12', 'k')
  expect((await ambil('k')).jadwal).toHaveLength(2)
  expect((await ambil('k')).centang).toHaveLength(3)
})

test('centang susulan menyambung hitungan beruntun, juga untuk hari sebelum kebiasaan dibuat', async () => {
  await simpanKebiasaan({ nama: 'Jalan pagi', hari: SETIAP_HARI }, '2027-01-04', 'k')
  for (const t of ['2027-01-04', '2027-01-06', '2027-01-07']) await centangKebiasaan('k', t, true)
  expect(hitungBeruntun(await ambil('k'), '2027-01-07')).toBe(2)
  await centangKebiasaan('k', '2027-01-05', true)
  expect(hitungBeruntun(await ambil('k'), '2027-01-07')).toBe(4)
  await centangKebiasaan('k', '2027-01-03', true)
  expect(hitungBeruntun(await ambil('k'), '2027-01-07')).toBe(5)
  expect(tujuhHari(await ambil('k'), '2027-01-07').map((h) => h.keadaan).slice(0, 3)).toEqual(['kosong', 'kosong', 'selesai'])
  await centangKebiasaan('k', '2027-01-06', false)
  expect(hitungBeruntun(await ambil('k'), '2027-01-07')).toBe(1)
})

test('draf jurnal tersimpan, hilang setelah disimpan, dan bisa dibuang', async () => {
  const draf = async () => (await bukaDb()).getAll('drafJurnal')
  const j = { tanggal: '2027-01-04', teks: 'Belum selesai ', suasana: null }
  await simpanDraf(j)
  expect(await draf()).toEqual([j])
  await simpanJurnal(j)
  expect(await draf()).toEqual([])
  await simpanDraf({ ...j, teks: 'Ditambah' })
  expect(await draf()).toHaveLength(1)
  // Dikembalikan persis ke isi tersimpan: bukan draf lagi.
  await simpanDraf({ ...j, teks: 'Belum selesai' })
  expect(await draf()).toEqual([])
  await simpanDraf({ ...j, teks: 'Lain' })
  await buangDraf(j.tanggal)
  expect(await draf()).toEqual([])
  expect((await (await bukaDb()).get('jurnal', j.tanggal))?.teks).toBe('Belum selesai')
})

test('ringkasan tujuh hari', () => {
  const k = kebiasaan(KERJA, ['2027-01-07', '2027-01-11'], '2027-01-07')
  expect(tujuhHari(k, '2027-01-12').map((h) => h.keadaan)).toEqual([
    'kosong',
    'selesai',
    'terlewat',
    'libur',
    'libur',
    'selesai',
    'menunggu',
  ])
})

test('centang bisa dibatalkan, dan menghapus target tidak menghapus kebiasaan', async () => {
  await simpanTarget(DASAR)
  await simpanKebiasaan({ nama: 'Baca', hari: SETIAP_HARI, target: 'a' }, '2027-01-04', 'k')
  await centangKebiasaan('k', '2027-01-04', true)
  await centangKebiasaan('k', '2027-01-04', true)
  expect((await ambil('k')).centang).toEqual(['2027-01-04'])
  await centangKebiasaan('k', '2027-01-04', false)
  expect((await ambil('k')).centang).toEqual([])
  await hapusTarget('a')
  expect((await ambil('k')).target).toBeUndefined()
  expect(await (await bukaDb()).count('target')).toBe(0)
})

test('jurnal: satu catatan per hari, bisa diubah, dikosongkan, dan dicari', async () => {
  const semua = async () => (await bukaDb()).getAll('jurnal')
  await simpanJurnal({ tanggal: '2027-01-04', teks: ' Rapat panjang, pulang malam ', suasana: 2 })
  await simpanJurnal({ tanggal: '2027-01-05', teks: 'Malam ini makan bersama', suasana: 4 })
  await simpanJurnal({ tanggal: '2027-01-04', teks: 'Rapat singkat, pulang malam', suasana: 3 })
  expect(await semua()).toHaveLength(2)
  expect(cariJurnal(await semua(), 'MALAM').map((j) => j.tanggal)).toEqual(['2027-01-05', '2027-01-04'])
  expect(cariJurnal(await semua(), 'malam rapat').map((j) => j.tanggal)).toEqual(['2027-01-04'])
  expect(cariJurnal(await semua(), '  ')).toEqual([])
  await simpanJurnal({ tanggal: '2027-01-04', teks: ' ', suasana: null })
  expect(await semua()).toHaveLength(1)
})

test('cuplikan selalu memuat kata yang dicari', () => {
  const teks = `${'kata pembuka '.repeat(30)}tujuan ${'penutup '.repeat(40)}`
  expect(cuplikan(teks, 'tujuan')).toMatch(/^….*tujuan.*…$/)
  expect(cuplikan(`${'x'.repeat(300)}tujuan`, 'tujuan')).toContain('tujuan')
  expect(cuplikan('pendek', 'pen')).toBe('pendek')
})

test('kalender mulai Senin dan panjang bulannya benar', () => {
  const januari = kotakKalender('2027-01')
  expect(januari.indexOf('2027-01-01')).toBe(4)
  expect(januari.at(-1)).toBe('2027-01-31')
  expect(kotakKalender('2028-02').at(-1)).toBe('2028-02-29')
})

test('backup dan restore mencakup target, kebiasaan, dan jurnal', async () => {
  await simpanTarget({ ...DASAR, tenggat: '2027-12-31' })
  await simpanKebiasaan({ nama: 'Baca', hari: KERJA, target: 'a' }, '2027-01-04', 'k')
  await centangKebiasaan('k', '2027-01-04', true)
  await simpanJurnal({ tanggal: '2027-01-04', teks: 'Karangan', suasana: 4 })
  const sebelum = await buatBackup()
  await hapusTarget('a')
  await centangKebiasaan('k', '2027-01-04', false)
  await simpanJurnal({ tanggal: '2027-01-04', teks: 'Lain', suasana: 1 })
  await pulihkanBackup(bacaFileBackup(JSON.stringify(sebelum)))
  expect((await buatBackup()).data).toEqual(JSON.parse(JSON.stringify(sebelum.data)))
})
