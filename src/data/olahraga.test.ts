import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, type IsianLatihan, type JenisLatihan, type Sesi } from './db'
import { catatMakan, hapusMakanan, rataProtein, salinMakan, simpanMakanan, totalProtein, urutMakanan } from './makan'
import {
  angkaTerakhir,
  aturJadwal,
  awalMinggu,
  belumDisimpan,
  bukaLagi,
  gantiJenis,
  geserLatihan,
  hapusLatihan,
  hapusSesi,
  jenisPada,
  latihanBerriwayat,
  NamaDipakai,
  selesaikanSesi,
  sesiPerMinggu,
  simpanBerjalan,
  simpanLatihan,
  susunIsian,
  titikBeban,
} from './olahraga'

// Semua isi di sini karangan. 2027-01-04 jatuh pada hari Senin.
const semula = buatBackup()
const semua = async <N extends 'sesi' | 'hariLatihan' | 'makan' | 'makanan' | 'jadwalLatihan'>(n: N) =>
  (await bukaDb()).getAll(n)
const program = async (jenis: JenisLatihan) => (await (await bukaDb()).get('program', jenis))!.latihan
const isian = (id: string, beban: number | null, repetisi: number, selesai = true): IsianLatihan => ({
  id,
  nama: id,
  set: 3,
  beban,
  repetisi,
  selesai,
})

beforeEach(async () => pulihkanBackup(await semula))

test('jadwal awal, diubah, dan diganti manual untuk satu hari', async () => {
  const senin = '2027-01-04'
  const jadwal = await semua('jadwalLatihan')
  expect(['04', '05', '06', '07', '08', '09', '10'].map((t) => jenisPada(`2027-01-${t}`, jadwal))).toEqual([
    'push',
    'pull',
    'leg',
    'off',
    'push',
    'pull',
    'off',
  ])
  await aturJadwal(1, 'leg')
  expect(jenisPada(senin, await semua('jadwalLatihan'))).toBe('leg')
  await gantiJenis(senin, 'off')
  expect(jenisPada(senin, await semua('jadwalLatihan'), (await semua('hariLatihan'))[0])).toBe('off')
})

test('isian terisi dari sesi terakhir, lalu dari program', async () => {
  await simpanLatihan('push', { id: 'bench-press', nama: 'Bench press', set: 4, repetisi: 6, beban: 30 })
  const push = await program('push')
  expect(susunIsian(push, [], [], '')[0]).toMatchObject({ set: 4, repetisi: 6, beban: 30, selesai: false })
  await selesaikanSesi('2027-01-04', 'push', [isian('bench-press', 40, 8)])
  await selesaikanSesi('2027-01-08', 'push', [isian('bench-press', 42.5, 7), isian('lateral-raise', 5, 15, false)])
  const sesi = await semua('sesi')
  expect(sesi[1].latihan).toHaveLength(1)
  expect(angkaTerakhir(sesi, 'bench-press')).toMatchObject({ beban: 42.5, repetisi: 7, tanggal: '2027-01-08' })
  expect(susunIsian(push, [], sesi, '2027-01-11|push')[0]).toMatchObject({ beban: 42.5, repetisi: 7 })
  // Saat sesi yang sama dibuka lagi, pembandingnya sesi sebelumnya.
  expect(angkaTerakhir(sesi, 'bench-press', '2027-01-08|push')?.beban).toBe(40)
})

test('latihan yang sedang berjalan bertahan dan tidak tercampur antar jenis', async () => {
  await Promise.all([
    simpanBerjalan('2027-01-04', 'push', [isian('bench-press', 41, 9)]),
    simpanBerjalan('2027-01-04', 'pull', [isian('lat-pulldown', 30, 10)]),
    gantiJenis('2027-01-04', 'pull'),
  ])
  const [h] = await semua('hariLatihan')
  expect(h.jenis).toBe('pull')
  expect(susunIsian(await program('push'), h.berjalan.push!, [], '')[0]).toMatchObject({ beban: 41, selesai: true })
  expect(belumDisimpan([h], '2027-01-04')).toEqual([])
  expect(belumDisimpan([h], '2027-01-05').map((b) => b.jenis)).toEqual(['push', 'pull'])
  await selesaikanSesi('2027-01-04', 'push', h.berjalan.push!)
  expect(belumDisimpan(await semua('hariLatihan'), '2027-01-05').map((b) => b.jenis)).toEqual(['pull'])
  await expect(selesaikanSesi('2027-01-04', 'leg', [isian('squat', 1, 1, false)])).rejects.toThrow()
})

test('sesi bisa dibuka lagi tanpa menggandakan, dan dihapus sampai bersih', async () => {
  await simpanBerjalan('2027-01-04', 'push', [isian('bench-press', 40, 8)])
  await selesaikanSesi('2027-01-04', 'push', [isian('bench-press', 40, 8)])
  await bukaLagi((await semua('sesi'))[0])
  const isi = (await semua('hariLatihan'))[0].berjalan.push!
  await selesaikanSesi('2027-01-04', 'push', [...isi, isian('lateral-raise', 5, 15)])
  expect(await semua('sesi')).toHaveLength(1)
  await bukaLagi((await semua('sesi'))[0])
  await hapusSesi((await semua('sesi'))[0])
  expect(await semua('sesi')).toEqual([])
  expect((await semua('hariLatihan'))[0].berjalan.push).toBeUndefined()
})

