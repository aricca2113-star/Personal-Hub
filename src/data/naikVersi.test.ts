import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, NAMA_DB } from './db'
import { JADWAL_AWAL, MAKANAN_AWAL, PROGRAM_AWAL } from './olahragaAwal'

// Bentuk data persis seperti di Tahap 2. Isinya karangan.
const TAHAP_2 = {
  pengaturan: [{ kunci: 'budgetBulanan', nilai: 4_000_000 }],
  transaksi: [
    { id: 'tunai:1', sumber: 'tunai', tanggal: '2026-12-30', nama: 'Bakso', jumlah: -20_000, kategori: 'uji' },
  ],
  kategori: [{ id: 'uji', nama: 'Uji', urutan: 1, budget: 500_000 }],
  aturan: [{ id: 'keluar|nama|warung', arah: 'keluar', jenis: 'nama', kata: 'warung', kategori: 'uji' }],
}
const TAHAP_3 = {
  ...TAHAP_2,
  target: [],
  kebiasaan: [{ id: 'k', nama: 'Jalan', jadwal: [{ sejak: '2027-01-01', hari: [1] }], centang: [] }],
  jurnal: [{ tanggal: '2027-01-01', teks: 'Karangan', suasana: 3 }],
}
const KOSONG = { target: [], kebiasaan: [], jurnal: [] }
const urut = (isi: object[], kunci: string) =>
  [...isi].sort((a, b) => ((a as never)[kunci] < (b as never)[kunci] ? -1 : 1))
const OLAHRAGA_AWAL = {
  program: urut(PROGRAM_AWAL, 'jenis'),
  jadwalLatihan: urut(JADWAL_AWAL, 'hari'),
  makanan: urut(MAKANAN_AWAL, 'id'),
  drafJurnal: [],
  hariLatihan: [],
  sesi: [],
  makan: [],
}
const REVIEW_KOSONG = { riwayatTarget: [], refleksi: [], drafRefleksi: [] }
const PUSTAKA_KOSONG = { bahan: [], drafBahan: [], ...REVIEW_KOSONG }
const TAHAP_4 = {
  ...TAHAP_3,
  ...OLAHRAGA_AWAL,
  makan: [
    { id: 'm', tanggal: '2027-01-01', waktu: 'siang', makanan: 'x', nama: 'Uji', satuan: 'porsi', protein: 9, porsi: 1 },
  ],
}
const TAHAP_5 = {
  ...TAHAP_4,
  bahan: [],
  drafBahan: [],
  target: [
    { id: 't', judul: 'Uji', catatan: '', jenis: 'angka', tahap: [], kini: 3, sasaran: 12, satuan: 'x', langkah: 1 },
  ],
}
const berkas = (versiData: number, data: object) =>
  JSON.stringify({ aplikasi: 'personal-hub', format: 1, versiData, dibuat: '2027-01-01T00:00:00.000Z', data })

test('data Tahap 2 di perangkat tetap utuh setelah aplikasi diperbarui', async () => {
  const lama = await openDB(NAMA_DB, 2, {
    upgrade(db) {
      db.createObjectStore('pengaturan', { keyPath: 'kunci' })
      db.createObjectStore('transaksi', { keyPath: 'id' }).createIndex('tanggal', 'tanggal')
      db.createObjectStore('kategori', { keyPath: 'id' })
      db.createObjectStore('aturan', { keyPath: 'id' })
    },
  })
  for (const [n, isi] of Object.entries(TAHAP_2)) for (const baris of isi) await lama.put(n, baris)
  lama.close()
  expect((await buatBackup()).data).toEqual({ ...TAHAP_2, ...KOSONG, ...OLAHRAGA_AWAL, ...PUSTAKA_KOSONG })
})

test('backup Tahap 2 tetap bisa dipulihkan', async () => {
  await (await bukaDb()).clear('transaksi')
  await pulihkanBackup(bacaFileBackup(berkas(2, TAHAP_2)))
  expect((await buatBackup()).data).toEqual({ ...TAHAP_2, ...KOSONG, ...OLAHRAGA_AWAL, ...PUSTAKA_KOSONG })
})

test('backup Tahap 3 tetap bisa dipulihkan dan mendapat isi awal olahraga', async () => {
  await (await bukaDb()).clear('program')
  await pulihkanBackup(bacaFileBackup(berkas(3, TAHAP_3)))
  expect((await buatBackup()).data).toEqual({ ...TAHAP_3, ...OLAHRAGA_AWAL, ...PUSTAKA_KOSONG })
})

test('backup Tahap 4 tetap bisa dipulihkan', async () => {
  await pulihkanBackup(bacaFileBackup(berkas(4, TAHAP_4)))
  expect((await buatBackup()).data).toEqual({ ...TAHAP_4, ...PUSTAKA_KOSONG })
})

test('backup Tahap 5 tetap bisa dipulihkan, riwayat target mulai dari tanggal backup', async () => {
  await pulihkanBackup(bacaFileBackup(berkas(5, TAHAP_5)))
  const keadaan = { jenis: 'angka', nilai: 3, total: 12 }
  expect((await buatBackup()).data).toEqual({
    ...TAHAP_5,
    ...REVIEW_KOSONG,
    riwayatTarget: [{ id: '2027-01-01|t', tanggal: '2027-01-01', target: 't', awal: keadaan, akhir: keadaan }],
  })
})

test('backup Tahap 1 tetap bisa dipulihkan', async () => {
  await pulihkanBackup(bacaFileBackup(berkas(1, { pengaturan: TAHAP_2.pengaturan })))
  const { data } = await buatBackup()
  expect(data).toMatchObject({ pengaturan: TAHAP_2.pengaturan, transaksi: [], ...KOSONG })
  expect(data.kategori).toHaveLength(10)
})
