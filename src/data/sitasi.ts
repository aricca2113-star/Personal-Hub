import type { Bahan, BahasaSitasi, Penulis } from './db'
import { alamatTautan, ISIAN } from './pustaka'

/** Sitasi APA edisi 7. Sebagian teksnya harus miring, jadi hasilnya berupa potongan. */
export interface Potongan {
  teks: string
  miring?: boolean
}

/** Hanya kata-kata ini yang mengikuti pilihan bahasa di Pengaturan. */
const ISTILAH: Record<BahasaSitasi, { dan: string; dkk: string; tanpaTahun: string }> = {
  inggris: { dan: '&', dkk: 'et al.', tanpaTahun: 'n.d.' },
  indonesia: { dan: 'dan', dkk: 'dkk.', tanpaTahun: 't.t.' },
}

const AKHIRAN = /^(jr|sr|ii|iii|iv)\.?$/i
const PARTIKEL = /^(van|von|der|den|de|da|di|la|le|du|dos|del|ter|ten|bin|binti|ibn|al|el)$/

const inisial = (depan: string) =>
  depan
    .split(/[\s.]+/)
    .map((kata) =>
      kata
        .split('-')
        .map((k) => /\p{L}/u.exec(k)?.[0].toUpperCase())
        .filter(Boolean)
        .map((h) => `${h}.`)
        .join('-'),
    )
    .filter(Boolean)
    .join(' ')

/** "Budi Santoso" dan "Santoso, Budi" dibaca sama: kata terakhir, atau kata sebelum koma, adalah nama belakang. */
function uraiNama(p: Penulis) {
  const nama = p.nama.trim().replace(/\s+/g, ' ')
  if (p.lembaga) return { belakang: nama, depan: '', akhiran: '' }
  const bagian = nama.split(',').map((b) => b.trim()).filter(Boolean)
  const akhiran = bagian.length > 1 && AKHIRAN.test(bagian.at(-1)!) ? bagian.pop()! : ''
  if (bagian.length > 1) return { belakang: bagian[0], depan: bagian.slice(1).join(' '), akhiran }
  const kata = (bagian[0] ?? '').split(' ')
  const ekor = !akhiran && kata.length > 2 && AKHIRAN.test(kata.at(-1)!) ? kata.pop()! : akhiran
  let belakang = kata.pop()!
  while (kata.length > 1 && PARTIKEL.test(kata.at(-1)!)) belakang = `${kata.pop()} ${belakang}`
  return { belakang, depan: kata.join(' '), akhiran: ekor }
}

/** Nama penulis seperti tampil di daftar pustaka, misalnya "Santoso, B." */
export function namaPustaka(p: Penulis) {
  const { belakang, depan, akhiran } = uraiNama(p)
  return [belakang, inisial(depan), akhiran].filter(Boolean).join(', ')
}

function gabungPenulis(penulis: Penulis[], dan: string) {
  const nama = penulis.map(namaPustaka)
  if (nama.length > 20) return `${nama.slice(0, 19).join(', ')}, . . . ${nama.at(-1)}`
  if (nama.length < 2) return nama.join('')
  const sambung = nama.length === 2 && penulis[0].lembaga ? ` ${dan} ` : `, ${dan} `
  return nama.slice(0, -1).join(', ') + sambung + nama.at(-1)
}

const bertitik = (teks: string) => (/[.?!]$/.test(teks) ? teks : `${teks}.`)
const tanpaAwalan = {
  volume: (t: string) => t.replace(/^(vol(ume)?|jilid)\b\.?\s*/i, ''),
  nomor: (t: string) => t.replace(/^(no|nomor)\b\.?\s*/i, ''),
  halaman: (t: string) => t.replace(/^(hlm|hal|halaman|pp?)\b\.?\s*/i, '').replace(/\s*[-–—]+\s*/g, '–'),
}

/** Isian yang memang dipakai oleh jenis bahan ini. */
function isian(b: Bahan) {
  const { terbitan, rinci } = ISIAN[b.jenis]
  const ambil = (n: keyof typeof tanpaAwalan) => (rinci.includes(n) ? tanpaAwalan[n](b[n].trim()) : '')
  return {
    penulis: b.penulis.filter((p) => p.nama.trim()),
    terbitan: terbitan ? b.terbitan.trim() : '',
    volume: ambil('volume'),
    nomor: ambil('nomor'),
    halaman: ambil('halaman'),
  }
}

const halamanPp = (h: string) => `${h.includes('–') || h.includes(',') ? 'pp.' : 'p.'} ${h}`

function keteranganJudul(b: Bahan) {
  const { volume, nomor, halaman } = isian(b)
  if (b.jenis === 'catatan') return ' [Unpublished notes]'
  if (b.jenis === 'laporan') {
    if (!nomor) return ''
    return /\p{L}{3,}.*\bno\b/iu.test(nomor) ? ` (${nomor})` : ` (Report No. ${nomor})`
  }
  const isi = [
    volume && `Vol. ${volume}`,
    b.jenis === 'lainnya' && nomor && `No. ${nomor}`,
    b.jenis === 'lainnya' && halaman && halamanPp(halaman),
  ].filter(Boolean)
  return isi.length ? ` (${isi.join(', ')})` : ''
}

