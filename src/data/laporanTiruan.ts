// Khusus pengujian: membuat PDF tiruan yang meniru susunan laporan bulanan Bank Jago.
// Semua nama, nomor, dan angka di sini KARANGAN. Jangan pernah mengganti dengan data asli.

export interface BarisTiruan {
  tgl: string
  jam?: string
  nama: string[]
  ket: string[]
  rincian: string[]
  id: string
  catatan?: string
  jumlah: number
}

const rupiah = (n: number, tanda = false) =>
  (tanda ? (n < 0 ? '-' : '+') : '') +
  Math.abs(n).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const antar = (tgl: string, kantong: string, jumlah: number, id: string): BarisTiruan => ({
  tgl, nama: [kantong], ket: ['Pindah uang antar Kantong'], rincian: ['Pindah uang antar', 'Kantong'], id, jumlah,
})
const qris = (tgl: string, nama: string[], jumlah: number, id: string): BarisTiruan => ({
  tgl, nama, ket: ['Bank Contoh', '9360000000000000001'], rincian: ['Pembayaran QRIS'], id, jumlah,
})

export const KANTONG_TIRUAN: { nama: string; isi: BarisTiruan[] }[] = [
  {
    nama: 'Kantong Utama',
    isi: [
      { tgl: '01 Okt 2026', nama: ['PT MAJU', 'KARANGAN'], ket: ['Bank Contoh 111122223333'], rincian: ['Transfer Masuk'], id: 'A-01', catatan: 'GAJI OKT', jumlah: 9_000_000 },
      antar('01 Okt 2026', 'Jajan', -2_000_000, 'A-02'),
      // Nama pemilik beda satu huruf dengan kepala laporan, seperti yang bisa terjadi di file dari bank.
      { tgl: '02 Okt 2026', nama: ['BUDI KARANGAN', 'SANTOZO'], ket: ['Bank Lain 444455556666'], rincian: ['Transfer Keluar'], id: 'A-03', jumlah: -1_500_000 },
      { tgl: '02 Okt 2026', nama: ['Biaya Transfer Keluar'], ket: [], rincian: ['Biaya Transfer Keluar'], id: 'A-04', jumlah: -2_500 },
      { tgl: '03 Okt 2026', nama: ['BUDI KARANGAN', 'SANTOSO'], ket: ['DompetA 080000000001'], rincian: ['Isi Saldo E-Wallet'], id: 'A-05', jumlah: -100_000 },
      { tgl: '03 Okt 2026', nama: ['DompetB 080000000001'], ket: ['DompetB 080000000001'], rincian: ['Isi Saldo E-Wallet'], id: 'A-06', jumlah: -50_000 },
      { tgl: '04 Okt 2026', nama: ['SITI REKAAN'], ket: ['Bank Lain 777788889999'], rincian: ['Transfer Keluar'], id: 'A-07', jumlah: -300_000 },
      { tgl: '28 Okt 2026', nama: ['Bunga'], ket: ['Kantong Utama'], rincian: ['Bunga'], id: 'A-08', jumlah: 0.01 },
    ],
  },
  { nama: 'Kosong', isi: [] },
  {
    nama: 'Jajan',
    isi: [
      antar('01 Okt 2026', 'Kantong Utama', 2_000_000, 'B-01'),
      qris('02 Okt 2026', ['Warung Karangan', 'Jaya'], -25_000, 'B-02'),
      qris('03 Okt 2026', ['Warung Karangan', 'Jaya'], -30_000, 'B-03'),
      qris('05 Okt 2026', ['GRAB TRANSPORT'], -18_500, 'B-04'),
      qris('06 Okt 2026', ['APOTEK REKAAN'], -42_750.5, 'B-05'),
      qris('07 Okt 2026', ['ZZZ TIDAK DIKENAL'], -10_000, 'B-06'),
      // Cukup banyak baris supaya tabelnya bersambung ke halaman berikutnya.
      ...Array.from({ length: 14 }, (_, i) =>
        qris(`${10 + i} Okt 2026`, ['Toko Rekaan'], -11_000 - i * 1000, `B-${20 + i}`),
      ),
    ],
  },
]

