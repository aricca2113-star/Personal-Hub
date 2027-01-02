import { dariIso, geserHari, isoTanggal } from '../format'
import { bukaDb, kabariPerubahan, type Kebiasaan, type Target } from './db'
import { gabungRiwayat, idRiwayat } from './kemajuan'

export { persentase } from './kemajuan'

// Diawali waktu, jadi urutan simpan sama dengan urutan dibuat.
export const idBaru = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

/** Perubahan kemajuan ikut dicatat di riwayat, untuk weekly review. */
async function ubahTarget(id: string, ubah: (t?: Target) => Target | undefined, hariIni: string) {
  const tx = (await bukaDb()).transaction(['target', 'riwayatTarget'], 'readwrite')
  const lama = await tx.objectStore('target').get(id)
  const baru = ubah(lama)
  if (baru) {
    const riwayat = tx.objectStore('riwayatTarget')
    const catatan = gabungRiwayat(lama, baru, hariIni, await riwayat.get(idRiwayat(hariIni, id)))
    if (catatan) riwayat.put(catatan)
    tx.objectStore('target').put(baru)
  }
  await tx.done
  kabariPerubahan()
}

export const simpanTarget = (t: Target, hariIni = isoTanggal(new Date())) => ubahTarget(t.id, () => t, hariIni)

export const centangTahap = (id: string, tahap: string, selesai: boolean, hariIni = isoTanggal(new Date())) =>
  ubahTarget(
    id,
    (t) => t && { ...t, tahap: t.tahap.map((x) => (x.id === tahap ? { ...x, selesai } : x)) },
    hariIni,
  )

export const tambahAngka = (id: string, n: number, hariIni = isoTanggal(new Date())) =>
  ubahTarget(id, (t) => t && { ...t, kini: Math.max(0, t.kini + n) }, hariIni)

/** Riwayat kemajuannya ikut dihapus. Kebiasaan yang terkait tetap ada, hanya kaitannya yang dilepas. */
export async function hapusTarget(id: string) {
  const tx = (await bukaDb()).transaction(['target', 'kebiasaan', 'riwayatTarget'], 'readwrite')
  tx.objectStore('target').delete(id)
  for (const r of await tx.objectStore('riwayatTarget').getAll()) {
    if (r.target === id) tx.objectStore('riwayatTarget').delete(r.id)
  }
  for (const k of await tx.objectStore('kebiasaan').getAll()) {
    if (k.target === id) tx.objectStore('kebiasaan').put({ ...k, target: undefined })
  }
  await tx.done
  kabariPerubahan()
}

export interface IsiKebiasaan {
  nama: string
  hari: number[]
  target?: string
}

export const hariTerakhir = (k: Kebiasaan) => k.jadwal.at(-1)?.hari ?? []

/** Jadwal baru berlaku mulai hari ini; hari-hari sebelumnya tetap dinilai dengan jadwal lama. */
export async function simpanKebiasaan(isi: IsiKebiasaan, hariIni: string, id = idBaru()) {
  const tx = (await bukaDb()).transaction('kebiasaan', 'readwrite')
  const lama = await tx.store.get(id)
  const hari = [...isi.hari].sort()
  let jadwal = lama?.jadwal ?? []
  if (!lama || hariTerakhir(lama).join() !== hari.join()) {
    jadwal = [...jadwal.filter((j) => j.sejak < hariIni), { sejak: hariIni, hari }]
  }
  await tx.store.put({ id, nama: isi.nama, target: isi.target, jadwal, centang: lama?.centang ?? [] })
  await tx.done
  kabariPerubahan()
}

export async function hapusKebiasaan(id: string) {
  await (await bukaDb()).delete('kebiasaan', id)
  kabariPerubahan()
}

export async function centangKebiasaan(id: string, tanggal: string, selesai: boolean) {
  const tx = (await bukaDb()).transaction('kebiasaan', 'readwrite')
  const k = await tx.store.get(id)
  if (k) {
    const lain = k.centang.filter((t) => t !== tanggal)
    await tx.store.put({ ...k, centang: selesai ? [...lain, tanggal].sort() : lain })
  }
  await tx.done
  kabariPerubahan()
}

export function berlaku(k: Kebiasaan, tanggal: string) {
  const jadwal = k.jadwal.findLast((j) => j.sejak <= tanggal) ?? k.jadwal[0]
  return !!jadwal?.hari.includes(dariIso(tanggal).getDay())
}

/** Hari ini yang belum dicentang belum memutus hitungan; hari yang tidak berlaku dilewati. */
export function hitungBeruntun(k: Kebiasaan, hariIni: string) {
  const centang = new Set(k.centang)
  const awal = k.centang[0]
  let n = 0
  for (let t = hariIni; awal && t >= awal; t = geserHari(t, -1)) {
    if (!berlaku(k, t)) continue
    if (centang.has(t)) n++
    else if (t !== hariIni) break
  }
  return n
}

export type KeadaanHari = 'selesai' | 'terlewat' | 'menunggu' | 'libur' | 'kosong'

/** `kosong` = sebelum kebiasaan dibuat. */
export function keadaanHari(k: Kebiasaan, tanggal: string, hariIni: string): KeadaanHari {
  if (tanggal < (k.jadwal[0]?.sejak ?? '') && !k.centang.includes(tanggal)) return 'kosong'
  if (!berlaku(k, tanggal)) return 'libur'
  if (k.centang.includes(tanggal)) return 'selesai'
  return tanggal === hariIni ? 'menunggu' : 'terlewat'
}

/** Tujuh hari terakhir termasuk hari ini. */
export const tujuhHari = (k: Kebiasaan, hariIni: string) =>
  Array.from({ length: 7 }, (_, i) => {
    const tanggal = geserHari(hariIni, i - 6)
    return { tanggal, keadaan: keadaanHari(k, tanggal, hariIni) }
  })
