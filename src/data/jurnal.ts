import { bukaDb, kabariPerubahan, type Jurnal } from './db'

/** Catatan yang dikosongkan seluruhnya dihapus dari hari itu. */
export async function simpanJurnal(j: Jurnal) {
  const db = await bukaDb()
  const teks = j.teks.trim()
  if (teks || j.suasana) await db.put('jurnal', { ...j, teks })
  else await db.delete('jurnal', j.tanggal)
  kabariPerubahan()
}

const kataCari = (cari: string) => cari.toLowerCase().split(/\s+/).filter(Boolean)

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
