const angka = new Intl.NumberFormat('id-ID')
const tanggal = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const waktu = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' })

export const formatAngka = (n: number) => angka.format(n)
export const formatRupiah = (n: number) => `Rp${angka.format(n)}`
export const formatTanggal = (d: Date) => tanggal.format(d)
export const formatWaktu = (d: Date) => waktu.format(d)
