import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, namaFileBackup, pulihkanBackup } from './backup'
import { bacaPengaturan, simpanPengaturan } from './db'

beforeEach(async () => {
  await simpanPengaturan('budgetBulanan', 3_000_000)
  await simpanPengaturan('targetProtein', undefined)
})

test('backup lalu restore mengembalikan data persis seperti semula', async () => {
  const teks = JSON.stringify(await buatBackup())
  await simpanPengaturan('budgetBulanan', 1)
  await simpanPengaturan('targetProtein', 99)
  await pulihkanBackup(bacaFileBackup(teks))
  expect(await bacaPengaturan('budgetBulanan')).toBe(3_000_000)
  expect(await bacaPengaturan('targetProtein')).toBeUndefined()
})

test('file yang rusak atau bukan backup ditolak', async () => {
  const b = await buatBackup()
  for (const teks of [
    'halo',
    'null',
    '{}',
    '[]',
    JSON.stringify({ ...b, data: null }),
    JSON.stringify({ ...b, data: { pengaturan: 'x' } }),
    JSON.stringify({ ...b, dibuat: 'kapan-kapan' }),
  ]) {
    expect(() => bacaFileBackup(teks)).toThrow(/backup/)
  }
  expect(() => bacaFileBackup(JSON.stringify({ ...b, versiData: 999 }))).toThrow(/lebih baru/)
})

test('restore yang gagal di tengah tidak menghapus data lama', async () => {
  const b = await buatBackup()
  b.data.pengaturan = [{ kunci: 'targetProtein', nilai: 5 }, { tanpaKunci: true }]
  await expect(pulihkanBackup(b)).rejects.toThrow(/tidak diubah/)
  expect(await bacaPengaturan('budgetBulanan')).toBe(3_000_000)
  expect(await bacaPengaturan('targetProtein')).toBeUndefined()
})

test('nama file backup memuat tanggal dan jam', () => {
  expect(namaFileBackup(new Date(2027, 0, 5, 7, 9))).toBe('personal-hub-backup-2027-01-05-0709.json')
})
