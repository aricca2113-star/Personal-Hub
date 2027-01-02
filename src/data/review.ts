import {
  formatAngka,
  formatBulan,
  formatGram,
  formatHariMinggu,
  formatKg,
  formatRingkas,
  formatRupiah,
  formatTanggalPendek,
  formatTanggalSingkat,
  dariIso,
  geserHari,
} from '../format'
import {
  bukaDb,
  type Bahan,
  type HariLatihan,
  type JadwalLatihan,
  type Jurnal,
  type Kategori,
  type Kebiasaan,
  type Makan,
  type Program,
  type Refleksi,
  type RiwayatTarget,
  type Sesi,
  type Suasana,
  type Target,
  type Transaksi,
} from './db'
import { NAMA_SUASANA } from './jurnal'
import { LAINNYA } from './kategori'
import { persen, perubahanTarget } from './kemajuan'
import { ringkas } from './keuangan'
import { rataProtein, totalProtein } from './makan'
import { awalMinggu, jenisPada, latihanBerriwayat, titikBeban } from './olahraga'
import { ISI_REFLEKSI } from './refleksi'
import { hitungBeruntun, keadaanHari } from './target'

export interface DataReview {
  transaksi: Transaksi[]
  kategori: Kategori[]
  kebiasaan: Kebiasaan[]
  target: Target[]
  riwayatTarget: RiwayatTarget[]
  program: Program[]
  jadwalLatihan: JadwalLatihan[]
  hariLatihan: HariLatihan[]
  sesi: Sesi[]
  makan: Makan[]
  jurnal: Jurnal[]
  bahan: Bahan[]
  budget?: number
  targetProtein?: number
}

const TEMPAT = [
  'transaksi',
  'kategori',
  'kebiasaan',
  'target',
  'riwayatTarget',
  'program',
  'jadwalLatihan',
  'hariLatihan',
  'sesi',
  'makan',
  'jurnal',
  'bahan',
] as const

/** Dibaca dalam satu transaksi, supaya semua angka berasal dari saat yang sama. */
export async function bacaDataReview(): Promise<DataReview> {
  const nama: ((typeof TEMPAT)[number] | 'pengaturan')[] = [...TEMPAT, 'pengaturan']
  const tx = (await bukaDb()).transaction(nama)
  const atur = tx.objectStore('pengaturan')
  const [budget, targetProtein, isi] = await Promise.all([
    atur.get('budgetBulanan'),
    atur.get('targetProtein'),
    Promise.all(TEMPAT.map((n) => tx.objectStore(n).getAll())),
  ])
  return {
    ...(Object.fromEntries(TEMPAT.map((n, i) => [n, isi[i]])) as unknown as DataReview),
    budget: budget?.nilai as number | undefined,
    targetProtein: targetProtein?.nilai as number | undefined,
  }
}

export interface Minggu {
  senin: string
  minggu: string
  /** Hari terakhir yang sudah tiba: hari Minggu, atau hari ini di minggu berjalan. */
  akhir: string
  berjalan: boolean
  /** Senin sampai `akhir`. */
  hari: string[]
}

export function susunMinggu(tanggal: string, hariIni: string): Minggu {
  const senin = awalMinggu(tanggal)
  const minggu = geserHari(senin, 6)
  const berjalan = hariIni <= minggu
  const akhir = berjalan ? hariIni : minggu
  const hari = Array.from({ length: 7 }, (_, i) => geserHari(senin, i)).filter((t) => t <= akhir)
  return { senin, minggu, akhir, berjalan, hari }
}

/** 28 Des – 3 Jan 2027 */
export const namaMinggu = (senin: string) =>
  `${formatTanggalSingkat(senin)} – ${formatTanggalPendek(geserHari(senin, 6))}`

export interface Baris {
  nama: string
  nilai: string
  ket?: string
  /** 0 sampai 1. */
  garis?: number
}

/** Satu bagian review. Tampilan dan teks salinan memakai isi yang sama. */
export interface Bagian {
  judul: string
  utama?: Baris
  baris: Baris[]
  catatan: string[]
  suasana?: { tanggal: string; suasana: Suasana | null }[]
  /** Kalimat sorotan, yang terpenting dulu. */
  sorotan: string[]
  /** Hanya ada kalau bagian ini belum ada datanya di minggu itu. */
  kosong?: string
  /** Potongan untuk ringkasan satu baris di Beranda. */
  singkat?: string
}

const bagianKosong = (judul: string, kosong: string, baris: Baris[] = []): Bagian => ({
  judul,
  baris,
  catatan: [],
  sorotan: [],
  kosong,
})

