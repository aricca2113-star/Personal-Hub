import { bukaDb, kabariPerubahan, type Bahan, type JenisBahan, type StatusBaca } from './db'
import { kataCari } from './jurnal'
import { idBaru } from './target'

export const JENIS_BAHAN: { id: JenisBahan; nama: string }[] = [
  { id: 'jurnal', nama: 'Jurnal' },
  { id: 'buku', nama: 'Buku' },
  { id: 'laporan', nama: 'Laporan' },
  { id: 'situs', nama: 'Situs web' },
  { id: 'catatan', nama: 'Catatan pribadi' },
  { id: 'lainnya', nama: 'Lainnya' },
]

type Terbitan = 'volume' | 'nomor' | 'halaman'
/** Isian yang ditampilkan per jenis. Isian yang disembunyikan tetap tersimpan, tetapi tidak ikut disitasi. */
export const ISIAN: Record<JenisBahan, { terbitan?: string; rinci: Terbitan[] }> = {
  jurnal: { terbitan: 'Nama jurnal', rinci: ['volume', 'nomor', 'halaman'] },
  buku: { terbitan: 'Penerbit', rinci: ['volume', 'halaman'] },
  laporan: { terbitan: 'Lembaga penerbit', rinci: ['nomor', 'halaman'] },
  situs: { terbitan: 'Nama situs', rinci: [] },
  catatan: { rinci: [] },
  lainnya: { terbitan: 'Penerbit', rinci: ['volume', 'nomor', 'halaman'] },
}

export const DRAF_BARU = 'baru'
export const bahanKosong = (): Bahan => ({
  id: DRAF_BARU,
  jenis: 'jurnal',
  judul: '',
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
  ringkasan: '',
  status: 'belum',
  ditambahkan: '',
})

const DOI = /^(?:doi:\s*|(?:https?:\/\/)?(?:dx\.|www\.)?doi\.org\/)?(10\.\d{4,9}\/\S+)$/i

