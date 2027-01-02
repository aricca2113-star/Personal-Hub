import type { Aturan, Kategori, Transaksi } from './db'
import type { TransaksiFile } from './jago'

export const PINDAH = 'pindah'
export const LAINNYA = 'lainnya'

export const KATEGORI_BAWAAN: Kategori[] = [
  { id: 'makan', nama: 'Makan dan minum', urutan: 1 },
  { id: 'transport', nama: 'Transport', urutan: 2 },
  { id: 'belanja', nama: 'Belanja', urutan: 3 },
  { id: 'tagihan', nama: 'Tagihan', urutan: 4 },
  { id: 'hiburan', nama: 'Hiburan', urutan: 5 },
  { id: 'kesehatan', nama: 'Kesehatan', urutan: 6 },
  { id: 'olahraga', nama: 'Olahraga', urutan: 7 },
  { id: 'tabungan', nama: 'Tabungan dan investasi', urutan: 8 },
  { id: PINDAH, nama: 'Pindah dana', urutan: 9 },
  { id: LAINNYA, nama: 'Lainnya', urutan: 10 },
]

export const namaKategori = (id: string | null, kategori: Kategori[]) =>
  id === null
    ? 'Uang masuk'
    : ((kategori.find((k) => k.id === id) ?? kategori.find((k) => k.id === LAINNYA))?.nama ?? 'Lainnya')

/** Pindah dana tidak bisa dihapus karena dikecualikan dari total; Lainnya jadi tempat cadangan. */
export const kategoriTetap = (id: string) => id === PINDAH || id === LAINNYA

// Kata kunci umum, diperiksa dari atas. Koreksi pemilik (Aturan) selalu didahulukan.
const KATA_KUNCI: [string, RegExp][] = [
  ['kesehatan', /\b(apotek|apotik|apotec|klinik|clinic|dokter|rumah sakit|rs|rsud|farma|pharmacy|laboratorium|halodoc|alodokter|dental|gigi|optik|k24|century|guardian|bpjs kesehatan)\b/],
  ['olahraga', /\b(gym|fitness|futsal|badminton|padel|tennis|tenis|renang|yoga|pilates|sport|sports|decathlon|lapangan)\b/],
  ['tabungan', /\b(bibit|bareksa|ajaib|stockbit|reksa ?dana|sekuritas|investasi|deposito|pluang|emas|antam)\b/],
  ['hiburan', /\b(xxi|cgv|cinepolis|cinema|bioskop|netflix|spotify|disney|vidio|viu|youtube|steam|playstation|game|games|karaoke|timezone|glamping|hotel|villa|traveloka|tiket com|agoda|wisata|museum)\b/],
  ['tagihan', /\b(pln|listrik|pdam|telkom|telkomsel|indihome|indosat|im3|xl|axis|tri|smartfren|by ?u|biznet|first media|pulsa|paket data|internet|wifi|pajak kendaraan|pbb|samsat|bpjs|asuransi|insurance|kost?|sewa|angsuran|cicilan)\b/],
  ['makan', /\b(makan\w*|rm|warung|warkop|warteg|warmindo|rest[ao]\w*|cafe|kafe|kopi|coffee|kedai|kantin|food\w*|gofood|grabfood|shopeefood|bakso|bakmi|mie|mi|ayam|chicken|bebek|ikan|seafood|sate|soto|sop|sup|bubur|nasi|rice\w*|gado\w*|gudeg\w*|padang|penyet|geprek|martabak|kebab|pizza|burger|steak|shabu|grill|sushi|ramen|dimsum|mentai|kuliner|bakery|roti|kue|donut\w*|es|teh|tea|juice|jus|boba|vending|kfc|mcd|mcdonald\w*|starbucks|solaria|hokben|richeese|sabana|chatime|mixue|janji jiwa|kenangan|fore|dapur|catering)\b/],
  ['transport', /\b(grab\w*|gojek|goride|gocar|maxim|indrive|bluebird|blue bird|taxi|taksi|ojek|transport\w*|parkir|parking|park|valet|tol|toll|e ?toll|pertamina|spbu|shell|bensin|bbm|kai|krl|kcic|whoosh|commuter\w*|mrt|lrt|transjakarta|damri|bengkel|travel|garuda|lion air|citilink)\b/],
  ['belanja', /\b(shopee|tokopedia|lazada|blibli|bukalapak|zalora|tiktok shop|astro|sayurbox|indomaret|alfamart|alfamidi|lawson|family ?mart|circle k|o save|superindo|hypermart|transmart|carrefour|lotte|hero|swalayan|supermarket|minimarket|\w*mart|market|pasar|toko|shop|store|mall|uniqlo|h m|miniso|ikea|gramedia|ace|mr diy|laundry)\b/],
]

