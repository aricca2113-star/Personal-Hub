import { bukaDb, kabariPerubahan, type Refleksi } from './db'

export const ISI_REFLEKSI: { kunci: 'baik' | 'ubah' | 'fokus'; nama: string }[] = [
  { kunci: 'baik', nama: 'Apa yang berjalan baik' },
  { kunci: 'ubah', nama: 'Apa yang mau diubah' },
  { kunci: 'fokus', nama: 'Fokus minggu depan' },
]

export const refleksiKosong = (minggu: string): Refleksi => ({ minggu, baik: '', ubah: '', fokus: '' })
export const samaRefleksi = (a: Refleksi, b: Refleksi) => ISI_REFLEKSI.every(({ kunci }) => a[kunci] === b[kunci])

/** Refleksi yang dikosongkan seluruhnya dihapus. Drafnya ikut dihapus. */
export async function simpanRefleksi(isi: Refleksi) {
  const rapi = { minggu: isi.minggu, baik: isi.baik.trim(), ubah: isi.ubah.trim(), fokus: isi.fokus.trim() }
  const tx = (await bukaDb()).transaction(['refleksi', 'drafRefleksi'], 'readwrite')
  if (samaRefleksi(rapi, refleksiKosong(isi.minggu))) tx.objectStore('refleksi').delete(isi.minggu)
  else tx.objectStore('refleksi').put(rapi)
  tx.objectStore('drafRefleksi').delete(isi.minggu)
  await tx.done
  kabariPerubahan()
}

/** Dipanggil setiap ketikan. Isi yang sama dengan yang tersimpan bukan draf lagi. */
export async function simpanDrafRefleksi(isi: Refleksi) {
  const tx = (await bukaDb()).transaction(['refleksi', 'drafRefleksi'], 'readwrite')
  const asli = (await tx.objectStore('refleksi').get(isi.minggu)) ?? refleksiKosong(isi.minggu)
  if (samaRefleksi(isi, asli)) tx.objectStore('drafRefleksi').delete(isi.minggu)
  else tx.objectStore('drafRefleksi').put(isi)
  await tx.done
}

export async function buangDrafRefleksi(minggu: string) {
  await (await bukaDb()).delete('drafRefleksi', minggu)
  kabariPerubahan()
}
