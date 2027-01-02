import type { KeadaanTarget, RiwayatTarget, Target } from './db'

export const keadaanTarget = (t: Target): KeadaanTarget =>
  t.jenis === 'angka'
    ? { jenis: t.jenis, nilai: t.kini, total: t.sasaran }
    : { jenis: t.jenis, nilai: t.tahap.filter((x) => x.selesai).length, total: t.tahap.length }

/** 0 sampai 100. Dibulatkan ke bawah, supaya 100% hanya muncul saat benar-benar selesai. */
export const persen = ({ nilai, total }: Pick<KeadaanTarget, 'nilai' | 'total'>) =>
  total > 0 ? Math.min(100, Math.floor((nilai * 100) / total)) : 0
export const persentase = (t: Target) => persen(keadaanTarget(t))

export const idRiwayat = (tanggal: string, target: string) => `${tanggal}|${target}`

export const catatanRiwayat = (t: Target, tanggal: string, awal = keadaanTarget(t)): RiwayatTarget => ({
  id: idRiwayat(tanggal, t.id),
  tanggal,
  target: t.id,
  awal,
  akhir: keadaanTarget(t),
})

const sama = (a: KeadaanTarget, b: KeadaanTarget) =>
  a.jenis === b.jenis && a.nilai === b.nilai && a.total === b.total

/** Satu catatan per hari. `undefined` = kemajuannya tidak berubah, misalnya hanya ganti judul. */
export function gabungRiwayat(lama: Target | undefined, baru: Target, tanggal: string, hariItu?: RiwayatTarget) {
  const awal = lama && keadaanTarget(lama)
  if (awal && sama(awal, keadaanTarget(baru))) return undefined
  return catatanRiwayat(baru, tanggal, hariItu?.awal ?? awal)
}

/**
 * Kemajuan satu target di akhir rentang dan di awalnya. `riwayat` urut dari yang terlama. `sejak` hanya
 * ada kalau riwayatnya baru mulai di dalam rentang. `null` = belum ada riwayat sampai saat itu.
 */
export function perubahanTarget(riwayat: RiwayatTarget[], target: string, dari: string, sampai: string) {
  const isi = riwayat.filter((r) => r.target === target && r.tanggal <= sampai)
  const akhir = isi.at(-1)?.akhir
  if (!akhir) return null
  const lalu = isi.findLast((r) => r.tanggal < dari)
  return { awal: lalu?.akhir ?? isi[0].awal, akhir, sejak: lalu ? undefined : isi[0].tanggal }
}
