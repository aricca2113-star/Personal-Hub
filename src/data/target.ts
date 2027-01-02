import { dariIso, geserHari } from '../format'
import { bukaDb, kabariPerubahan, type Kebiasaan, type Target } from './db'

// Diawali waktu, jadi urutan simpan sama dengan urutan dibuat.
export const idBaru = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

/** 0 sampai 100. Dibulatkan ke bawah, supaya 100% hanya muncul saat benar-benar selesai. */
export function persentase(t: Target) {
  const [selesai, total] =
    t.jenis === 'angka' ? [t.kini, t.sasaran] : [t.tahap.filter((x) => x.selesai).length, t.tahap.length]
  return total > 0 ? Math.min(100, Math.floor((selesai * 100) / total)) : 0
}

export async function simpanTarget(t: Target) {
  await (await bukaDb()).put('target', t)
  kabariPerubahan()
}

async function ubahTarget(id: string, ubah: (t: Target) => Target) {
  const tx = (await bukaDb()).transaction('target', 'readwrite')
  const t = await tx.store.get(id)
  if (t) await tx.store.put(ubah(t))
  await tx.done
  kabariPerubahan()
}

export const centangTahap = (id: string, tahap: string, selesai: boolean) =>
  ubahTarget(id, (t) => ({ ...t, tahap: t.tahap.map((x) => (x.id === tahap ? { ...x, selesai } : x)) }))

export const tambahAngka = (id: string, n: number) =>
  ubahTarget(id, (t) => ({ ...t, kini: Math.max(0, t.kini + n) }))

/** Kebiasaan yang terkait tetap ada, hanya kaitannya yang dilepas. */
export async function hapusTarget(id: string) {
  const tx = (await bukaDb()).transaction(['target', 'kebiasaan'], 'readwrite')
  tx.objectStore('target').delete(id)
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

/** Tujuh hari terakhir termasuk hari ini. `kosong` = sebelum kebiasaan dibuat. */
export function tujuhHari(k: Kebiasaan, hariIni: string): { tanggal: string; keadaan: KeadaanHari }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const tanggal = geserHari(hariIni, i - 6)
    const keadaan: KeadaanHari =
      tanggal < (k.jadwal[0]?.sejak ?? '') && !k.centang.includes(tanggal)
        ? 'kosong'
        : !berlaku(k, tanggal)
          ? 'libur'
          : k.centang.includes(tanggal)
            ? 'selesai'
            : tanggal === hariIni
              ? 'menunggu'
              : 'terlewat'
    return { tanggal, keadaan }
  })
}
