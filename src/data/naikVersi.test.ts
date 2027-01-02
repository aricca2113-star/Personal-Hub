import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, NAMA_DB } from './db'

// Bentuk data persis seperti di Tahap 2. Isinya karangan.
const TAHAP_2 = {
  pengaturan: [{ kunci: 'budgetBulanan', nilai: 4_000_000 }],
  transaksi: [
    { id: 'tunai:1', sumber: 'tunai', tanggal: '2026-12-30', nama: 'Bakso', jumlah: -20_000, kategori: 'uji' },
  ],
  kategori: [{ id: 'uji', nama: 'Uji', urutan: 1, budget: 500_000 }],
  aturan: [{ id: 'keluar|nama|warung', arah: 'keluar', jenis: 'nama', kata: 'warung', kategori: 'uji' }],
}
const KOSONG = { target: [], kebiasaan: [], jurnal: [] }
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
  expect((await buatBackup()).data).toEqual({ ...TAHAP_2, ...KOSONG })
})

test('backup Tahap 2 tetap bisa dipulihkan', async () => {
  await (await bukaDb()).clear('transaksi')
  await pulihkanBackup(bacaFileBackup(berkas(2, TAHAP_2)))
  expect((await buatBackup()).data).toEqual({ ...TAHAP_2, ...KOSONG })
})

test('backup Tahap 1 tetap bisa dipulihkan', async () => {
  await pulihkanBackup(bacaFileBackup(berkas(1, { pengaturan: TAHAP_2.pengaturan })))
  const { data } = await buatBackup()
  expect(data).toMatchObject({ pengaturan: TAHAP_2.pengaturan, transaksi: [], ...KOSONG })
  expect(data.kategori).toHaveLength(10)
})
