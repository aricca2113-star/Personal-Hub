import { dariIso, isoTanggal } from '../format'
import {
  bukaDb,
  isiAwalKeuangan,
  isiAwalOlahraga,
  isiAwalRiwayat,
  kabariPerubahan,
  VERSI_DATA,
} from './db'

const APLIKASI = 'personal-hub'
const FORMAT = 1

export interface FileBackup {
  aplikasi: typeof APLIKASI
  format: number
  versiData: number
  dibuat: string
  data: Record<string, unknown[]>
}

/** Kesalahan yang pesannya boleh ditampilkan langsung ke pemilik. */
export class BackupTidakValid extends Error {}

/** Menyalin seluruh isi penyimpanan; tempat penyimpanan baru otomatis ikut. */
export async function buatBackup(): Promise<FileBackup> {
  const db = await bukaDb()
  const nama = [...db.objectStoreNames]
  const tx = db.transaction(nama)
  const isi = await Promise.all(nama.map((n) => tx.objectStore(n).getAll()))
  await tx.done
  return {
    aplikasi: APLIKASI,
    format: FORMAT,
    versiData: VERSI_DATA,
    dibuat: new Date().toISOString(),
    data: Object.fromEntries(nama.map((n, i) => [n, isi[i]])),
  }
}

export function bacaFileBackup(teks: string): FileBackup {
  let b: Partial<FileBackup> | null
  try {
    b = JSON.parse(teks)
  } catch {
    throw new BackupTidakValid('File ini bukan file backup Personal Hub, atau isinya rusak.')
  }
  if (b?.aplikasi !== APLIKASI) {
    throw new BackupTidakValid('File ini bukan file backup Personal Hub.')
  }
  if (typeof b.format !== 'number' || typeof b.versiData !== 'number') {
    throw new BackupTidakValid('Isi file backup ini tidak lengkap atau rusak.')
  }
  if (b.format > FORMAT || b.versiData > VERSI_DATA) {
    throw new BackupTidakValid(
      'Backup ini dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi di perangkat ini, lalu coba lagi.',
    )
  }
  const isiBenar =
    b.data && typeof b.data === 'object' && Object.values(b.data).every((v) => Array.isArray(v))
  if (!isiBenar || Number.isNaN(Date.parse(b.dibuat ?? ''))) {
    throw new BackupTidakValid('Isi file backup ini tidak lengkap atau rusak.')
  }
  return b as FileBackup
}

/** Mengganti semua data. Kalau gagal di tengah jalan, data lama tetap utuh. */
export async function pulihkanBackup(b: FileBackup) {
  const db = await bukaDb()
  const nama = [...db.objectStoreNames]
  if (Object.keys(b.data).some((n) => !(nama as string[]).includes(n))) {
    throw new BackupTidakValid('File backup ini berisi data yang tidak dikenali.')
  }
  const tx = db.transaction(nama, 'readwrite')
  try {
    for (const n of nama) {
      const tempat = tx.objectStore(n)
      await tempat.clear()
      for (const baris of b.data[n] ?? []) await tempat.put(baris as never)
    }
    if (b.versiData < 2) await isiAwalKeuangan((n) => tx.objectStore(n))
    if (b.versiData < 4) await isiAwalOlahraga((n) => tx.objectStore(n))
    if (b.versiData < 6) {
      await isiAwalRiwayat(
        await tx.objectStore('target').getAll(),
        (r) => tx.objectStore('riwayatTarget').put(r),
        isoTanggal(new Date(b.dibuat)),
      )
    }
    await tx.done
  } catch {
    tx.done.catch(() => {})
    try {
      tx.abort()
    } catch {
      // sudah dibatalkan oleh browser
    }
    throw new BackupTidakValid('Isi file backup ini rusak. Data di perangkat ini tidak diubah.')
  }
  kabariPerubahan()
}

/** Lebih dari ini, Beranda mengingatkan untuk backup. */
const BATAS_HARI = 7

/** `null` = belum perlu diingatkan. `sejak` = backup terakhir, atau pertama kali aplikasi dipakai. */
export function hariTanpaBackup(sejak: string, hariIni: string) {
  const hari = Math.round((dariIso(hariIni).getTime() - dariIso(isoTanggal(new Date(sejak))).getTime()) / 86_400_000)
  return hari > BATAS_HARI ? hari : null
}

export function namaFileBackup(waktu: Date) {
  const d = (n: number) => String(n).padStart(2, '0')
  const tgl = `${waktu.getFullYear()}-${d(waktu.getMonth() + 1)}-${d(waktu.getDate())}`
  return `personal-hub-backup-${tgl}-${d(waktu.getHours())}${d(waktu.getMinutes())}.json`
}