const kala = (m: Minggu) => (m.berjalan ? 'minggu ini' : 'di minggu itu')

const antara = <T extends { tanggal: string }>(isi: T[], dari: string, sampai: string) =>
  isi.filter((x) => x.tanggal >= dari && x.tanggal <= sampai)

const sebutkan = (nama: string[], batas = 3) =>
  nama.slice(0, batas).join(', ') + (nama.length > batas ? `, dan ${nama.length - batas} lainnya` : '')

/** "naik 20%", atau `null` kalau tidak bisa dihitung. */
function bandingkan(kini: number, lalu: number) {
  if (!lalu) return null
  const p = Math.round(((kini - lalu) * 100) / lalu)
  return p ? `${p > 0 ? 'naik' : 'turun'} ${formatAngka(Math.abs(p))}%` : 'hampir sama'
}

function keuangan(d: DataReview, m: Minggu): Bagian {
  const isi = antara(d.transaksi, m.senin, m.akhir)
  const { keluar, perKategori } = ringkas(isi)

  const bulan = m.akhir.slice(0, 7)
  const sebulan = ringkas(antara(d.transaksi, `${bulan}-01`, m.berjalan ? `${bulan}-31` : m.akhir)).keluar
  const sisa = d.budget ? d.budget - sebulan : undefined
  const barisBudget: Baris[] =
    sisa === undefined
      ? []
      : [
          {
            nama: `Sisa budget ${formatBulan(bulan)}`,
            nilai: sisa < 0 ? `lewat ${formatRupiah(-sisa)}` : formatRupiah(sisa),
            ket: m.berjalan ? undefined : `per ${formatTanggalSingkat(m.akhir)}`,
          },
        ]
  const catatanBudget = sisa === undefined ? ['Budget bulanan belum diisi di Pengaturan.'] : []
  if (!isi.length) {
    return {
      ...bagianKosong('Keuangan', `Belum ada transaksi yang tercatat ${kala(m)}.`, barisBudget),
      catatan: catatanBudget,
    }
  }

  // Mutasi bank di-upload bulanan. Minggu yang mutasinya belum masuk tidak adil dibandingkan dengan
  // minggu yang sudah lengkap. Satu hari terakhir tanpa transaksi bank masih dianggap lengkap.
  const bank = d.transaksi.filter((t) => t.sumber !== 'tunai').reduce((a, t) => (t.tanggal > a ? t.tanggal : a), '')
  const belumLengkap = !!bank && bank < geserHari(m.akhir, -1)
  const seninLalu = geserHari(m.senin, -7)
  const sebanding = !belumLengkap || bank < seninLalu

  const isiLalu = antara(d.transaksi, seninLalu, geserHari(m.senin, -1))
  const keluarLalu = ringkas(antara(isiLalu, seninLalu, geserHari(m.akhir, -7))).keluar
  const selisih = sebanding ? bandingkan(keluar, keluarLalu) : null
  const penuh = m.hari.length === 7
  const hariSama =
    m.hari.length === 1
      ? 'hari Senin minggu lalu'
      : `${formatHariMinggu(dariIso(m.senin))}–${formatHariMinggu(dariIso(m.akhir))} minggu lalu`
  const pembanding = penuh ? 'minggu sebelumnya' : hariSama
  const ket = selisih
    ? `${selisih} ${selisih === 'hampir sama' ? 'dengan' : 'dari'} ${pembanding} (${formatRupiah(keluarLalu)})`
    : !isiLalu.length
      ? 'minggu sebelumnya belum ada catatan'
      : keluarLalu
        ? `belum bisa dibandingkan; ${pembanding} ${formatRupiah(keluarLalu)}`
        : `${pembanding} tidak ada pengeluaran`

  const terbesar = [...perKategori]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, n]): Baris => {
      const nama = (d.kategori.find((k) => k.id === id) ?? d.kategori.find((k) => k.id === LAINNYA))?.nama ?? 'Lainnya'
      return { nama, nilai: formatRupiah(n), garis: n / keluar }
    })
  return {
    judul: 'Keuangan',
    utama: { nama: 'Total pengeluaran', nilai: formatRupiah(keluar), ket },
    baris: [...terbesar, ...barisBudget],
    catatan: [
      ...(belumLengkap
        ? [`Transaksi bank baru tercatat sampai ${formatTanggalPendek(bank)}. Angka ini bisa berubah setelah upload mutasi.`]
        : []),
      ...catatanBudget,
    ],
    sorotan: [
      sisa !== undefined && sisa < 0 ? `Budget ${formatBulan(bulan)} sudah lewat ${formatRupiah(-sisa)}` : '',
      selisih
        ? `Pengeluaran ${selisih} ${selisih === 'hampir sama' ? 'dengan' : 'dari'} ${pembanding}`
        : `Pengeluaran tercatat ${formatRupiah(keluar)}${belumLengkap ? ', mutasi bank belum lengkap' : ''}`,
      terbesar.length > 1
        ? `Pengeluaran terbesar: ${terbesar[0].nama}, ${Math.round(terbesar[0].garis! * 100)}% dari total`
        : '',
    ].filter(Boolean),
    singkat: `Keluar Rp${formatRingkas(keluar)}`,
  }
}

