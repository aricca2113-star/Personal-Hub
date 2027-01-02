import type { Transaksi } from './db'

/** Potongan teks dari PDF beserta letaknya (x dari kiri, y dari bawah halaman). */
export interface Potongan {
  teks: string
  x: number
  y: number
  tinggi: number
}

export type TransaksiFile = Omit<Transaksi, 'kategori'>

export interface IsiMutasi {
  periode: string
  transaksi: TransaksiFile[]
  /** Kantong yang jumlah transaksinya berbeda dengan ringkasan di file. Kosong = semua terbaca. */
  tidakCocok: string[]
}

/** Kesalahan yang pesannya boleh ditampilkan langsung ke pemilik. */
export class MutasiTidakValid extends Error {}

const BULAN: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05', jun: '06', jul: '07',
  agu: '08', ags: '08', aug: '08', sep: '09', okt: '10', oct: '10', nov: '11', des: '12', dec: '12',
}

// Batas kiri tiap kolom tabel transaksi, dalam satuan titik PDF (kertas A4).
const KOLOM = { sumber: 80, rincian: 180, catatan: 284, jumlah: 400, saldo: 495 }
const POLA_TANGGAL = /^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})$/
const POLA_ANGKA = /^[+-]?[\d.]+,\d{2}$/

export const keAngka = (t: string) => Number(t.replace(/\./g, '').replace(',', '.'))
/** Uang disimpan dalam rupiah dengan dua desimal; pembulatan mencegah selisih saat menjumlah. */
export const bulatkan = (n: number) => Math.round(n * 100) / 100

interface Kantong {
  nama: string
  masuk?: number
  keluar?: number
  transaksi: TransaksiFile[]
}

export function bacaMutasiJago(halaman: Potongan[][]): IsiMutasi {
  const semua = halaman.map((h) => h.map((p) => ({ ...p, teks: p.teks.normalize('NFKC').trim() })).filter((p) => p.teks))
  const teksAwal = (semua[0] ?? []).map((p) => p.teks).join('\n')
  const periode = /Laporan Keuangan Bulanan\s*-\s*([A-Za-z]+ \d{4})/.exec(teksAwal)?.[1]
  if (!periode || !/\bJago\b/.test(teksAwal)) {
    throw new MutasiTidakValid(
      'File ini bukan laporan bulanan Bank Jago, atau formatnya berbeda dari yang dikenali.',
    )
  }
  const pemilik = /^(.+?) \/ \d{8,}$/m.exec(teksAwal)?.[1] ?? ''

  const daftarKantong: Kantong[] = []
  let baris: Potongan[] | null = null
  const tutupBaris = () => {
    const kantong = daftarKantong.at(-1)
    if (baris && kantong) kantong.transaksi.push(susunTransaksi(baris, kantong.nama, pemilik))
    baris = null
  }

  for (const h of semua) {
    // Kepala dan kaki halaman dibuang; sisanya dibaca dari atas ke bawah, kiri ke kanan.
    const isi = h.filter((p) => p.y > 50 && p.y < 800).sort((a, b) => b.y - a.y || a.x - b.x)
    for (const p of isi) {
      if (p.x < KOLOM.sumber && p.teks.startsWith('ID Kantong')) {
        tutupBaris()
        const nama = isi.find((q) => q.x < KOLOM.sumber && q.y > p.y && q.y - p.y < 20)?.teks ?? 'Kantong'
        const ringkasan = (label: string) => {
          const l = isi.find((q) => q.teks === label && q.x > 300 && Math.abs(q.y - p.y) < 40)
          const n = l && isi.find((q) => q.x > l.x && Math.abs(q.y - l.y) < 2 && POLA_ANGKA.test(q.teks))
          return n && Math.abs(keAngka(n.teks))
        }
        daftarKantong.push({
          nama,
          masuk: ringkasan('Total Pemasukan'),
          keluar: ringkasan('Total Pengeluaran'),
          transaksi: [],
        })
      } else if (p.x < KOLOM.sumber && POLA_TANGGAL.test(p.teks)) {
        tutupBaris()
        if (daftarKantong.length) baris = [p]
      } else if (p.x < KOLOM.sumber && !/^\d{2}[.:]\d{2}$/.test(p.teks)) {
        // Judul kantong berikutnya, kepala tabel, atau catatan penutup.
        tutupBaris()
      } else {
        baris?.push(p)
      }
    }
  }
  tutupBaris()

  const transaksi = daftarKantong.flatMap((k) => k.transaksi)
  return {
    periode,
    transaksi: [...new Map(transaksi.map((t) => [t.id, t])).values()],
    tidakCocok: daftarKantong
      .filter((k) => {
        const jumlah = (arah: number) =>
          bulatkan(k.transaksi.reduce((n, t) => n + Math.max(0, arah * t.jumlah), 0))
        return k.masuk !== jumlah(1) || k.keluar !== jumlah(-1)
      })
      .map((k) => k.nama),
  }
}

