import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { bacaFileBackup, buatBackup, pulihkanBackup } from './backup'
import { bukaDb, type Bahan } from './db'
import {
  alamatTautan,
  bahanCepat,
  bahanKosong,
  gantiLabel,
  hapusBahan,
  hapusLabel,
  saringBahan,
  semuaLabel,
  simpanBahan,
  simpanDrafBahan,
  tambahLabel,
  ubahStatus,
} from './pustaka'
import { daftarPustaka, dataKurang, namaPustaka, sitasiTeks, teksHtml, teksPolos } from './sitasi'

// Semua judul, nama, dan alamat di sini karangan.
const orang = (...nama: string[]) => nama.map((n) => ({ nama: n, lembaga: false }))
const lembaga = (nama: string) => [{ nama, lembaga: true }]
const bahan = (isi: Partial<Bahan>): Bahan => ({ ...bahanKosong(), judul: 'Judul karangan', ...isi })
const pustaka = (isi: Partial<Bahan>) => teksPolos(daftarPustaka(bahan(isi)))
const dalamTeks = (isi: Partial<Bahan>) => teksPolos(sitasiTeks(bahan(isi)))

const semua = async () => (await bukaDb()).getAll('bahan')
const ambil = async (id: string) => (await (await bukaDb()).get('bahan', id))!

beforeEach(async () => {
  const db = await bukaDb()
  await db.clear('bahan')
  await db.clear('drafBahan')
})

const JURNAL: Partial<Bahan> = {
  jenis: 'jurnal',
  judul: 'Kebiasaan kecil di kota tiruan',
  penulis: orang('Budi Contoh', 'Wijaya, Sari Ayu'),
  tahun: '2024',
  terbitan: 'Jurnal Karangan',
  volume: '12',
  nomor: '3',
  halaman: '45-67',
  sumber: 'doi:10.1234/uji.5',
}

test('sitasi jurnal lengkap, dengan huruf miring', () => {
  expect(teksHtml(daftarPustaka(bahan(JURNAL)))).toBe(
    'Contoh, B., &amp; Wijaya, S. A. (2024). Kebiasaan kecil di kota tiruan. <i>Jurnal Karangan</i>, <i>12</i>(3), 45–67. https://doi.org/10.1234/uji.5',
  )
  expect(dalamTeks(JURNAL)).toBe('(Contoh & Wijaya, 2024)')
  expect(dataKurang(bahan(JURNAL))).toEqual([])
})

test('sitasi mengikuti jenis sumber', () => {
  const dasar = { penulis: orang('Budi Contoh'), tahun: '2020', terbitan: 'Penerbit Tiruan' }
  expect(teksHtml(daftarPustaka(bahan({ ...dasar, jenis: 'buku', volume: 'Vol. 2', halaman: '10-12' })))).toBe(
    'Contoh, B. (2020). <i>Judul karangan</i> (Vol. 2). Penerbit Tiruan.',
  )
  expect(pustaka({ ...dasar, jenis: 'laporan', nomor: 'No. 7' })).toBe(
    'Contoh, B. (2020). Judul karangan (Report No. 7). Penerbit Tiruan.',
  )
  expect(pustaka({ ...dasar, jenis: 'laporan', nomor: 'Working Paper No. 7' })).toContain('(Working Paper No. 7).')
  expect(pustaka({ ...dasar, jenis: 'situs', terbitan: 'Situs Tiruan', volume: '9', sumber: 'contoh.test/a' })).toBe(
    'Contoh, B. (2020). Judul karangan. Situs Tiruan. https://contoh.test/a',
  )
  expect(pustaka({ ...dasar, jenis: 'catatan' })).toBe('Contoh, B. (2020). Judul karangan [Unpublished notes].')
  expect(pustaka({ ...dasar, jenis: 'lainnya', volume: '1', nomor: '2', halaman: '3-4' })).toBe(
    'Contoh, B. (2020). Judul karangan (Vol. 1, No. 2, pp. 3–4). Penerbit Tiruan.',
  )
})

test('lembaga tidak dibalik, dan tidak diulang sebagai penerbit', () => {
  const isi = { jenis: 'laporan', penulis: lembaga('Badan Uji Tiruan'), tahun: '2021' } as const
  expect(pustaka({ ...isi, terbitan: 'badan uji tiruan' })).toBe('Badan Uji Tiruan. (2021). Judul karangan.')
  expect(dalamTeks(isi)).toBe('(Badan Uji Tiruan, 2021)')
  expect(dataKurang(bahan(isi))).toEqual([])
})