function kebiasaan(d: DataReview, m: Minggu): Bagian {
  const judul = 'Kebiasaan'
  if (!d.kebiasaan.length) return bagianKosong(judul, 'Belum ada kebiasaan.')
  const keadaan = d.kebiasaan.flatMap((k) => m.hari.map((t) => keadaanHari(k, t, m.akhir)))
  const berlaku = keadaan.filter((k) => k !== 'kosong' && k !== 'libur').length
  if (!berlaku) return bagianKosong(judul, `Tidak ada kebiasaan yang berlaku ${kala(m)}.`)
  const selesai = keadaan.filter((k) => k === 'selesai').length
  const p = persen({ nilai: selesai, total: berlaku })
  // Diukur di setiap hari yang dicentang, supaya hitungan yang terputus di akhir minggu tetap terlihat.
  const beruntun = d.kebiasaan
    .map((k) => ({
      nama: k.nama,
      hari: Math.max(
        0,
        ...m.hari.filter((t) => keadaanHari(k, t, m.akhir) === 'selesai').map((t) => hitungBeruntun(k, t)),
      ),
    }))
    .reduce((a, b) => (b.hari > a.hari ? b : a))
  return {
    judul,
    utama: {
      nama: 'Kebiasaan terjaga',
      nilai: `${p}%`,
      ket: `${formatAngka(selesai)} dari ${formatAngka(berlaku)} centang`,
      garis: selesai / berlaku,
    },
    baris: beruntun.hari
      ? [{ nama: 'Beruntun terpanjang', nilai: `${formatAngka(beruntun.hari)} hari`, ket: beruntun.nama }]
      : [],
    catatan: [],
    sorotan: [
      `Kebiasaan terjaga ${p}%, ${formatAngka(selesai)} dari ${formatAngka(berlaku)} centang`,
      beruntun.hari >= 7 ? `${beruntun.nama} sudah ${formatAngka(beruntun.hari)} hari beruntun` : '',
    ].filter(Boolean),
    singkat: `Kebiasaan ${p}%`,
  }
}

function target(d: DataReview, m: Minggu): Bagian {
  const judul = 'Target'
  if (!d.target.length) return bagianKosong(judul, 'Belum ada target.')
  const maju: { nama: string; arah: string }[] = []
  const baris = d.target.flatMap((t): Baris[] => {
    const u = perubahanTarget(d.riwayatTarget, t.id, m.senin, m.akhir)
    if (!u) return []
    const satuan = u.akhir.jenis === 'angka' ? t.satuan : 'tahap'
    const beda = u.awal.jenis === u.akhir.jenis ? u.akhir.nilai - u.awal.nilai : 0
    const [dari, ke] = [persen(u.awal), persen(u.akhir)]
    const arah = beda
      ? `${beda > 0 ? 'naik' : 'turun'} ${formatAngka(Math.abs(beda))} ${satuan}`.trim()
      : dari !== ke
        ? `dari ${dari}% jadi ${ke}%`
        : 'belum berubah'
    if (beda > 0 || (!beda && ke > dari)) maju.push({ nama: t.judul, arah })
    return [
      {
        nama: t.judul,
        nilai: `${ke}%`,
        ket: `${formatAngka(u.akhir.nilai)} dari ${formatAngka(u.akhir.total)} ${satuan}`.trim() +
          `, ${arah} ${u.sejak ? `sejak ${formatTanggalSingkat(u.sejak)}` : kala(m)}`,
        garis: ke / 100,
      },
    ]
  })
  if (!baris.length) {
    const mulai = d.riwayatTarget[0]?.tanggal
    return bagianKosong(
      judul,
      `Kemajuan target belum tercatat ${kala(m)}.${mulai ? ` Riwayatnya mulai disimpan ${formatTanggalPendek(mulai)}.` : ''}`,
    )
  }
  return {
    judul,
    baris,
    catatan: [],
    sorotan: maju.length
      ? [
          maju.length === 1
            ? `Target ${maju[0].nama} ${maju[0].arah}`
            : `${maju.length} target maju: ${sebutkan(maju.map((t) => t.nama))}`,
        ]
      : [],
    singkat: maju.length ? `${maju.length} target maju` : undefined,
  }
}