/** Alamat lengkap yang aman dibuka, dari URL atau DOI dalam berbagai tulisan. `null` = tidak dikenali. */
export function alamatTautan(teks: string): string | null {
  const t = teks.trim()
  const doi = DOI.exec(t)
  if (doi) return `https://doi.org/${doi[1]}`
  const url = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+([:/?#]|$)/.test(t) ? `https://${t}` : ''
  return url && !/\s/.test(url) && URL.canParse(url) ? url : null
}

const TEMPAT_FILE = /^https?:\/\/([\w-]+\.)*(drive\.google\.com|docs\.google\.com|dropbox\.com|onedrive\.live\.com|1drv\.ms)\//i

/** Jenis dan tempat link ditebak dari bentuk link-nya; bisa diubah saat melengkapi. */
export function bahanCepat(judul: string, link: string): Bahan {
  const alamat = alamatTautan(link) ?? ''
  const dasar = { ...bahanKosong(), judul }
  if (!alamat) return { ...dasar, jenis: 'lainnya' }
  if (TEMPAT_FILE.test(alamat)) return { ...dasar, jenis: 'lainnya', file: alamat }
  return { ...dasar, jenis: alamat.startsWith('https://doi.org/') ? 'jurnal' : 'situs', sumber: alamat }
}

/** Memakai tulisan label yang sudah ada kalau hanya beda huruf besar kecil. */
export function tambahLabel(dipilih: string[], baru: string, semua: string[]) {
  const rapi = baru.trim().replace(/\s+/g, ' ')
  const sama = (l: string) => l.toLowerCase() === rapi.toLowerCase()
  if (!rapi || dipilih.some(sama)) return dipilih
  return [...dipilih, semua.find(sama) ?? rapi]
}

export const semuaLabel = (bahan: Bahan[]) =>
  [...new Set(bahan.flatMap((b) => b.label))].sort((a, b) => a.localeCompare(b, 'id'))

/** Menyimpan bahan baru (id `baru`) atau perubahan, lalu membuang drafnya. Mengembalikan id bahan. */
export async function simpanBahan(isi: Bahan, hariIni: string) {
  const tx = (await bukaDb()).transaction(['bahan', 'drafBahan'], 'readwrite')
  const tempat = tx.objectStore('bahan')
  const lama = await tempat.get(isi.id)
  const id = isi.id === DRAF_BARU ? idBaru() : isi.id
  const { selesaiDibaca, ...sisa } = isi
  const t = (s: string) => s.trim()
  tempat.put({
    ...sisa,
    id,
    judul: t(isi.judul),
    penulis: isi.penulis.map((p) => ({ ...p, nama: t(p.nama) })).filter((p) => p.nama),
    terbitan: t(isi.terbitan),
    volume: t(isi.volume),
    nomor: t(isi.nomor),
    halaman: t(isi.halaman),
    sumber: t(isi.sumber),
    file: t(isi.file),
    poin: t(isi.poin),
    ringkasan: t(isi.ringkasan),
    ditambahkan: lama?.ditambahkan ?? hariIni,
    ...(isi.status === 'selesai' && { selesaiDibaca: selesaiDibaca || hariIni }),
  })
  tx.objectStore('drafBahan').delete(isi.id)
  await tx.done
  kabariPerubahan()
  return id
}

export async function hapusBahan(id: string) {
  const tx = (await bukaDb()).transaction(['bahan', 'drafBahan'], 'readwrite')
  tx.objectStore('bahan').delete(id)
  tx.objectStore('drafBahan').delete(id)
  await tx.done
  kabariPerubahan()
}

/** Mengubah bahan yang cocok, termasuk di draf, supaya draf lama tidak mengembalikan isi sebelumnya. */
async function ubahSemua(ubah: (b: Bahan) => Bahan | undefined) {
  const tx = (await bukaDb()).transaction(['bahan', 'drafBahan'], 'readwrite')
  for (const n of ['bahan', 'drafBahan'] as const) {
    for (const b of await tx.objectStore(n).getAll()) {
      const baru = ubah(b)
      if (baru) await tx.objectStore(n).put(baru)
    }
  }
  await tx.done
  kabariPerubahan()
}

export const ubahStatus = (id: string, status: StatusBaca, hariIni: string) =>
  ubahSemua((b) => {
    if (b.id !== id || b.status === status) return
    const { selesaiDibaca: _, ...sisa } = b
    return { ...sisa, status, ...(status === 'selesai' && { selesaiDibaca: hariIni }) }
  })

export const gantiLabel = (lama: string, baru: string) =>
  ubahSemua((b) => (b.label.includes(lama) ? { ...b, label: b.label.map((l) => (l === lama ? baru : l)) } : undefined))

export const hapusLabel = (nama: string) =>
  ubahSemua((b) => (b.label.includes(nama) ? { ...b, label: b.label.filter((l) => l !== nama) } : undefined))

/** Dipanggil setiap ketikan, jadi tidak mengabari perubahan. */
export async function simpanDrafBahan(b: Bahan) {
  await (await bukaDb()).put('drafBahan', b)
}

export async function buangDrafBahan(id: string) {
  await (await bukaDb()).delete('drafBahan', id)
  kabariPerubahan()
}

export interface Saringan {
  cari: string
  label: string
  status: StatusBaca | ''
}

/** Semua kata harus ada, tetapi boleh tersebar di judul, penulis, label, poin penting, dan ringkasan. */
export function saringBahan(semua: Bahan[], s: Saringan) {
  const kata = kataCari(s.cari)
  return semua.filter((b) => {
    if ((s.label && !b.label.includes(s.label)) || (s.status && b.status !== s.status)) return false
    if (!kata.length) return true
    const isi = [b.judul, ...b.penulis.map((p) => p.nama), ...b.label, b.poin, b.ringkasan].join('\n').toLowerCase()
    return kata.every((k) => isi.includes(k))
  })
}
