const angka = new Intl.NumberFormat('id-ID')
const bulat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const ringkas = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
const bulanTahun = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
const bulanPendek = new Intl.DateTimeFormat('id-ID', { month: 'short' })
const hariPendek = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })
const tanggal = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const tanggalPendek = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
const hariMinggu = new Intl.DateTimeFormat('id-ID', { weekday: 'short' })
const waktu = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' })

export const formatAngka = (n: number) => angka.format(n)
export const formatRupiah = (n: number) => `Rp${bulat.format(n)}`
/** Dengan sen, untuk satu transaksi (bunga bank bisa di bawah satu rupiah). */
export const formatRupiahRinci = (n: number) => `Rp${angka.format(n)}`
export const formatRingkas = (n: number) => ringkas.format(n)
export const formatTanggal = (d: Date) => tanggal.format(d)
export const formatWaktu = (d: Date) => waktu.format(d)

/** 2026-12-31 menurut jam perangkat. */
export function isoTanggal(d: Date) {
  const dua = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
}
/** Tengah malam menurut jam perangkat. */
export const dariIso = (tanggal: string) => new Date(`${tanggal}T00:00`)
export const geserHari = (tanggal: string, n: number) => {
  const [t, b, h] = tanggal.split('-').map(Number)
  return isoTanggal(new Date(t, b - 1, h + n))
}
export const isoBulan = (d: Date) => isoTanggal(d).slice(0, 7)
export const geserBulan = (bulan: string, n: number) => {
  const [t, b] = bulan.split('-').map(Number)
  return isoBulan(new Date(t, b - 1 + n, 1))
}
export const formatBulan = (bulan: string) => bulanTahun.format(new Date(`${bulan}-01T00:00`))
export const formatBulanPendek = (bulan: string) => bulanPendek.format(new Date(`${bulan}-01T00:00`))
export const formatHari = (tanggal: string) => hariPendek.format(new Date(`${tanggal}T00:00`))
export const formatTanggalPendek = (tanggal: string) => tanggalPendek.format(dariIso(tanggal))
/** Sen, Sel, Rab, dan seterusnya. */
export const formatHariMinggu = (d: Date) => hariMinggu.format(d)