function olahraga(d: DataReview, m: Minggu): Bagian {
  const judul = 'Olahraga'
  const sesi = antara(d.sesi, m.senin, m.akhir)
  const makan = antara(d.makan, m.senin, m.akhir)
  if (!sesi.length && !makan.length) return bagianKosong(judul, `Belum ada latihan atau makan yang dicatat ${kala(m)}.`)

  const perHari = new Map(d.hariLatihan.map((h) => [h.tanggal, h]))
  const terjadwal = Array.from({ length: 7 }, (_, i) => geserHari(m.senin, i)).filter(
    (t) => jenisPada(t, d.jadwalLatihan, perHari.get(t)) !== 'off',
  ).length

  const { hari, rata } = rataProtein(makan)
  const tercapai = d.targetProtein
    ? m.hari.filter((t) => totalProtein(makan.filter((x) => x.tanggal === t)) >= d.targetProtein!).length
    : undefined

  const sebelum = d.sesi.filter((s) => s.tanggal < m.senin)
  const naik = latihanBerriwayat(sesi, d.program).flatMap(({ id, nama }) => {
    const titik = titikBeban(sesi, id).map((t) => t.beban)
    // Latihan yang baru pertama kali dicatat dibandingkan dengan sesi pertamanya di minggu ini.
    const acuan = titikBeban(sebelum, id).at(-1)?.beban ?? titik[0]
    const puncak = Math.max(...titik)
    return titik.length && puncak > acuan ? [{ nama, acuan, puncak }] : []
  })
  const teksSesi = terjadwal
    ? `${sesi.length} dari ${terjadwal} sesi terjadwal`
    : `${sesi.length} sesi, tidak ada yang terjadwal`
  return {
    judul,
    utama: {
      nama: 'Latihan selesai',
      nilai: `${sesi.length} sesi`,
      ket: terjadwal ? `dari ${terjadwal} yang dijadwalkan` : 'tidak ada yang dijadwalkan',
      garis: terjadwal ? Math.min(1, sesi.length / terjadwal) : undefined,
    },
    baris: [
      ...(hari
        ? [{ nama: 'Rata-rata protein', nilai: `${formatGram(rata)} gram`, ket: `dari ${hari} hari yang dicatat` }]
        : []),
      ...(hari && tercapai !== undefined
        ? [
            {
              nama: 'Target protein tercapai',
              nilai: `${tercapai} dari ${m.hari.length} hari`,
              ket: `target ${formatGram(d.targetProtein!)} gram`,
            },
          ]
        : []),
      ...naik.map((l) => ({ nama: `Beban naik: ${l.nama}`, nilai: `${formatAngka(l.acuan)} jadi ${formatKg(l.puncak)}` })),
    ],
    catatan: [
      hari ? '' : `Makan belum dicatat ${kala(m)}.`,
      hari && tercapai === undefined ? 'Target protein belum diisi di Pengaturan.' : '',
      sesi.length && !naik.length ? 'Belum ada latihan yang bebannya naik.' : '',
    ].filter(Boolean),
    sorotan: [
      hari && tercapai !== undefined ? `Protein tercapai ${tercapai} dari ${m.hari.length} hari` : '',
      sesi.length ? `Latihan selesai ${teksSesi}` : '',
      naik.length ? `Beban naik di ${naik.length} latihan: ${sebutkan(naik.map((l) => l.nama))}` : '',
    ].filter(Boolean),
    singkat: sesi.length ? `Latihan ${sesi.length}${terjadwal ? ` dari ${terjadwal}` : ''}` : undefined,
  }
}

function jurnal(d: DataReview, m: Minggu): Bagian {
  const judul = 'Jurnal'
  const isi = antara(d.jurnal, m.senin, m.akhir)
  if (!isi.length) return bagianKosong(judul, `Belum ada catatan jurnal ${kala(m)}.`)
  const bersuasana = isi.filter((j) => j.suasana)
  const baik = bersuasana.filter((j) => j.suasana! >= 3).length
  return {
    judul,
    utama: { nama: 'Catatan ditulis', nilai: `${isi.length} catatan`, ket: `dari ${m.hari.length} hari` },
    baris: [],
    catatan: bersuasana.length ? [] : [`Suasana hati belum diisi ${kala(m)}.`],
    suasana: Array.from({ length: 7 }, (_, i) => {
      const tanggal = geserHari(m.senin, i)
      return { tanggal, suasana: isi.find((j) => j.tanggal === tanggal)?.suasana ?? null }
    }),
    sorotan: [
      bersuasana.length
        ? `Suasana hati baik atau hebat ${baik} dari ${bersuasana.length} hari yang dicatat`
        : `${isi.length} catatan jurnal ditulis`,
    ],
  }
}

