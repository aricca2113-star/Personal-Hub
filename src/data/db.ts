import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { KATEGORI_BAWAAN } from './kategori'

export interface Pengaturan {
  kunci: 'budgetBulanan' | 'targetProtein'
  nilai: number
}

export interface Transaksi {
  /** Nomor transaksi dari bank, supaya file yang di-upload ulang tidak menggandakan data. */
  id: string
  sumber: 'jago' | 'tunai'
  /** Format 2026-12-31. */
  tanggal: string
  jam?: string
  nama: string
  /** Dalam rupiah: negatif = uang keluar, positif = uang masuk. */
  jumlah: number
  /** `null` = uang masuk biasa. */
  kategori: string | null
  rincian?: string
  catatan?: string
  kantong?: string
  rekening?: string
  antarKantong?: boolean
  milikSendiri?: boolean
}

export interface Kategori {
  id: string
  nama: string
  urutan: number
  budget?: number
}

/** Koreksi kategori yang diingat untuk transaksi serupa. */
export interface Aturan {
  id: string
  arah: 'masuk' | 'keluar'
  jenis: 'nama' | 'rekening' | 'kantong'
  kata: string
  kategori: string | null
}

interface Skema extends DBSchema {
  pengaturan: { key: string; value: Pengaturan }
  transaksi: { key: string; value: Transaksi; indexes: { tanggal: string } }
  kategori: { key: string; value: Kategori }
  aturan: { key: string; value: Aturan }
}

export const NAMA_DB = 'personal-hub'

// Naikkan angka ini setiap kali menambah tempat penyimpanan baru, lalu tambahkan
// langkahnya di `upgrade`. Jangan mengubah langkah lama: data pemilik bergantung padanya.
export const VERSI_DATA = 2

let koneksi: Promise<IDBPDatabase<Skema>> | undefined

export function bukaDb() {
  koneksi ??= openDB<Skema>(NAMA_DB, VERSI_DATA, {
    async upgrade(db, versiLama, _baru, tx) {
      if (versiLama < 1) db.createObjectStore('pengaturan', { keyPath: 'kunci' })
      if (versiLama < 2) {
        db.createObjectStore('transaksi', { keyPath: 'id' }).createIndex('tanggal', 'tanggal')
        db.createObjectStore('kategori', { keyPath: 'id' })
        db.createObjectStore('aturan', { keyPath: 'id' })
        await isiAwalKeuangan((n) => tx.objectStore(n))
      }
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

const BUDGET_AWAL = 13_500_000

interface TempatSimpan {
  get(kunci: string): Promise<unknown>
  put(baris: never): Promise<unknown>
}

/** Dipakai saat aplikasi naik ke versi data 2, dan saat memulihkan backup yang lebih lama dari itu. */
export async function isiAwalKeuangan(tempat: (nama: 'pengaturan' | 'kategori') => TempatSimpan) {
  for (const k of KATEGORI_BAWAAN) await tempat('kategori').put(k as never)
  if (!(await tempat('pengaturan').get('budgetBulanan'))) {
    await tempat('pengaturan').put({ kunci: 'budgetBulanan', nilai: BUDGET_AWAL } as never)
  }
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
