import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export interface Pengaturan {
  kunci: 'budgetBulanan' | 'targetProtein'
  nilai: number
}

interface Skema extends DBSchema {
  pengaturan: { key: string; value: Pengaturan }
}

export const NAMA_DB = 'personal-hub'

// Naikkan angka ini setiap kali menambah tempat penyimpanan baru, lalu tambahkan
// langkahnya di `upgrade`. Jangan mengubah langkah lama: data pemilik bergantung padanya.
export const VERSI_DATA = 1

let koneksi: Promise<IDBPDatabase<Skema>> | undefined

export function bukaDb() {
  koneksi ??= openDB<Skema>(NAMA_DB, VERSI_DATA, {
    upgrade(db, versiLama) {
      if (versiLama < 1) db.createObjectStore('pengaturan', { keyPath: 'kunci' })
    },
    // Tab lain memakai versi lebih baru: lepaskan koneksi supaya pembaruan data tidak macet.
    blocking(_lama, _baru, event) {
      ;(event.target as IDBDatabase).close()
      koneksi = undefined
    },
    terminated() {
      koneksi = undefined
    },
  }).catch((e) => {
    koneksi = undefined
    throw e
  })
  return koneksi
}

const pendengar = new Set<() => void>()

/** Dipanggil setiap kali data berubah, supaya tampilan ikut diperbarui. */
export function dengarkanPerubahan(fn: () => void) {
  pendengar.add(fn)
  return () => {
    pendengar.delete(fn)
  }
}

export function kabariPerubahan() {
  pendengar.forEach((fn) => fn())
}

export async function bacaPengaturan(kunci: Pengaturan['kunci']) {
  return (await (await bukaDb()).get('pengaturan', kunci))?.nilai
}

export async function simpanPengaturan(kunci: Pengaturan['kunci'], nilai: number | undefined) {
  const db = await bukaDb()
  if (nilai === undefined) await db.delete('pengaturan', kunci)
  else await db.put('pengaturan', { kunci, nilai })
  kabariPerubahan()
}