test('daftar latihan: tambah, ubah, urutkan, hapus', async () => {
  await simpanLatihan('push', { nama: 'Dips', set: 3, repetisi: 10, beban: null })
  expect((await program('push')).at(-1)?.nama).toBe('Dips')
  await geserLatihan('push', 'bench-press', -1)
  await geserLatihan('push', 'bench-press', 1)
  expect((await program('push')).map((l) => l.id).slice(0, 2)).toEqual(['overhead-press', 'bench-press'])
  const baru = { nama: 'bench PRESS', set: 3, repetisi: 10, beban: null }
  await expect(simpanLatihan('push', baru)).rejects.toThrow(NamaDipakai)
  await hapusLatihan('push', 'bench-press')
  expect(await program('push')).toHaveLength(5)
})

test('latihan yang dihapus lalu ditambah lagi menyambung riwayatnya', async () => {
  await selesaikanSesi('2027-01-04', 'push', [{ ...isian('bench-press', 40, 8), nama: 'Bench press' }])
  await hapusLatihan('push', 'bench-press')
  // Yang sudah dicentang hari itu tetap terlihat walau latihannya dihapus dari program.
  expect(susunIsian(await program('push'), [isian('bench-press', 40, 8)], [], '').at(-1)?.id).toBe('bench-press')
  await simpanLatihan('push', { nama: 'Bench Press', set: 3, repetisi: 10, beban: null })
  expect((await program('push')).at(-1)?.id).toBe('bench-press')
})

test('kemajuan: titik beban, nama terbaru, dan sesi per minggu', async () => {
  const s = (tanggal: string, jenis: JenisLatihan, beban: number | null): Sesi => ({
    id: `${tanggal}|${jenis}`,
    tanggal,
    jenis,
    latihan: [{ id: 'bench-press', nama: 'Nama lama', set: 3, repetisi: 8, beban }],
  })
  const sesi = [s('2026-12-28', 'push', 40), s('2027-01-03', 'push', null), s('2027-01-04', 'pull', 42.5), s('2027-01-04', 'push', 41)]
  expect(titikBeban(sesi, 'bench-press').map((t) => t.beban)).toEqual([40, 42.5])
  expect(latihanBerriwayat(sesi, [{ jenis: 'push', latihan: await program('push') }])).toEqual([
    { id: 'bench-press', nama: 'Bench press' },
  ])
  expect(awalMinggu('2027-01-03')).toBe('2026-12-28')
  expect(sesiPerMinggu(sesi, '2027-01-10', 3).map((m) => m.sesi)).toEqual([0, 2, 2])
})

test('protein dihitung dari porsi, dan catatan lama tidak berubah saat makanan diubah', async () => {
  const telur = (await semua('makanan')).find((m) => m.id === 'telur-rebus')!
  expect(telur.perkiraan).toBe(true)
  await catatMakan('2027-01-04', 'sarapan', telur, 2)
  const diubah = await simpanMakanan({ ...telur, protein: 7 })
  expect(diubah.perkiraan).toBe(false)
  await catatMakan('2027-01-04', 'siang', diubah, 0.5)
  await catatMakan('2027-01-06', 'siang', diubah, 1)
  await hapusMakanan(telur.id)
  const isi = await semua('makan')
  expect(totalProtein(isi.filter((m) => m.tanggal === '2027-01-04'))).toBe(15.5)
  expect(rataProtein(isi)).toEqual({ hari: 2, rata: 11.25 })
  expect(rataProtein([])).toEqual({ hari: 0, rata: 0 })
  await expect(simpanMakanan({ nama: 'nasi putih', satuan: 'piring', protein: 5 })).rejects.toThrow()
  const nasi = (await semua('makanan')).find((m) => m.id === 'nasi-putih')!
  expect((await simpanMakanan({ ...nasi, nama: 'Nasi' })).perkiraan).toBe(true)
})

test('salin dari kemarin hanya mengisi waktu makan yang kosong', async () => {
  const [a, b] = await semua('makanan')
  await catatMakan('2027-01-03', 'sarapan', a, 1)
  await catatMakan('2027-01-03', 'siang', b, 2)
  await catatMakan('2027-01-03', 'siang', a, 1)
  await catatMakan('2027-01-04', 'sarapan', b, 1)
  const pada = async (tanggal: string, waktu: string) =>
    (await semua('makan')).filter((m) => m.tanggal === tanggal && m.waktu === waktu).map((m) => [m.makanan, m.porsi])
  await salinMakan('2027-01-03', '2027-01-04', ['sarapan', 'siang'])
  await salinMakan('2027-01-03', '2027-01-04', ['sarapan', 'siang'])
  expect(await pada('2027-01-04', 'sarapan')).toEqual([[b.id, 1]])
  expect(await pada('2027-01-04', 'siang')).toEqual(await pada('2027-01-03', 'siang'))
  await catatMakan('2027-01-04', 'malam', b, 1)
  expect(urutMakanan(await semua('makanan'), await semua('makan'))[0].id).toBe(b.id)
})

test('backup dan restore mencakup semua data olahraga', async () => {
  const [a] = await semua('makanan')
  await catatMakan('2027-01-04', 'malam', a, 1.5)
  await simpanMakanan({ nama: 'Makanan karangan', satuan: 'porsi', protein: 9 })
  await aturJadwal(0, 'leg')
  await simpanBerjalan('2027-01-04', 'leg', [isian('squat', 50, 5)])
  await selesaikanSesi('2027-01-04', 'push', [isian('bench-press', 40, 8)])
  await hapusLatihan('pull', 'face-pull')
  const sebelum = JSON.stringify(await buatBackup())
  await pulihkanBackup(await semula)
  expect(await semua('sesi')).toEqual([])
  await pulihkanBackup(bacaFileBackup(sebelum))
  expect(JSON.parse(JSON.stringify((await buatBackup()).data))).toEqual(JSON.parse(sebelum).data)
})
