import { bukaDb, kabariPerubahan, type Jurnal, type Suasana } from './db'

export const NAMA_SUASANA: Record<Suasana, string> = { 1: 'Buruk', 2: 'Kurang', 3: 'Baik', 4: 'Hebat' }

/** Catatan yang dikosongkan seluruhnya dihapus dari hari itu. Drafnya ikut dihapus. */
export async function simpanJurnal(j: Jurnal) {
  const tx = (await bukaDb()).transaction(['jurnal', 'drafJurnal'], 'readwrite')
  const teks = j.teks.trim()
  if (teks || j.suasana) tx.objectStore('jurnal').put({ ...j, teks })
  else tx.objectStore('jurnal').delete(j.tanggal)
  tx.objectStore('drafJurnal').delete(j.tanggal)
  await tx.done
  kabariPerubahan()
}

/** Dipanggil setiap ketikan. Isi yang sama dengan catatan tersimpan bukan draf lagi. */
export async function simpanDraf(j: Jurnal) {
  const tx = (await bukaDb()).transaction(['jurnal', 'drafJurnal'], 'readwrite')
  const asli = await tx.objectStore('jurnal').get(j.tanggal)
  if (j.teks === (asli?.teks ?? '') && j.suasana === (asli?.suasana ?? null)) {
    tx.objectStore('drafJurnal').delete(j.tanggal)
  } else tx.objectStore('drafJurnal').put(j)
  await tx.done
}

export async function buangDraf(tanggal: string) {
  await (await bukaDb()).delete('drafJurnal', tanggal)
  kabariPerubahan()
}

export const kataCari = (cari: string) => cari.toLowerCase().split(/\s+/).filter(Boolean)

/** Semua kata harus ada, urutannya bebas. Hasil urut dari yang terbaru. */
export function cariJurnal(semua: Jurnal[], cari: string) {
  const kata = kataCari(cari)
  if (!kata.length) return []
  return semua.filter((j) => kata.every((k) => j.teks.toLowerCase().includes(k))).reverse()
}

/** Potongan teks di sekitar kata yang dicari. */
export function cuplikan(teks: string, cari: string) {
  const letak = Math.max(0, teks.toLowerCase().indexOf(kataCari(cari)[0] ?? ''))
  const awal = letak > 50 ? teks.lastIndexOf(' ', letak - 30) + 1 || letak - 30 : 0
  return `${awal ? '…' : ''}${teks.slice(awal, awal + 160)}${teks.length > awal + 160 ? '…' : ''}`
}

/** Kotak-kotak kalender mulai Senin; `null` = di luar bulan ini. */
export function kotakKalender(bulan: string): (string | null)[] {
  const [t, b] = bulan.split('-').map(Number)
  const geser = (new Date(t, b - 1, 1).getDay() + 6) % 7
  const jumlah = new Date(t, b, 0).getDate()
  return [
    ...Array<null>(geser).fill(null),
    ...Array.from({ length: jumlah }, (_, i) => `${bulan}-${String(i + 1).padStart(2, '0')}`),
  ]
}