function perpustakaan(d: DataReview, m: Minggu): Bagian {
  const dalam = (t?: string) => !!t && t >= m.senin && t <= m.akhir
  const baru = d.bahan.filter((b) => dalam(b.ditambahkan))
  const tamat = d.bahan.filter((b) => dalam(b.selesaiDibaca))
  if (!baru.length && !tamat.length) {
    return bagianKosong('Perpustakaan', `Belum ada bahan yang ditambahkan atau selesai dibaca ${kala(m)}.`)
  }
  const baris = (nama: string, isi: Bahan[]): Baris => ({
    nama,
    nilai: `${isi.length} bahan`,
    ket: isi.length ? sebutkan(isi.map((b) => `“${b.judul}”`)) : undefined,
  })
  return {
    judul: 'Perpustakaan',
    baris: [baris('Ditambahkan', baru), baris('Selesai dibaca', tamat)],
    catatan: [],
    sorotan: [
      tamat.length ? `${tamat.length} bahan selesai dibaca` : `${baru.length} bahan baru masuk perpustakaan`,
    ],
  }
}

const SOROTAN_MIN = 3
const SOROTAN_MAKS = 5

/** Kalimat terpenting tiap bagian dulu, lalu kalimat keduanya, dan seterusnya. */
function pilihSorotan(bagian: Bagian[]) {
  const terbanyak = Math.max(...bagian.map((b) => b.sorotan.length))
  if (!terbanyak) return []
  const urut = Array.from({ length: terbanyak }, (_, i) => bagian.flatMap((b) => b.sorotan[i] ?? [])).flat()
  const kurang = Math.max(0, SOROTAN_MIN - urut.length)
  return [
    ...urut.slice(0, SOROTAN_MAKS).map((s) => `${s}.`),
    ...bagian.flatMap((b) => b.kosong ?? []).slice(0, kurang),
  ]
}

export interface Review {
  minggu: Minggu
  /** Kosong kalau minggu itu belum ada datanya sama sekali. */
  sorotan: string[]
  bagian: Bagian[]
}

export function susunReview(d: DataReview, tanggal: string, hariIni: string): Review {
  const minggu = susunMinggu(tanggal, hariIni)
  const bagian = [keuangan, kebiasaan, target, olahraga, jurnal, perpustakaan].map((buat) => buat(d, minggu))
  return { minggu, sorotan: pilihSorotan(bagian), bagian }
}

/** Satu baris untuk Beranda. */
export const ringkasanSebaris = (r: Review) =>
  r.bagian.flatMap((b) => b.singkat ?? []).slice(0, 3).join(' · ') || 'Belum ada catatan minggu ini.'

export const SOROTAN_KOSONG = 'Belum cukup data untuk sorotan.'

const teksBaris = (b: Baris) => `- ${b.nama}: ${b.nilai}${b.ket ? ` (${b.ket.replace(/ \((.*)\)$/, ', $1')})` : ''}`

/** Isi review sebagai teks biasa, untuk tombol Salin ringkasan. */
export function teksReview(r: Review, refleksi: Refleksi) {
  const diisi = ISI_REFLEKSI.filter(({ kunci }) => refleksi[kunci].trim())
  const potongan = [
    [`Weekly review ${namaMinggu(r.minggu.senin)}`, r.minggu.berjalan ? 'Angka sementara, minggu masih berjalan.' : ''],
    ['Sorotan', ...(r.sorotan.length ? r.sorotan.map((s) => `- ${s}`) : [SOROTAN_KOSONG])],
    ...r.bagian.map((b) => [
      b.judul,
      b.utama ? teksBaris(b.utama) : '',
      ...b.baris.map(teksBaris),
      b.suasana?.some((s) => s.suasana)
        ? `- Suasana hati: ${b.suasana
            .map((s) => `${formatHariMinggu(dariIso(s.tanggal))} ${s.suasana ? NAMA_SUASANA[s.suasana] : '-'}`)
            .join(', ')}`
        : '',
      ...[b.kosong ?? '', ...b.catatan].filter(Boolean).map((c) => `- ${c}`),
    ]),
    ['Refleksi', ...(diisi.length ? diisi.map(({ kunci, nama }) => `${nama}:\n${refleksi[kunci].trim()}`) : ['Belum diisi.'])],
  ]
  return potongan.map((p) => p.filter(Boolean).join('\n')).join('\n\n')
}