function susunTransaksi(baris: Potongan[], kantong: string, pemilik: string): TransaksiFile {
  const kolom = (dari: number, sampai: number) => baris.filter((p) => p.x >= dari && p.x < sampai)
  const gabung = (b: Potongan[]) => b.map((p) => p.teks).join(' ').trim()
  const angka = (b: Potongan[]) => b.find((p) => POLA_ANGKA.test(p.teks))?.teks

  const [, hari, bulan, tahun] = POLA_TANGGAL.exec(baris[0].teks)!
  const noBulan = BULAN[bulan.toLowerCase()]
  const sumber = kolom(KOLOM.sumber, KOLOM.rincian)
  const rincian = kolom(KOLOM.rincian, KOLOM.catatan)
  const teksRincian = gabung(rincian.filter((p) => !p.teks.startsWith('#ID')))
  const jumlah = angka(kolom(KOLOM.jumlah, KOLOM.saldo))
  const saldo = angka(kolom(KOLOM.saldo, Infinity))
  const teksCatatan = gabung(kolom(KOLOM.catatan, KOLOM.jumlah))
  if (!noBulan || !jumlah) {
    throw new MutasiTidakValid('Ada transaksi di file ini yang tidak bisa dibaca. Tidak ada yang disimpan.')
  }

  // Nama ditulis lebih besar daripada keterangan bank atau kantong di bawahnya.
  const nama = gabung(sumber.filter((p) => p.tinggi > 9)) || teksRincian
  const ket = gabung(sumber.filter((p) => p.tinggi <= 9))
  const tanggal = `${tahun}-${noBulan}-${hari.padStart(2, '0')}`
  const jam = baris.find((p) => p.x < KOLOM.sumber && /^\d{2}[.:]\d{2}$/.test(p.teks))?.teks.replace(':', '.')
  const nomor = /#ID\s*(\S+)/.exec(gabung(rincian))?.[1] ?? [kantong, tanggal, jam, jumlah, saldo].join('|')
  const antarKantong = /antar kantong/i.test(`${ket} ${teksRincian}`) || /^tambah uang kantong/i.test(teksRincian)

  return {
    id: `jago:${nomor}`,
    sumber: 'jago',
    tanggal,
    jam,
    nama,
    jumlah: keAngka(jumlah),
    rincian: teksRincian,
    catatan: teksCatatan === '-' ? '' : teksCatatan,
    kantong,
    antarKantong,
    rekening: antarKantong ? undefined : /(\d{6,})$/.exec(ket)?.[1],
    milikSendiri: !antarKantong && /transfer|saldo/i.test(teksRincian) && namaSama(nama, pemilik),
  }
}

/** Nama di mutasi kadang terpotong atau beda satu huruf dengan nama pemilik di kepala laporan. */
export function namaSama(a: string, b: string) {
  const kata = (t: string) => t.toLowerCase().split(/[^a-z]+/).filter(Boolean)
  const [x, y] = [kata(a), kata(b)]
  if (!x.length || !y.length || x.length > y.length || x.length < Math.min(3, y.length)) return false
  return x.every(
    (k, i) =>
      k === y[i] ||
      (i === x.length - 1 && k.length >= 3 && y[i].startsWith(k)) ||
      (k.length >= 4 && bedaSatuHuruf(k, y[i])),
  )
}

function bedaSatuHuruf(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const geserA = a.length >= b.length ? 1 : 0
  const geserB = b.length >= a.length ? 1 : 0
  return a.slice(i + geserA) === b.slice(i + geserB)
}