export const rapikan = (t: string) =>
  t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

type Dinilai = Pick<Transaksi, 'nama' | 'rincian' | 'jumlah' | 'antarKantong' | 'milikSendiri' | 'rekening'>

const arah = (t: Pick<Transaksi, 'jumlah'>): Aturan['arah'] => (t.jumlah < 0 ? 'keluar' : 'masuk')

/** Kata kunci yang diingat saat pemilik mengoreksi satu transaksi. */
export function buatAturan(t: Dinilai, kategori: string | null): Aturan {
  // Transfer ke rekening sendiri dibedakan per rekening, karena namanya selalu sama.
  const jenis = t.antarKantong ? 'kantong' : t.milikSendiri && t.rekening ? 'rekening' : 'nama'
  const kata = jenis === 'rekening' ? t.rekening! : rapikan(t.nama)
  return { id: `${arah(t)}:${jenis}:${kata}`, arah: arah(t), jenis, kata, kategori }
}

export function cocok(a: Aturan, t: Dinilai) {
  if (a.arah !== arah(t)) return false
  if (a.jenis === 'rekening') return t.rekening === a.kata
  if (a.jenis === 'kantong') return !!t.antarKantong && rapikan(t.nama) === a.kata
  return !t.antarKantong && !t.milikSendiri && a.kata !== '' && ` ${rapikan(t.nama)} `.includes(` ${a.kata} `)
}

export function tentukanKategori(t: Dinilai, aturan: Aturan[], ada: Set<string>): string | null {
  const diingat = aturan
    .filter((a) => cocok(a, t) && (a.kategori === null || ada.has(a.kategori)))
    .sort((a, b) => b.kata.length - a.kata.length)[0]
  if (diingat) return diingat.kategori
  const rincian = rapikan(t.rincian ?? '')
  // Tarik tunai dianggap pindah ke dompet: pemakaiannya dicatat manual, jadi tidak dihitung dua kali.
  if (t.antarKantong || t.milikSendiri || /\b(tarik tunai|pencairan dana dari)\b/.test(rincian)) return PINDAH
  if (t.jumlah >= 0) return null
  const nama = rapikan(t.nama)
  // Transfer ke orang tidak ditebak dari namanya.
  if (/^(transfer|isi saldo|biaya|pajak bunga|e wallet)/.test(rincian)) return LAINNYA
  return KATA_KUNCI.find(([id, pola]) => ada.has(id) && pola.test(nama))?.[0] ?? LAINNYA
}

/** Nomor HP yang sama dipakai untuk beberapa dompet digital, jadi cukup sekali dikenali lewat nama. */
export function tandaiRekeningSendiri(baru: TransaksiFile[], lama: Transaksi[]): TransaksiFile[] {
  const milik = new Set([...baru, ...lama].filter((t) => t.milikSendiri && t.rekening).map((t) => t.rekening))
  return baru.map((t) => (t.rekening && milik.has(t.rekening) ? { ...t, milikSendiri: true } : t))
}