export function buatPdfTiruan(kantong = KANTONG_TIRUAN, pilihan: { ringkasanSalah?: boolean } = {}): ArrayBuffer {
  const halaman: string[] = ['']
  let y = 0
  const tulis = (x: number, yy: number, ukuran: number, teks: string) => {
    const aman = teks.replace(/[\\()]/g, '\\$&')
    halaman[halaman.length - 1] += `BT /F1 ${ukuran} Tf 1 0 0 1 ${x} ${yy.toFixed(1)} Tm (${aman}) Tj ET\n`
  }
  const kakiHalaman = () => {
    tulis(257, 809.9, 12, 'Laporan Keuangan Bulanan - Oktober 2026')
    tulis(492, 809.9, 12, `Halaman ${halaman.length} dari 9`)
    tulis(103, 31.7, 9, 'PT Bank Jago Tbk (dokumen tiruan untuk pengujian)')
  }
  const kepalaTabel = () => {
    tulis(24, y, 9, 'Tanggal & Waktu')
    tulis(86, y, 9, 'Sumber/Tujuan')
    tulis(186, y, 9, 'Rincian Transaksi')
    tulis(290, y, 9, 'Catatan')
    tulis(456, y, 9, 'Jumlah')
    tulis(550, y, 9, 'Saldo')
    y -= 19
  }
  const halamanBaru = () => {
    kakiHalaman()
    halaman.push('')
    y = 740
  }

  tulis(20, 740, 12, 'BUDI KARANGAN SANTOSO / 100000000001')
  tulis(20, 700, 12, 'RINGKASAN SALDO DALAM RUPIAH')
  halamanBaru()
  for (const k of kantong) {
    if (y < 250) halamanBaru()
    const total = (arah: number) => k.isi.reduce((n, t) => n + Math.max(0, arah * t.jumlah), 0)
    tulis(20, y, 15, k.nama)
    tulis(20, y - 15, 12, 'ID Kantong 100000000001')
    tulis(20, y - 45, 10, 'Akun Aktif, mulai')
    ;[
      ['Saldo Sebelumnya', rupiah(0)],
      ['Total Pemasukan', rupiah(total(1) + (pilihan.ringkasanSalah ? 1 : 0), true)],
      ['Total Pengeluaran', `-${rupiah(total(-1))}`],
      ['Saldo Akhir', rupiah(total(1) - total(-1))],
    ].forEach(([label, nilai], i) => {
      tulis(318, y - i * 15, 10, label)
      tulis(520, y - i * 15, 10, nilai)
    })
    y -= 72
    kepalaTabel()
    let saldo = 0
    for (const t of k.isi) {
      if (y < 110) {
        halamanBaru()
        kepalaTabel()
      }
      saldo += t.jumlah
      tulis(24, y, 10, t.tgl)
      tulis(24, y - 12, 8, t.jam ?? '10.00')
      t.nama.forEach((n, i) => tulis(86, y - i * 12, 10, n))
      t.ket.forEach((n, i) => tulis(86, y - (t.nama.length + i) * 12, 8, n))
      t.rincian.forEach((n, i) => tulis(186, y - i * 12, 10, n))
      tulis(186, y - t.rincian.length * 12, 8, `#ID ${t.id}`)
      if (t.catatan) tulis(290, y, 10, t.catatan)
      tulis(430, y, 10, rupiah(t.jumlah, true))
      tulis(520, y, 10, rupiah(saldo))
      y -= Math.max(t.nama.length + t.ket.length, t.rincian.length + 1) * 12 + 6
    }
    y -= 30
  }
  kakiHalaman()

  const objek = [
    '<</Type/Catalog/Pages 2 0 R>>',
    `<</Type/Pages/Count ${halaman.length}/Kids[${halaman.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}]>>`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
    ...halaman.flatMap((isi, i) => [
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5 + i * 2} 0 R>>`,
      `<</Length ${isi.length}>>stream\n${isi}endstream`,
    ]),
  ]
  let pdf = '%PDF-1.4\n'
  const letak = objek.map((o, i) => {
    const mulai = pdf.length
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`
    return mulai
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`
  pdf += letak.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<</Size ${objek.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(pdf).buffer as ArrayBuffer
}
