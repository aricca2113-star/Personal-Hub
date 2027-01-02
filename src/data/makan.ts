import { bukaDb, kabariPerubahan, type Makan, type Makanan, type WaktuMakan } from './db'
import { idBaru } from './target'

export const WAKTU_MAKAN: { waktu: WaktuMakan; nama: string }[] = [
  { waktu: 'sarapan', nama: 'Sarapan' },
  { waktu: 'siang', nama: 'Siang' },
  { waktu: 'malam', nama: 'Malam' },
  { waktu: 'tambahan', nama: 'Tambahan' },
]

export const totalProtein = (isi: Makan[]) => isi.reduce((n, m) => n + m.protein * m.porsi, 0)

/** Hari yang tidak dicatat tidak ikut dihitung, supaya rata-ratanya tidak turun karena lupa. */
export function rataProtein(isi: Makan[]) {
  const hari = new Set(isi.map((m) => m.tanggal)).size
  return { hari, rata: hari ? totalProtein(isi) / hari : 0 }
}

/** Yang sering dipakai akhir-akhir ini di atas, sisanya urut abjad. */
export function urutMakanan(makanan: Makanan[], terpakai: Makan[]) {
  const kali = new Map<string, number>()
  for (const m of terpakai) kali.set(m.makanan, (kali.get(m.makanan) ?? 0) + 1)
  return [...makanan].sort(
    (a, b) => (kali.get(b.id) ?? 0) - (kali.get(a.id) ?? 0) || a.nama.localeCompare(b.nama, 'id'),
  )
}

export async function catatMakan(tanggal: string, waktu: WaktuMakan, m: Makanan, porsi: number) {
  const { id: makanan, nama, satuan, protein } = m
  await (await bukaDb()).add('makan', { id: idBaru(), tanggal, waktu, makanan, nama, satuan, protein, porsi })
  kabariPerubahan()
}

export async function ubahPorsi(m: Makan, porsi: number) {
  await (await bukaDb()).put('makan', { ...m, porsi })
  kabariPerubahan()
}

export async function hapusMakan(id: string) {
  await (await bukaDb()).delete('makan', id)
  kabariPerubahan()
}

/** Hanya mengisi waktu makan yang masih kosong, jadi tidak pernah menggandakan catatan. */
export async function salinMakan(dari: string, ke: string, waktu: WaktuMakan[]) {
  const tx = (await bukaDb()).transaction('makan', 'readwrite')
  const perTanggal = tx.store.index('tanggal')
  const terisi = new Set((await perTanggal.getAll(ke)).map((m) => m.waktu))
  const salinan = (await perTanggal.getAll(dari)).filter((m) => waktu.includes(m.waktu) && !terisi.has(m.waktu))
  // Nomor urut di id menjaga urutan aslinya.
  salinan.forEach((m, i) => tx.store.add({ ...m, id: `${Date.now()}-${1000 + i}`, tanggal: ke }))
  await tx.done
  kabariPerubahan()
}

export class MakananSudahAda extends Error {}

/** Mengubah angka protein bawaan menghapus tanda "perkiraan". */
export async function simpanMakanan(isi: Pick<Makanan, 'nama' | 'satuan' | 'protein'> & { id?: string }) {
  const tx = (await bukaDb()).transaction('makanan', 'readwrite')
  const semua = await tx.store.getAll()
  if (semua.some((m) => m.id !== isi.id && m.nama.toLowerCase() === isi.nama.toLowerCase())) {
    throw new MakananSudahAda()
  }
  const lama = semua.find((m) => m.id === isi.id)
  const sama = lama?.protein === isi.protein && lama.satuan === isi.satuan
  const baru: Makanan = { ...isi, id: isi.id ?? idBaru(), perkiraan: !!lama?.perkiraan && sama }
  await tx.store.put(baru)
  await tx.done
  kabariPerubahan()
  return baru
}

/** Catatan makan yang sudah ada tidak berubah. */
export async function hapusMakanan(id: string) {
  await (await bukaDb()).delete('makanan', id)
  kabariPerubahan()
}
