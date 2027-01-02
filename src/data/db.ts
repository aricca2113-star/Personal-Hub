import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { isoTanggal } from '../format'
import { KATEGORI_BAWAAN } from './kategori'
import { catatanRiwayat } from './kemajuan'
import { JADWAL_AWAL, MAKANAN_AWAL, PROGRAM_AWAL } from './olahragaAwal'

export type BahasaSitasi = 'inggris' | 'indonesia'

interface NilaiPengaturan {
  budgetBulanan: number
  targetProtein: number
  /** Belum diisi = Inggris. */
  bahasaSitasi: BahasaSitasi
}
export type KunciPengaturan = keyof NilaiPengaturan
export type Pengaturan = { [K in KunciPengaturan]: { kunci: K; nilai: NilaiPengaturan[K] } }[KunciPengaturan]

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

export interface Tahap {
  id: string
  nama: string
  selesai: boolean
}

/** Isian kedua jenis selalu disimpan, supaya mengganti jenis tidak menghapus kemajuan. */
export interface Target {
  id: string
  judul: string
  /** Format 2026-12-31. */
  tenggat?: string
  catatan: string
  jenis: 'tahap' | 'angka'
  tahap: Tahap[]
  kini: number
  sasaran: number
  satuan: string
  /** Besarnya sekali ketuk tombol tambah cepat. */
  langkah: number
}

export interface KeadaanTarget {
  jenis: Target['jenis']
  /** Angka saat itu, atau jumlah tahap yang selesai. */
  nilai: number
  total: number
}

/** Kemajuan satu target pada satu hari; hanya ada di hari kemajuannya berubah atau mulai dicatat. */
export interface RiwayatTarget {
  /** Tanggal dan id target, jadi urut dari yang terlama. */
  id: string
  tanggal: string
  target: string
  /** Sebelum perubahan pertama di hari itu. */
  awal: KeadaanTarget
  akhir: KeadaanTarget
}

/** Hari berlaku sejak tanggal tertentu. 0 = Minggu, 6 = Sabtu. */
export interface Jadwal {
  sejak: string
  hari: number[]
}

export interface Kebiasaan {
  id: string
  nama: string
  /** Riwayat hari berlaku, urut dari yang terlama, supaya perubahan jadwal tidak mengubah hitungan lama. */
  jadwal: Jadwal[]
  /** Target terkait. */
  target?: string
  /** Tanggal-tanggal yang sudah dicentang. */
  centang: string[]
}

export type Suasana = 1 | 2 | 3 | 4

export interface Jurnal {
  /** Format 2026-12-31; satu catatan per hari. */
  tanggal: string
  teks: string
  suasana: Suasana | null
}

export type JenisLatihan = 'push' | 'pull' | 'leg'
export type JenisHari = JenisLatihan | 'off'

export interface Latihan {
  /** Riwayat dan grafik mengikuti id ini, jadi ganti nama tidak memutusnya. */
  id: string
  nama: string
  set: number
  repetisi: number
  /** Dalam kg. `null` = belum diisi atau tanpa beban. */
  beban: number | null
}

export interface Program {
  jenis: JenisLatihan
  /** Urutan di sini adalah urutan tampil. */
  latihan: Latihan[]
}

export interface JadwalLatihan {
  /** 0 = Minggu, 6 = Sabtu. */
  hari: number
  jenis: JenisHari
}

/** Latihan yang sedang dikerjakan; `repetisi` dan `beban` adalah angka sebenarnya. */
export interface IsianLatihan extends Latihan {
  selesai: boolean
}

export interface HariLatihan {
  /** Format 2026-12-31. */
  tanggal: string
  /** Hanya ada kalau jenis hari ini diganti manual. */
  jenis?: JenisHari
  /** Isian yang belum disimpan jadi sesi, supaya tidak hilang kalau aplikasi tertutup di tengah latihan. */
  berjalan: Partial<Record<JenisLatihan, IsianLatihan[]>>
}

/** Satu sesi per jenis per hari. */
export interface Sesi {
  /** Tanggal dan jenis, misalnya 2026-12-31|push, jadi urut dari yang terlama. */
  id: string
  tanggal: string
  jenis: JenisLatihan
  latihan: Latihan[]
}

export interface Makanan {
  id: string
  nama: string
  satuan: string
  /** Gram per satu satuan. */
  protein: number
  /** Angka protein bawaan yang belum diubah pemilik. */
  perkiraan: boolean
}

export type WaktuMakan = 'sarapan' | 'siang' | 'malam' | 'tambahan'

/** Nama, satuan, dan protein disalin, supaya mengubah daftar makanan tidak mengubah catatan lama. */
export interface Makan {
  id: string
  tanggal: string
  waktu: WaktuMakan
  /** Id di daftar makanan. */
  makanan: string
  nama: string
  satuan: string
  protein: number
  porsi: number
}

export type JenisBahan = 'jurnal' | 'buku' | 'laporan' | 'situs' | 'catatan' | 'lainnya'
export type StatusBaca = 'belum' | 'sedang' | 'selesai'

export interface Penulis {
  nama: string
  /** Nama lembaga ditulis utuh di sitasi, tidak dibalik seperti nama orang. */
  lembaga: boolean
}

