import { buatBackup, namaFileBackup } from './data/backup'

/** Di Android, file yang disimpan masuk ke folder Download. */
export function unduh(nama: string, teks: string, jenis: string) {
  const url = URL.createObjectURL(new Blob([teks], { type: jenis }))
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const BACKUP_TERAKHIR = 'personal-hub:backup-terakhir'
const MULAI = 'personal-hub:mulai'

export const bacaBackupTerakhir = () => localStorage.getItem(BACKUP_TERAKHIR)

/** Setelah restore, backup terakhir adalah file yang dipulihkan, karena isinya sama dengan perangkat ini. */
export const catatBackup = (saat: string) => localStorage.setItem(BACKUP_TERAKHIR, saat)

/** Pertama kali Beranda dibuka. Acuan pengingat untuk perangkat yang belum pernah backup. */
export function bacaMulai() {
  const lama = localStorage.getItem(MULAI)
  if (lama) return lama
  const kini = new Date().toISOString()
  localStorage.setItem(MULAI, kini)
  return kini
}

export async function simpanFileBackup() {
  const b = await buatBackup()
  const nama = namaFileBackup(new Date(b.dibuat))
  unduh(nama, JSON.stringify(b), 'application/json')
  catatBackup(b.dibuat)
  return { nama, dibuat: b.dibuat }
}

export const teksTerkirim = (nama: string) => `File ${nama} dikirim ke folder Download.`
