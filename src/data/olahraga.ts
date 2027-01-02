import { geserHari, dariIso } from '../format'
import {
  bukaDb,
  kabariPerubahan,
  type HariLatihan,
  type IsianLatihan,
  type JadwalLatihan,
  type JenisHari,
  type JenisLatihan,
  type Latihan,
  type Program,
  type Sesi,
} from './db'
import { idBaru } from './target'

export const JENIS_LATIHAN: JenisLatihan[] = ['push', 'pull', 'leg']
export const JENIS_HARI: JenisHari[] = [...JENIS_LATIHAN, 'off']
export const NAMA_JENIS: Record<JenisHari, string> = { push: 'Push', pull: 'Pull', leg: 'Leg', off: 'Off' }

export const idSesi = (tanggal: string, jenis: JenisLatihan) => `${tanggal}|${jenis}`

/** Jenis yang diganti manual untuk hari itu didahulukan dari jadwal. */
export const jenisPada = (tanggal: string, jadwal: JadwalLatihan[], hari?: HariLatihan): JenisHari =>
  hari?.jenis ?? jadwal.find((j) => j.hari === dariIso(tanggal).getDay())?.jenis ?? 'off'

export async function aturJadwal(hari: number, jenis: JenisHari) {
  await (await bukaDb()).put('jadwalLatihan', { hari, jenis })
  kabariPerubahan()
}

async function ubahHari(tanggal: string, ubah: (h: HariLatihan) => HariLatihan) {
  const tx = (await bukaDb()).transaction('hariLatihan', 'readwrite')
  await tx.store.put(ubah((await tx.store.get(tanggal)) ?? { tanggal, berjalan: {} }))
  await tx.done
  kabariPerubahan()
}

export const gantiJenis = (tanggal: string, jenis: JenisHari) => ubahHari(tanggal, (h) => ({ ...h, jenis }))

/** `undefined` = buang isian yang belum disimpan. */
export const simpanBerjalan = (tanggal: string, jenis: JenisLatihan, isi: IsianLatihan[] | undefined) =>
  ubahHari(tanggal, (h) => ({ ...h, berjalan: { ...h.berjalan, [jenis]: isi } }))

/** Angka terakhir untuk satu latihan. `kecuali` = sesi yang sedang dikerjakan. */
export function angkaTerakhir(sesi: Sesi[], latihan: string, kecuali = '') {
  for (const s of sesi.toReversed()) {
    const l = s.id !== kecuali && s.latihan.find((x) => x.id === latihan)
    if (l) return { ...l, tanggal: s.tanggal }
  }
}

/**
 * Daftar yang tampil saat latihan: urutan program, terisi dari yang sedang dikerjakan, lalu sesi
 * terakhir, lalu angka program. Latihan yang sudah dicentang tetap ada walau dihapus dari program.
 */
export function susunIsian(
  program: Latihan[],
  berjalan: IsianLatihan[],
  sesi: Sesi[],
  kecuali: string,
): IsianLatihan[] {
  return [
    ...program.map((l) => {
      const isi = berjalan.find((x) => x.id === l.id)
      if (isi) return { ...isi, nama: l.nama, set: l.set }
      const lalu = angkaTerakhir(sesi, l.id, kecuali)
      return { ...l, repetisi: lalu?.repetisi ?? l.repetisi, beban: lalu ? lalu.beban : l.beban, selesai: false }
    }),
    ...berjalan.filter((x) => x.selesai && !program.some((l) => l.id === x.id)),
  ]
}

/** Hanya latihan yang dicentang yang disimpan. Mengganti sesi jenis yang sama di hari itu. */
export async function selesaikanSesi(tanggal: string, jenis: JenisLatihan, isi: IsianLatihan[]) {
  const latihan = isi.filter((x) => x.selesai).map(({ selesai: _, ...l }) => l)
  if (!latihan.length) throw new Error('Sesi kosong')
  const tx = (await bukaDb()).transaction(['sesi', 'hariLatihan'], 'readwrite')
  tx.objectStore('sesi').put({ id: idSesi(tanggal, jenis), tanggal, jenis, latihan })
  const h = await tx.objectStore('hariLatihan').get(tanggal)
  if (h) tx.objectStore('hariLatihan').put({ ...h, berjalan: { ...h.berjalan, [jenis]: undefined } })
  await tx.done
  kabariPerubahan()
}

/** Membuka lagi sesi yang sudah disimpan; sesi lama tetap ada sampai disimpan ulang. */
export const bukaLagi = (s: Sesi) =>
  simpanBerjalan(
    s.tanggal,
    s.jenis,
    s.latihan.map((l) => ({ ...l, selesai: true })),
  )