/** Bahan di perpustakaan riset. Isian yang kosong disimpan sebagai teks kosong. */
export interface Bahan {
  /** Diawali waktu, jadi urut dari yang terlama ditambahkan. */
  id: string
  jenis: JenisBahan
  judul: string
  penulis: Penulis[]
  tahun: string
  /** Nama jurnal, penerbit, lembaga, atau nama situs, tergantung jenisnya. */
  terbitan: string
  volume: string
  nomor: string
  halaman: string
  /** URL atau DOI. */
  sumber: string
  /** Link ke file, misalnya di Google Drive. File-nya sendiri tidak disimpan. */
  file: string
  /** Nama label, tanpa tempat penyimpanan sendiri: label ada selama dipakai. */
  label: string[]
  poin: string
  ringkasan: string
  status: StatusBaca
  /** Format 2026-12-31. */
  ditambahkan: string
  /** Format 2026-12-31; hanya ada kalau statusnya selesai. */
  selesaiDibaca?: string
}

/** Refleksi weekly review, satu per minggu. */
export interface Refleksi {
  /** Tanggal hari Senin di minggu itu. */
  minggu: string
  /** Yang berjalan baik. */
  baik: string
  /** Yang mau diubah. */
  ubah: string
  /** Fokus minggu depan. */
  fokus: string
}

interface Skema extends DBSchema {
  pengaturan: { key: string; value: Pengaturan }
  transaksi: { key: string; value: Transaksi; indexes: { tanggal: string } }
  kategori: { key: string; value: Kategori }
  aturan: { key: string; value: Aturan }
  target: { key: string; value: Target }
  kebiasaan: { key: string; value: Kebiasaan }
  jurnal: { key: string; value: Jurnal }
  drafJurnal: { key: string; value: Jurnal }
  program: { key: string; value: Program }
  jadwalLatihan: { key: number; value: JadwalLatihan }
  hariLatihan: { key: string; value: HariLatihan }
  sesi: { key: string; value: Sesi }
  makanan: { key: string; value: Makanan }
  makan: { key: string; value: Makan; indexes: { tanggal: string } }
  bahan: { key: string; value: Bahan }
  /** Isian yang belum disimpan; id `baru` untuk bahan yang belum pernah disimpan. */
  drafBahan: { key: string; value: Bahan }
  riwayatTarget: { key: string; value: RiwayatTarget }
  refleksi: { key: string; value: Refleksi }
  drafRefleksi: { key: string; value: Refleksi }
}

export const NAMA_DB = 'personal-hub'

// Naikkan angka ini setiap kali menambah tempat penyimpanan baru, lalu tambahkan
// langkahnya di `upgrade`. Jangan mengubah langkah lama: data pemilik bergantung padanya.
export const VERSI_DATA = 6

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
      if (versiLama < 3) {
        db.createObjectStore('target', { keyPath: 'id' })
        db.createObjectStore('kebiasaan', { keyPath: 'id' })
        db.createObjectStore('jurnal', { keyPath: 'tanggal' })
      }
      if (versiLama < 4) {
        db.createObjectStore('drafJurnal', { keyPath: 'tanggal' })
        db.createObjectStore('program', { keyPath: 'jenis' })
        db.createObjectStore('jadwalLatihan', { keyPath: 'hari' })
        db.createObjectStore('hariLatihan', { keyPath: 'tanggal' })
        db.createObjectStore('sesi', { keyPath: 'id' })
        db.createObjectStore('makanan', { keyPath: 'id' })
        db.createObjectStore('makan', { keyPath: 'id' }).createIndex('tanggal', 'tanggal')
        await isiAwalOlahraga((n) => tx.objectStore(n))
      }
      if (versiLama < 5) {
        db.createObjectStore('bahan', { keyPath: 'id' })
        db.createObjectStore('drafBahan', { keyPath: 'id' })
      }
      if (versiLama < 6) {
        db.createObjectStore('riwayatTarget', { keyPath: 'id' })
        db.createObjectStore('refleksi', { keyPath: 'minggu' })
        db.createObjectStore('drafRefleksi', { keyPath: 'minggu' })
        await isiAwalRiwayat(
          await tx.objectStore('target').getAll(),
          (r) => tx.objectStore('riwayatTarget').put(r),
          isoTanggal(new Date()),
        )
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

/** Dipakai saat aplikasi naik ke versi data 4, dan saat memulihkan backup yang lebih lama dari itu. */
export async function isiAwalOlahraga(
  tempat: (nama: 'program' | 'jadwalLatihan' | 'makanan') => Pick<TempatSimpan, 'put'>,
) {
  for (const p of PROGRAM_AWAL) await tempat('program').put(p as never)
  for (const j of JADWAL_AWAL) await tempat('jadwalLatihan').put(j as never)
  for (const m of MAKANAN_AWAL) await tempat('makanan').put(m as never)
}

/**
 * Titik awal riwayat untuk target yang sudah ada. Dipakai saat aplikasi naik ke versi data 6, dan saat
 * memulihkan backup yang lebih lama dari itu.
 */
export async function isiAwalRiwayat(target: Target[], simpan: (r: RiwayatTarget) => Promise<unknown>, tanggal: string) {
  for (const t of target) await simpan(catatanRiwayat(t, tanggal))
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

export async function bacaPengaturan<K extends KunciPengaturan>(kunci: K) {
  return (await (await bukaDb()).get('pengaturan', kunci))?.nilai as NilaiPengaturan[K] | undefined
}

export async function simpanPengaturan<K extends KunciPengaturan>(kunci: K, nilai: NilaiPengaturan[K] | undefined) {
  const db = await bukaDb()
  if (nilai === undefined) await db.delete('pengaturan', kunci)
  else await db.put('pengaturan', { kunci, nilai } as Pengaturan)
  kabariPerubahan()
}