function bagianJudul(b: Bahan): Potongan[] {
  const judul = b.judul.trim()
  if (b.jenis === 'jurnal') return [{ teks: bertitik(judul) }]
  const ket = keteranganJudul(b)
  return ket ? [{ teks: judul, miring: true }, { teks: `${ket}.` }] : [{ teks: bertitik(judul), miring: true }]
}

function bagianTerbitan(b: Bahan): Potongan[] {
  const { penulis, terbitan, volume, nomor, halaman } = isian(b)
  if (b.jenis !== 'jurnal') {
    // APA: penerbit yang sama dengan penulisnya tidak diulang.
    const sama = penulis.length === 1 && penulis[0].nama.trim().toLowerCase() === terbitan.toLowerCase()
    return terbitan && !sama ? [{ teks: bertitik(terbitan) }] : []
  }
  const bagian: Potongan[][] = []
  if (terbitan) bagian.push([{ teks: terbitan, miring: true }])
  if (volume || nomor) {
    bagian.push([
      ...(volume ? [{ teks: volume, miring: true }] : []),
      ...(nomor ? [{ teks: `(${nomor})` }] : []),
    ])
  }
  if (halaman) bagian.push([{ teks: /^e\d+$/i.test(halaman) ? `Article ${halaman}` : halaman }])
  if (!bagian.length) return []
  return [...bagian.flatMap((p, i) => (i ? [{ teks: ', ' }, ...p] : p)), { teks: '.' }]
}

/** Entri daftar pustaka. Data yang kosong dilewati mengikuti aturan APA. */
export function daftarPustaka(b: Bahan, bahasa: BahasaSitasi = 'inggris'): Potongan[] {
  const { dan, tanpaTahun } = ISTILAH[bahasa]
  const { penulis } = isian(b)
  const tahun = { teks: `(${b.tahun || tanpaTahun}).` }
  const url = alamatTautan(b.sumber)
  const bagian = [
    ...(penulis.length
      ? [[{ teks: bertitik(gabungPenulis(penulis, dan)) }], [tahun], bagianJudul(b)]
      : [bagianJudul(b), [tahun]]),
    bagianTerbitan(b),
    url ? [{ teks: url }] : [],
  ].filter((p) => p.length)
  return bagian.flatMap((p, i) => (i ? [{ teks: ' ' }, ...p] : p))
}

const KATA_SAMBUNG = /^(dan|di|ke|dari|yang|untuk|pada|dengan|atau|and|or|of|the|a|an|in|on|for|to|with)$/i

/** Tanpa penulis, APA memakai beberapa kata pertama judul. */
function judulSingkat(judul: string) {
  const pokok = judul.trim().split(/[:?!]\s/)[0].replace(/[.?!:]$/, '')
  const kata = pokok.split(/\s+/)
  if (kata.length <= 5) return pokok
  const awal = kata.slice(0, 4)
  while (awal.length > 1 && KATA_SAMBUNG.test(awal.at(-1)!)) awal.pop()
  return awal.join(' ').replace(/[,;]$/, '')
}

/** Sitasi dalam teks, misalnya "(Santoso & Wijaya, 2024)". */
export function sitasiTeks(b: Bahan, bahasa: BahasaSitasi = 'inggris'): Potongan[] {
  const { dan, dkk, tanpaTahun } = ISTILAH[bahasa]
  const nama = isian(b).penulis.map((p) => uraiNama(p).belakang)
  const tahun = b.tahun || tanpaTahun
  if (nama.length) {
    const siapa = nama.length > 2 ? `${nama[0]} ${dkk}` : nama.join(` ${dan} `)
    return [{ teks: `(${siapa}, ${tahun})` }]
  }
  const judul = judulSingkat(b.judul)
  if (b.jenis === 'jurnal') return [{ teks: `(“${judul},” ${tahun})` }]
  return [{ teks: '(' }, { teks: judul, miring: true }, { teks: `, ${tahun})` }]
}

/** Nama data yang masih kosong dan biasanya ada di sitasi jenis ini. */
export function dataKurang(b: Bahan): string[] {
  const { penulis, terbitan, volume, nomor, halaman } = isian(b)
  const jurnal = b.jenis === 'jurnal'
  // Laporan dan situs milik lembaga biasanya diterbitkan oleh lembaga itu sendiri.
  const terbitSendiri = (b.jenis === 'laporan' || b.jenis === 'situs') && penulis.some((p) => p.lembaga)
  const kurang = [
    !penulis.length && 'penulis',
    !b.tahun && 'tahun',
    ISIAN[b.jenis].terbitan && !terbitan && !terbitSendiri && ISIAN[b.jenis].terbitan!.toLowerCase(),
    jurnal && !volume && 'volume',
    jurnal && !nomor && 'nomor',
    jurnal && !halaman && 'halaman',
    (jurnal || b.jenis === 'situs') && !alamatTautan(b.sumber) && 'URL atau DOI',
  ]
  return kurang.filter((k): k is string => !!k)
}

export const teksPolos = (p: Potongan[]) => p.map((x) => x.teks).join('')

/** Dipakai saat menyalin, supaya huruf miring ikut terbawa ke Word atau Google Docs. */
export const teksHtml = (p: Potongan[]) =>
  p
    .map(({ teks, miring }) => {
      const aman = teks.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return miring ? `<i>${aman}</i>` : aman
    })
    .join('')