test('nama penulis dibaca dari berbagai tulisan', () => {
  const nama = (n: string) => namaPustaka({ nama: n, lembaga: false })
  expect(nama('Sukacontoh')).toBe('Sukacontoh')
  expect(nama('  Budi   Agus Contoh ')).toBe('Contoh, B. A.')
  expect(nama('Contoh, B.A.')).toBe('Contoh, B. A.')
  expect(nama('Jean-Luc van der Uji')).toBe('van der Uji, J.-L.')
  expect(nama('Tono Uji Coba Jr.')).toBe('Coba, T. U., Jr.')
  expect(nama('Coba, Tono, Jr.')).toBe('Coba, T., Jr.')
  expect(nama('budi contoh')).toBe('contoh, B.')
})

test('banyak penulis: et al. sejak tiga, dan disingkat setelah dua puluh', () => {
  const n = (jumlah: number) => orang(...Array.from({ length: jumlah }, (_, i) => `A Uji${i + 1}`))
  expect(dalamTeks({ penulis: n(3), tahun: '2024' })).toBe('(Uji1 et al., 2024)')
  expect(pustaka({ penulis: n(3), tahun: '2024' })).toContain('Uji1, A., Uji2, A., & Uji3, A. (2024)')
  expect(pustaka({ penulis: n(20), tahun: '2024' })).toContain('Uji19, A., & Uji20, A. (2024)')
  const banyak = pustaka({ penulis: n(21), tahun: '2024' })
  expect(banyak).toContain('Uji19, A., . . . Uji21, A. (2024)')
  expect(banyak).not.toContain('Uji20')
})

test('data kosong tetap menghasilkan sitasi wajar dan disebutkan', () => {
  const isi: Partial<Bahan> = { jenis: 'jurnal', judul: 'Mengapa kota tiruan ramai dan padat sekali?' }
  expect(pustaka(isi)).toBe('Mengapa kota tiruan ramai dan padat sekali? (n.d.).')
  expect(dalamTeks(isi)).toBe('(“Mengapa kota tiruan ramai,” n.d.)')
  expect(dataKurang(bahan(isi))).toEqual([
    'penulis',
    'tahun',
    'nama jurnal',
    'volume',
    'nomor',
    'halaman',
    'URL atau DOI',
  ])
  expect(teksHtml(sitasiTeks(bahan({ jenis: 'buku', tahun: '2020' })))).toBe('(<i>Judul karangan</i>, 2020)')
  expect(pustaka({ ...JURNAL, volume: '', nomor: '', halaman: 'e123' })).toContain('Jurnal Karangan, Article e123.')
  expect(teksHtml(daftarPustaka(bahan({ jenis: 'buku', judul: '<b>&' })))).toContain('<i>&lt;b&gt;&amp;.</i>')
})

test('link dan DOI dikenali, yang tidak aman ditolak', () => {
  for (const d of ['10.1234/ab(c)', 'DOI: 10.1234/ab(c)', 'http://dx.doi.org/10.1234/ab(c)', 'doi.org/10.1234/ab(c)']) {
    expect(alamatTautan(d)).toBe('https://doi.org/10.1234/ab(c)')
  }
  expect(alamatTautan(' www.contoh.test/a?b=1 ')).toBe('https://www.contoh.test/a?b=1')
  for (const t of ['', 'halo', 'dua kata.com', 'javascript:alert(1)', 'https://', 'file:///a.pdf']) {
    expect(alamatTautan(t)).toBeNull()
  }
})

test('tambah cepat menaruh link di tempat yang cocok', () => {
  expect(bahanCepat('A', '10.1234/a')).toMatchObject({ jenis: 'jurnal', sumber: 'https://doi.org/10.1234/a' })
  expect(bahanCepat('A', 'contoh.test')).toMatchObject({ jenis: 'situs', sumber: 'https://contoh.test', file: '' })
  const drive = 'https://drive.google.com/file/d/karangan/view'
  expect(bahanCepat('A', drive)).toMatchObject({ jenis: 'lainnya', sumber: '', file: drive })
  expect(bahanCepat('A', '')).toMatchObject({ jenis: 'lainnya', sumber: '' })
})