export async function hapusSesi(s: Sesi) {
  const tx = (await bukaDb()).transaction(['sesi', 'hariLatihan'], 'readwrite')
  tx.objectStore('sesi').delete(s.id)
  const h = await tx.objectStore('hariLatihan').get(s.tanggal)
  if (h) tx.objectStore('hariLatihan').put({ ...h, berjalan: { ...h.berjalan, [s.jenis]: undefined } })
  await tx.done
  kabariPerubahan()
}

/** Latihan hari-hari sebelumnya yang sudah dicentang tetapi lupa disimpan. */
export const belumDisimpan = (hari: HariLatihan[], hariIni: string) =>
  hari
    .filter((h) => h.tanggal < hariIni)
    .flatMap((h) =>
      JENIS_LATIHAN.flatMap((jenis) => {
        const isi = h.berjalan[jenis]
        return isi?.some((x) => x.selesai) ? [{ tanggal: h.tanggal, jenis, isi }] : []
      }),
    )

export class NamaDipakai extends Error {}

const samaNama = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * Menambah atau mengubah satu latihan. Latihan baru yang namanya pernah dipakai menyambung riwayat
 * lamanya, misalnya setelah dihapus lalu ditambah lagi.
 */
export async function simpanLatihan(jenis: JenisLatihan, l: Omit<Latihan, 'id'> & { id?: string }) {
  const tx = (await bukaDb()).transaction(['program', 'sesi'], 'readwrite')
  const semua = await tx.objectStore('program').getAll()
  const latihan = semua.find((p) => p.jenis === jenis)?.latihan ?? []
  if (latihan.some((x) => x.id !== l.id && samaNama(x.nama, l.nama))) throw new NamaDipakai()
  if (l.id) {
    const id = l.id
    tx.objectStore('program').put({ jenis, latihan: latihan.map((x) => (x.id === id ? { ...l, id } : x)) })
  } else {
    const pernah = [
      ...semua.flatMap((p) => p.latihan),
      ...(await tx.objectStore('sesi').getAll()).reverse().flatMap((s) => s.latihan),
    ].find((x) => samaNama(x.nama, l.nama) && !latihan.some((y) => y.id === x.id))
    tx.objectStore('program').put({ jenis, latihan: [...latihan, { ...l, id: pernah?.id ?? idBaru() }] })
  }
  await tx.done
  kabariPerubahan()
}

async function ubahProgram(jenis: JenisLatihan, ubah: (l: Latihan[]) => Latihan[]) {
  const tx = (await bukaDb()).transaction('program', 'readwrite')
  await tx.store.put({ jenis, latihan: ubah((await tx.store.get(jenis))?.latihan ?? []) })
  await tx.done
  kabariPerubahan()
}

export const hapusLatihan = (jenis: JenisLatihan, id: string) =>
  ubahProgram(jenis, (semua) => semua.filter((l) => l.id !== id))

/** `arah` -1 = naik, 1 = turun. */
export const geserLatihan = (jenis: JenisLatihan, id: string, arah: -1 | 1) =>
  ubahProgram(jenis, (semua) => {
    const i = semua.findIndex((l) => l.id === id)
    const j = i + arah
    if (i < 0 || j < 0 || j >= semua.length) return semua
    const baru = [...semua]
    ;[baru[i], baru[j]] = [baru[j], baru[i]]
    return baru
  })

/** Latihan yang punya riwayat, dengan nama terbaru, urut abjad. */
export function latihanBerriwayat(sesi: Sesi[], program: Program[]) {
  const nama = new Map<string, string>()
  for (const s of sesi) for (const l of s.latihan) nama.set(l.id, l.nama)
  for (const p of program) for (const l of p.latihan) if (nama.has(l.id)) nama.set(l.id, l.nama)
  return [...nama].map(([id, n]) => ({ id, nama: n })).sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

/** Sesi tanpa beban tidak ikut digambar. Dua sesi di hari yang sama: yang terberat. */
export function titikBeban(sesi: Sesi[], latihan: string) {
  const perHari = new Map<string, { tanggal: string; beban: number; repetisi: number }>()
  for (const s of sesi) {
    const l = s.latihan.find((x) => x.id === latihan)
    if (l && l.beban !== null && l.beban >= (perHari.get(s.tanggal)?.beban ?? 0)) {
      perHari.set(s.tanggal, { tanggal: s.tanggal, beban: l.beban, repetisi: l.repetisi })
    }
  }
  return [...perHari.values()]
}

/** Senin dari minggu yang memuat tanggal ini. */
export const awalMinggu = (tanggal: string) => geserHari(tanggal, -((dariIso(tanggal).getDay() + 6) % 7))

export function sesiPerMinggu(sesi: Sesi[], hariIni: string, jumlah = 6) {
  const akhir = awalMinggu(hariIni)
  return Array.from({ length: jumlah }, (_, i) => {
    const senin = geserHari(akhir, (i - jumlah + 1) * 7)
    return { senin, sesi: sesi.filter((s) => awalMinggu(s.tanggal) === senin).length }
  })
}