test('tanggal ditambahkan tetap, tanggal selesai mengikuti status', async () => {
  const id = await simpanBahan(bahan({ penulis: orang(' Budi ', ' ') }), '2027-01-04')
  expect(await ambil(id)).toMatchObject({ ditambahkan: '2027-01-04', penulis: orang('Budi'), status: 'belum' })
  await simpanBahan({ ...(await ambil(id)), status: 'selesai', selesaiDibaca: '2027-01-05' }, '2027-01-09')
  expect(await ambil(id)).toMatchObject({ ditambahkan: '2027-01-04', selesaiDibaca: '2027-01-05' })
  await ubahStatus(id, 'selesai', '2027-01-09')
  expect((await ambil(id)).selesaiDibaca).toBe('2027-01-05')
  await ubahStatus(id, 'sedang', '2027-01-09')
  expect(await ambil(id)).not.toHaveProperty('selesaiDibaca')
  await ubahStatus(id, 'selesai', '2027-01-10')
  expect((await ambil(id)).selesaiDibaca).toBe('2027-01-10')
  await hapusBahan(id)
  expect(await semua()).toEqual([])
})

test('pencarian dan saringan', () => {
  const a = bahan({ judul: 'Kota', penulis: orang('Budi Contoh'), label: ['Ekonomi'], status: 'selesai' })
  const b = bahan({ judul: 'Desa', poin: 'harga beras', ringkasan: 'panen tiruan', label: ['Ekonomi', 'Pangan'] })
  const cari = (s: object) => saringBahan([a, b], { cari: '', label: '', status: '', ...s })
  expect(cari({})).toEqual([a, b])
  for (const kata of ['desa', 'BERAS', 'panen', 'pangan', 'desa panen']) expect(cari({ cari: kata })).toEqual([b])
  expect(cari({ cari: 'contoh' })).toEqual([a])
  expect(cari({ cari: 'contoh', label: 'Pangan' })).toEqual([])
  expect(cari({ label: 'Ekonomi', status: 'selesai' })).toEqual([a])
})

test('label: dibuat saat mengisi, diganti nama, dan dihapus, termasuk di draf', async () => {
  expect(tambahLabel(['Kota'], ' kota ', ['Kota'])).toEqual(['Kota'])
  expect(tambahLabel([], 'PANGAN', ['Pangan'])).toEqual(['Pangan'])
  expect(tambahLabel([], ' Label  baru ', [])).toEqual(['Label baru'])
  const id = await simpanBahan(bahan({ label: ['Kota', 'Pangan'] }), '2027-01-04')
  await simpanDrafBahan({ ...(await ambil(id)), poin: 'draf' })
  await gantiLabel('Kota', 'Perkotaan')
  expect(semuaLabel(await semua())).toEqual(['Pangan', 'Perkotaan'])
  await hapusLabel('Pangan')
  expect((await ambil(id)).label).toEqual(['Perkotaan'])
  expect(await (await bukaDb()).get('drafBahan', id)).toMatchObject({ label: ['Perkotaan'], poin: 'draf' })
})

test('backup dan restore mencakup bahan dan draf', async () => {
  await simpanBahan(bahan({ ...JURNAL, label: ['Kota'], poin: 'a\nb', ringkasan: 'x'.repeat(50_000) }), '2027-01-04')
  await simpanDrafBahan(bahan({ judul: 'Draf' }))
  const sebelum = await buatBackup()
  const db = await bukaDb()
  await db.clear('bahan')
  await db.clear('drafBahan')
  await pulihkanBackup(bacaFileBackup(JSON.stringify(sebelum)))
  expect((await buatBackup()).data).toEqual(sebelum.data)
  expect(await semua()).toHaveLength(1)
})

test('bahasa sitasi Indonesia hanya mengganti &, et al., dan n.d.', () => {
  const b = (isi: Partial<Bahan>) => bahan({ ...JURNAL, ...isi })
  expect(teksPolos(daftarPustaka(b({ tahun: '' }), 'indonesia'))).toBe(
    teksPolos(daftarPustaka(b({ tahun: '' }))).replace('&', 'dan').replace('n.d.', 't.t.'),
  )
  expect(teksPolos(daftarPustaka(b({}), 'indonesia'))).toMatch(/^Contoh, B\., dan Wijaya, S\. A\. \(2024\)/)
  expect(teksPolos(sitasiTeks(b({}), 'indonesia'))).toBe('(Contoh dan Wijaya, 2024)')
  expect(teksPolos(sitasiTeks(b({ penulis: orang('A Satu', 'B Dua', 'C Tiga'), tahun: '' }), 'indonesia'))).toBe(
    '(Satu dkk., t.t.)',
  )
})
