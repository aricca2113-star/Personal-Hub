import {
  dariIso,
  formatAngka,
  formatBulan,
  formatGram,
  formatHariMinggu,
  formatHariPanjang,
  formatKg,
  formatTanggalPendek,
  formatWaktu,
  geserBulan,
  geserHari,
} from '../format'
import { bukaDb, type Bahan, type Refleksi, type Suasana, type Transaksi } from './db'
import { NAMA_SUASANA } from './jurnal'
import { namaKategori, PINDAH } from './kategori'
import { keadaanTarget, persentase } from './kemajuan'
import { ringkas } from './keuangan'
import { rataProtein, totalProtein, WAKTU_MAKAN } from './makan'
import { awalMinggu, JENIS_LATIHAN, latihanBerriwayat, NAMA_JENIS, titikBeban } from './olahraga'
import { JENIS_BAHAN, semuaLabel } from './pustaka'
import { ISI_REFLEKSI } from './refleksi'
import { bacaDataReview, namaMinggu, susunReview, type DataReview } from './review'
import { hariTerakhir, hitungBeruntun, keadaanHari, type KeadaanHari } from './target'

export type Rentang = 'bulan' | 'tiga' | 'semua'
export const RENTANG: { id: Rentang; nama: string }[] = [
  { id: 'bulan', nama: 'Bulan ini' },
  { id: 'tiga', nama: '3 bulan terakhir' },
  { id: 'semua', nama: 'Semua' },
]

export type BagianEkspor = 'keuangan' | 'target' | 'olahraga' | 'jurnal' | 'perpustakaan' | 'review'
export const BAGIAN_EKSPOR: { id: BagianEkspor; nama: string; ket: string }[] = [
  { id: 'keuangan', nama: 'Keuangan', ket: 'Transaksi, kategori, dan budget' },
  { id: 'target', nama: 'Target dan kebiasaan', ket: 'Kemajuan target dan centang harian' },
  { id: 'olahraga', nama: 'Olahraga dan makan', ket: 'Sesi latihan, beban, dan protein' },
  { id: 'jurnal', nama: 'Jurnal', ket: 'Isi catatan dan suasana hati' },
  { id: 'perpustakaan', nama: 'Perpustakaan', ket: 'Bahan, poin penting, dan ringkasan' },
  { id: 'review', nama: 'Weekly review', ket: 'Ringkasan tiap minggu dari semua bagian, dan refleksi' },
]

export interface DataEkspor extends DataReview {
  refleksi: Refleksi[]
}

export async function bacaDataEkspor(): Promise<DataEkspor> {
  const [data, refleksi] = await Promise.all([bacaDataReview(), bukaDb().then((db) => db.getAll('refleksi'))])
  return { ...data, refleksi }
}

export const namaFileEkspor = (hariIni: string) => `personal-hub-untuk-claude-${hariIni}.md`

interface Batas {
  /** Kosong = dari awal. */
  dari: string
  hariIni: string
  dalam: (tanggal: string) => boolean
}

function susunBatas(rentang: Rentang, hariIni: string): Batas {
  const bulan = hariIni.slice(0, 7)
  if (rentang === 'semua') return { dari: '', hariIni, dalam: () => true }
  const dari = `${rentang === 'bulan' ? bulan : geserBulan(bulan, -2)}-01`
  // Pengeluaran tunai boleh bertanggal besok, jadi bulan berjalan diambil utuh seperti di halaman Keuangan.
  return { dari, hariIni, dalam: (t) => t >= dari && t <= `${bulan}-31` }
}

/** Isi pemilik bisa memuat garis tegak atau ganti baris, yang akan merusak tabel. */
const sel = (isi: string | number | undefined) =>
  (typeof isi === 'number' ? formatAngka(isi) : (isi ?? ''))
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\s*\n\s*/g, '<br>') || '-'

const tabel = (kepala: string[], baris: (string | number | undefined)[][]) =>
  [kepala, kepala.map(() => '---'), ...baris]
    .map((b, i) => `| ${(i === 1 ? (b as string[]) : b.map(sel)).join(' | ')} |`)
    .join('\n')

const daftar = (isi: (string | false)[]) =>
  isi
    .filter(Boolean)
    .map((t) => `- ${t}`)
    .join('\n')

const KOSONG = 'Belum ada data di rentang ini.'
const tanggalHari = (t: string) => `${t} (${formatHariMinggu(dariIso(t))})`
const paling = (tanggal: string[]) => tanggal.reduce((a, t) => (!a || t < a ? t : a), '')

/** Nomor rekening dan nomor HP di nama transaksi cukup empat angka terakhirnya. */
const samarkan = (teks = '') => teks.replace(/\d{8,}/g, (n) => `…${n.slice(-4)}`)

function kelompok<T>(isi: T[], kunci: (x: T) => string) {
  const m = new Map<string, T[]>()
  for (const x of isi) {
    const k = kunci(x)
    const lama = m.get(k)
    if (lama) lama.push(x)
    else m.set(k, [x])
  }
  return m
}

function rentangHari(dari: string, sampai: string) {
  const hari: string[] = []
  for (let t = dari; t && t <= sampai; t = geserHari(t, 1)) hari.push(t)
  return hari
}

function keuangan(d: DataEkspor, b: Batas): string[] {
  const isi = d.transaksi
    .filter((t) => b.dalam(t.tanggal))
    .sort((x, y) => `${x.tanggal} ${x.jam ?? ''}`.localeCompare(`${y.tanggal} ${y.jam ?? ''}`))
  const budget = d.budget ? `Rp${formatAngka(d.budget)}` : 'belum diisi'
  if (!isi.length) return [daftar([`Budget bulanan: ${budget}`]), KOSONG]

  const total = ringkas(isi)
  const perBulan = kelompok(isi, (t) => t.tanggal.slice(0, 7))
  const kategori = d.kategori.filter((k) => k.id !== PINDAH).sort((x, y) => x.urutan - y.urutan)
  const nama = (t: Transaksi) => namaKategori(t.kategori, d.kategori)
  const keluarPer = (transaksi: Transaksi[], kategori: string) =>
    ringkas(transaksi.filter((t) => t.jumlah < 0 && t.kategori !== PINDAH && nama(t) === kategori)).keluar

  return [
    daftar([
      `Jumlah transaksi: ${formatAngka(isi.length)}`,
      `Total keluar: Rp${formatAngka(total.keluar)}`,
      `Total masuk: Rp${formatAngka(total.masuk)}`,
      `Pindah dana yang tidak dihitung: ${formatAngka(total.jumlahPindah)} transaksi`,
      `Budget bulanan yang berlaku sekarang: ${budget}`,
    ]),
    '### Per bulan (Rp)',
    tabel(
      ['Bulan', 'Keluar', 'Masuk', 'Sisa budget'],
      [...perBulan].map(([bulan, t]) => {
        const r = ringkas(t)
        return [formatBulan(bulan), r.keluar, r.masuk, d.budget ? d.budget - r.keluar : undefined]
      }),
    ),
    '### Pengeluaran per kategori (Rp)',
    tabel(
      ['Bulan', ...kategori.map((k) => k.nama)],
      [
        ['Budget per bulan', ...kategori.map((k) => k.budget)],
        ...[...perBulan].map(([bulan, t]) => [formatBulan(bulan), ...kategori.map((k) => keluarPer(t, k.nama))]),
      ],
    ),
    '### Rincian transaksi (jumlah dalam Rp)',
    tabel(
      ['Tanggal', 'Jam', 'Nama', 'Jumlah', 'Kategori', 'Sumber', 'Keterangan'],
      isi.map((t) => [
        t.tanggal,
        t.jam,
        samarkan(t.nama),
        t.jumlah,
        nama(t),
        t.sumber === 'tunai' ? 'Tunai' : ['Bank Jago', t.kantong].filter(Boolean).join(', '),
        samarkan([t.rincian, t.catatan].filter(Boolean).join('. ')),
      ]),
    ),
  ]
}

const TANDA: Record<KeadaanHari, string> = { selesai: 'ya', terlewat: 'tidak', menunggu: 'belum', libur: '-', kosong: '-' }

function target(d: DataEkspor, b: Batas): string[] {
  const keadaan = (k: ReturnType<typeof keadaanTarget>, satuan: string) =>
    `${formatAngka(k.nilai)} dari ${formatAngka(k.total)} ${k.jenis === 'angka' ? satuan : 'tahap'}`.trim()
  const bertahap = d.target.filter((t) => t.jenis === 'tahap')
  const riwayat = d.riwayatTarget.filter((r) => b.dalam(r.tanggal))
  const judul = new Map(d.target.map((t) => [t.id, t]))

  const mulai = paling(d.kebiasaan.flatMap((k) => [k.jadwal[0]?.sejak ?? '', k.centang[0] ?? '']).filter(Boolean))
  const hari = rentangHari(mulai > b.dari ? mulai : b.dari, b.hariIni)
  const centang = d.kebiasaan.map((k) => hari.map((t) => keadaanHari(k, t, b.hariIni)))

  return [
    '### Target (keadaan sekarang)',
    d.target.length
      ? tabel(
          ['Target', 'Kemajuan', 'Persen', 'Tenggat', 'Catatan'],
          d.target.map((t) => [t.judul, keadaan(keadaanTarget(t), t.satuan), `${persentase(t)}%`, t.tenggat, t.catatan]),
        )
      : 'Belum ada target.',
    ...(bertahap.length
      ? [
          '### Tahap tiap target',
          tabel(
            ['Target', 'Tahap', 'Selesai'],
            bertahap.flatMap((t) => t.tahap.map((x) => [t.judul, x.nama, x.selesai ? 'ya' : 'belum'])),
          ),
        ]
      : []),
    ...(riwayat.length
      ? [
          '### Riwayat kemajuan target di rentang ini',
          tabel(
            ['Tanggal', 'Target', 'Dari', 'Jadi'],
            riwayat.map((r) => {
              const t = judul.get(r.target)
              return [r.tanggal, t?.judul, keadaan(r.awal, t?.satuan ?? ''), keadaan(r.akhir, t?.satuan ?? '')]
            }),
          ),
        ]
      : []),
    '### Kebiasaan di rentang ini',
    d.kebiasaan.length
      ? tabel(
          ['Kebiasaan', 'Hari berlaku', 'Target terkait', 'Selesai', 'Dari', 'Persen', 'Beruntun sekarang'],
          d.kebiasaan.map((k, i) => {
            const selesai = centang[i].filter((x) => x === 'selesai').length
            const berlaku = centang[i].filter((x) => x !== 'libur' && x !== 'kosong').length
            const pilihan = hariTerakhir(k)
            return [
              k.nama,
              pilihan.length === 7
                ? 'Setiap hari'
                : [1, 2, 3, 4, 5, 6, 0].filter((h) => pilihan.includes(h)).map(formatHariPanjang).join(', '),
              judul.get(k.target ?? '')?.judul,
              `${formatAngka(selesai)} hari`,
              `${formatAngka(berlaku)} hari`,
              berlaku ? `${Math.floor((selesai * 100) / berlaku)}%` : undefined,
              `${formatAngka(hitungBeruntun(k, b.hariIni))} hari`,
            ]
          }),
        )
      : 'Belum ada kebiasaan.',
    ...(d.kebiasaan.length && hari.length
      ? [
          '### Centang kebiasaan per hari',
          tabel(
            ['Tanggal', ...d.kebiasaan.map((k) => k.nama)],
            hari.map((t, i) => [tanggalHari(t), ...centang.map((c) => TANDA[c[i]])]),
          ),
        ]
      : []),
  ]
}

function olahraga(d: DataEkspor, b: Batas): string[] {
  const sesi = d.sesi.filter((s) => b.dalam(s.tanggal))
  const makan = d.makan.filter((m) => b.dalam(m.tanggal))
  const perHari = kelompok(makan, (m) => m.tanggal)
  // Hari yang tidak dicatat dihitung belum tercapai, sejak pertama kali makan dicatat.
  const mulai = paling(d.makan.map((m) => m.tanggal))
  const hari = mulai ? rentangHari(mulai > b.dari ? mulai : b.dari, b.hariIni) : []
  const tercapai = (t: string) => !!d.targetProtein && totalProtein(perHari.get(t) ?? []) >= d.targetProtein
  const { hari: dicatat, rata } = rataProtein(makan)
  const jadwal = [1, 2, 3, 4, 5, 6, 0].map(
    (h) => `${formatHariPanjang(h)} ${NAMA_JENIS[d.jadwalLatihan.find((j) => j.hari === h)?.jenis ?? 'off']}`,
  )
  return [
    daftar([
      `Sesi latihan: ${formatAngka(sesi.length)} (${JENIS_LATIHAN.map((j) => `${NAMA_JENIS[j]} ${formatAngka(sesi.filter((s) => s.jenis === j).length)}`).join(', ')})`,
      `Jadwal mingguan sekarang: ${jadwal.join(', ')}`,
      `Target protein sekarang: ${d.targetProtein ? `${formatGram(d.targetProtein)} gram per hari` : 'belum diisi'}`,
      dicatat > 0 && `Rata-rata protein: ${formatGram(rata)} gram per hari, dari ${formatAngka(dicatat)} hari yang dicatat`,
      !!d.targetProtein &&
        hari.length > 0 &&
        `Target protein tercapai: ${formatAngka(hari.filter(tercapai).length)} dari ${formatAngka(hari.length)} hari`,
    ]),
    ...(sesi.length
      ? [
          '### Kemajuan beban per latihan',
          tabel(
            ['Latihan', 'Berapa sesi', 'Beban pertama', 'Beban terakhir', 'Beban tertinggi'],
            latihanBerriwayat(sesi, d.program).map(({ id, nama }) => {
              const titik = titikBeban(sesi, id).map((t) => t.beban)
              return [
                nama,
                sesi.filter((s) => s.latihan.some((l) => l.id === id)).length,
                ...(titik.length ? [titik[0], titik.at(-1)!, Math.max(...titik)].map(formatKg) : ['', '', '']),
              ]
            }),
          ),
          '### Rincian sesi latihan',
          tabel(
            ['Tanggal', 'Jenis', 'Latihan (set × repetisi, beban)'],
            sesi.map((s) => [
              tanggalHari(s.tanggal),
              NAMA_JENIS[s.jenis],
              s.latihan.map((l) => `${l.nama} ${l.set} × ${l.repetisi}, ${formatKg(l.beban)}`).join('; '),
            ]),
          ),
        ]
      : ['Belum ada sesi latihan di rentang ini.']),
    ...(makan.length
      ? [
          '### Makan per hari (angka di dalam kurung adalah gram protein)',
          tabel(
            ['Tanggal', 'Total protein (gram)', 'Target tercapai', ...WAKTU_MAKAN.map((w) => w.nama)],
            hari
              .filter((t) => perHari.has(t))
              .map((t) => {
                const isi = perHari.get(t)!
                return [
                  tanggalHari(t),
                  formatGram(totalProtein(isi)),
                  d.targetProtein ? (tercapai(t) ? 'ya' : 'tidak') : undefined,
                  ...WAKTU_MAKAN.map(({ waktu }) =>
                    isi
                      .filter((m) => m.waktu === waktu)
                      .map((m) => `${m.nama} ${formatGram(m.porsi)} × ${m.satuan} (${formatGram(m.protein * m.porsi)})`)
                      .join('; '),
                  ),
                ]
              }),
          ),
        ]
      : ['Belum ada catatan makan di rentang ini.']),
  ]
}

const TINGKAT: Suasana[] = [1, 2, 3, 4]

function jurnal(d: DataEkspor, b: Batas): string[] {
  const isi = d.jurnal.filter((j) => b.dalam(j.tanggal))
  if (!isi.length) return [KOSONG]
  const hitung = (semua: typeof isi, n: Suasana) => semua.filter((j) => j.suasana === n).length
  return [
    daftar([
      `Jumlah catatan: ${formatAngka(isi.length)}`,
      `Suasana hati: ${TINGKAT.map((n) => `${NAMA_SUASANA[n]} ${formatAngka(hitung(isi, n))}`).join(', ')}`,
    ]),
    '### Suasana hati per bulan (jumlah hari)',
    tabel(
      ['Bulan', 'Catatan', ...TINGKAT.map((n) => NAMA_SUASANA[n])],
      [...kelompok(isi, (j) => j.tanggal.slice(0, 7))].map(([bulan, j]) => [
        formatBulan(bulan),
        j.length,
        ...TINGKAT.map((n) => hitung(j, n)),
      ]),
    ),
    '### Catatan harian',
    tabel(
      ['Tanggal', 'Suasana hati', 'Catatan'],
      isi.map((j) => [tanggalHari(j.tanggal), j.suasana ? NAMA_SUASANA[j.suasana] : undefined, j.teks]),
    ),
  ]
}

const NAMA_STATUS: Record<Bahan['status'], string> = { belum: 'Belum dibaca', sedang: 'Sedang dibaca', selesai: 'Selesai dibaca' }

/** Diberi tanda kutip di tiap baris, supaya judul di dalam catatan pemilik tidak tercampur dengan judul file ini. */
const kutip = (teks: string) => teks.trim().split('\n').map((b) => `> ${b}`.trimEnd()).join('\n')

function perpustakaan(d: DataEkspor, b: Batas): string[] {
  const isi = d.bahan.filter((x) => b.dalam(x.ditambahkan) || (x.selesaiDibaca && b.dalam(x.selesaiDibaca)))
  if (!isi.length) return [KOSONG]
  const label = semuaLabel(isi)
  return [
    daftar([
      `Jumlah bahan: ${formatAngka(isi.length)}`,
      ...Object.entries(NAMA_STATUS).map(([id, nama]) => `${nama}: ${formatAngka(isi.filter((x) => x.status === id).length)}`),
      label.length > 0 &&
        `Label: ${label.map((l) => `${l} ${formatAngka(isi.filter((x) => x.label.includes(l)).length)}`).join(', ')}`,
    ]),
    '### Daftar bahan',
    tabel(
      ['Judul', 'Penulis', 'Tahun', 'Jenis', 'Terbitan', 'Label', 'Status', 'Ditambahkan', 'Selesai dibaca', 'Sumber'],
      isi.map((x) => [
        x.judul,
        x.penulis.map((p) => p.nama).join('; '),
        x.tahun,
        JENIS_BAHAN.find((j) => j.id === x.jenis)?.nama,
        x.terbitan,
        x.label.join(', '),
        NAMA_STATUS[x.status],
        x.ditambahkan,
        x.selesaiDibaca,
        x.sumber,
      ]),
    ),
    ...isi
      .filter((x) => x.poin || x.ringkasan)
      .flatMap((x) => [
        `### Catatan bahan: ${x.judul.replace(/\s+/g, ' ')}`,
        ...(x.poin ? ['Poin penting:', kutip(x.poin)] : []),
        ...(x.ringkasan ? ['Ringkasan:', kutip(x.ringkasan)] : []),
      ]),
  ]
}

function review(d: DataEkspor, b: Batas): string[] {
  const mulai = paling([
    ...[d.transaksi, d.sesi, d.makan, d.jurnal, d.riwayatTarget].flatMap((isi) => isi.map((x) => x.tanggal)),
    ...d.bahan.map((x) => x.ditambahkan),
    ...d.refleksi.map((r) => r.minggu),
    ...d.kebiasaan.flatMap((k) => k.centang[0] ?? []),
  ])
  if (!mulai) return [KOSONG]
  const refleksi = new Map(d.refleksi.map((r) => [r.minggu, r]))
  const minggu = []
  for (let senin = awalMinggu(mulai > b.dari ? mulai : b.dari); senin <= b.hariIni; senin = geserHari(senin, 7)) {
    const r = susunReview(d, senin, b.hariIni)
    if (r.sorotan.length || refleksi.has(senin)) minggu.push({ senin, r, tulisan: refleksi.get(senin) })
  }
  if (!minggu.length) return [KOSONG]
  const diisi = minggu.filter((m) => m.tulisan)
  return [
    daftar([
      `Jumlah minggu: ${formatAngka(minggu.length)}`,
      `Refleksi diisi: ${formatAngka(diisi.length)} minggu`,
      'Minggu ditulis utuh Senin sampai Minggu, jadi minggu pertama bisa memuat beberapa hari sebelum rentang ini.',
    ]),
    '### Angka tiap minggu',
    tabel(
      ['Minggu', 'Pengeluaran', 'Kebiasaan terjaga', 'Latihan', 'Protein tercapai', 'Catatan jurnal', 'Sorotan'],
      minggu.map(({ senin, r }) => {
        const bagian = (judul: string) => r.bagian.find((x) => x.judul === judul)
        return [
          namaMinggu(senin) + (r.minggu.berjalan ? ' (masih berjalan)' : ''),
          bagian('Keuangan')?.utama?.nilai,
          bagian('Kebiasaan')?.utama?.nilai,
          bagian('Olahraga')?.utama?.nilai,
          bagian('Olahraga')?.baris.find((x) => x.nama === 'Target protein tercapai')?.nilai,
          bagian('Jurnal')?.utama?.nilai,
          r.sorotan.join(' '),
        ]
      }),
    ),
    ...(diisi.length
      ? [
          '### Refleksi',
          tabel(
            ['Minggu', ...ISI_REFLEKSI.map((i) => i.nama)],
            diisi.map(({ senin, tulisan }) => [namaMinggu(senin), ...ISI_REFLEKSI.map((i) => tulisan![i.kunci])]),
          ),
        ]
      : []),
  ]
}

const SUSUN: Record<BagianEkspor, (d: DataEkspor, b: Batas) => string[]> = {
  keuangan,
  target,
  olahraga,
  jurnal,
  perpustakaan,
  review,
}

/** Cara membaca tiap bagian, hanya ditulis untuk bagian yang disertakan. */
const CARA_BACA: Record<BagianEkspor, string> = {
  keuangan:
    'Keuangan: jumlah negatif adalah uang keluar, positif uang masuk. Pindah dana (antar kantong, antar rekening sendiri, isi saldo, dan tarik tunai) ada di rincian tetapi tidak masuk total. Tabungan dan investasi dihitung sebagai pengeluaran. Budget memakai angka yang berlaku sekarang, juga untuk bulan-bulan lama.',
  target:
    'Target dan kebiasaan: target ditulis dengan keadaan sekarang, walau rentangnya lebih pendek. Di tabel centang, "ya" = dikerjakan, "tidak" = terlewat, "belum" = hari ini belum dicentang, "-" = kebiasaan tidak berlaku hari itu atau belum dibuat.',
  olahraga:
    'Olahraga dan makan: beban dan repetisi dicatat satu angka per latihan, bukan per set. Angka protein sebagian adalah perkiraan. Hari tanpa catatan makan dihitung belum mencapai target protein, tetapi tidak ikut rata-rata.',
  jurnal: 'Jurnal: satu catatan per hari. Suasana hati punya 4 tingkat, dari yang terendah: Buruk, Kurang, Baik, Hebat.',
  perpustakaan:
    'Perpustakaan: hanya bahan yang ditambahkan atau selesai dibaca di rentang ini. File aslinya tidak disertakan, hanya data sumber dan catatan.',
  review: 'Weekly review: ringkasan otomatis tiap minggu dari semua bagian, dan refleksi yang ditulis sendiri.',
}

export function buatEkspor(d: DataEkspor, pilihan: { rentang: Rentang; bagian: BagianEkspor[] }, saat: Date, hariIni: string) {
  const b = susunBatas(pilihan.rentang, hariIni)
  const bagian = BAGIAN_EKSPOR.filter((x) => pilihan.bagian.includes(x.id))
  const teksRentang = b.dari
    ? `${formatTanggalPendek(b.dari)} sampai ${formatTanggalPendek(hariIni)}`
    : `semua data sampai ${formatTanggalPendek(hariIni)}`
  return [
    '# Data Personal Hub',
    'Catatan pribadi satu orang dari aplikasi Personal Hub: keuangan, target, kebiasaan, olahraga, makan, jurnal, dan bacaan. File ini berisi data pribadi.',
    daftar([
      `Dibuat: ${formatWaktu(saat)}`,
      `Rentang: ${teksRentang}`,
      `Bagian yang disertakan: ${bagian.map((x) => x.nama).join(', ')}`,
    ]),
    '## Cara membaca file ini',
    daftar([
      'Tiap bagian diawali ringkasan angka, lalu tabel rincian.',
      'Tanggal ditulis tahun-bulan-hari, misalnya 2026-12-31. Angka memakai cara Indonesia: titik untuk ribuan, koma untuk desimal.',
      'Tanda "-" berarti kosong atau tidak diisi, dan <br> berarti ganti baris.',
      'Tulisan yang belum disimpan (draf) tidak disertakan.',
      ...bagian.map((x) => CARA_BACA[x.id]),
    ]),
    ...bagian.flatMap((x) => [`## ${x.nama}`, ...SUSUN[x.id](d, b)]),
  ]
    .join('\n\n')
    .concat('\n')
}

/** Pertanyaan yang memakai lebih dari satu bagian. */
const GABUNGAN: { perlu: BagianEkspor[]; teks: string }[] = [
  {
    perlu: ['olahraga', 'jurnal'],
    teks: 'Apakah suasana hatiku lebih baik di hari latihan? Bandingkan hari latihan dengan hari tanpa latihan, dan sebutkan berapa hari datanya.',
  },
  {
    perlu: ['keuangan', 'jurnal'],
    teks: 'Apakah pengeluaranku lebih besar di hari suasana hatiku buruk? Tunjukkan angkanya, dan bilang kalau datanya belum cukup.',
  },
]
const PERTANYAAN: Record<BagianEkspor, string[]> = {
  keuangan: [
    'Ke mana uangku paling banyak keluar, dan tiga pengeluaran mana yang paling mudah dikurangi tanpa mengubah banyak hal?',
    'Buatkan usulan budget per kategori untuk bulan depan berdasarkan pengeluaranku di file ini.',
    'Pengeluaran kecil apa yang sering berulang, dan berapa totalnya kalau dijumlahkan?',
    'Di hari apa aku paling banyak belanja, dan apa polanya?',
    'Adakah transaksi yang kategorinya tampak keliru? Buat daftarnya.',
  ],
  target: [
    'Target mana yang tertinggal dari tenggatnya, dan apa langkah terkecil yang bisa kukerjakan minggu depan?',
    'Kebiasaan mana yang paling sering terlewat, dan di hari apa biasanya?',
    'Kebiasaan mana yang sebaiknya kukurangi atau kugabung supaya lebih mudah dijaga?',
    'Dengan kecepatan sekarang, kapan tiap targetku kira-kira tercapai?',
    'Bantu aku memecah target yang paling lambat jadi tahap-tahap kecil.',
  ],
  olahraga: [
    'Latihan mana yang bebannya belum naik akhir-akhir ini, dan apa yang bisa kucoba?',
    'Seberapa sering target proteinku tercapai, dan makanan apa yang paling membantu?',
    'Apakah latihan Push, Pull, dan Leg-ku seimbang? Kalau belum, sarankan perbaikan jadwalnya.',
    'Waktu makan mana yang proteinnya paling rendah? Beri tiga contoh tambahan yang sederhana.',
    'Ringkas kemajuan latihanku dalam satu paragraf dan satu tabel.',
  ],
  jurnal: [
    'Hal apa yang paling sering muncul di jurnalku saat suasana hatiku baik, dan saat buruk?',
    'Ringkas isi jurnalku jadi lima poin yang paling penting.',
    'Bagaimana suasana hatiku berubah dari waktu ke waktu?',
    'Masalah apa yang berulang di jurnalku dan belum selesai?',
    'Berdasarkan jurnalku, tulis tiga pertanyaan yang sebaiknya kurenungkan.',
  ],
  perpustakaan: [
    'Dari bahan yang sudah kubaca, apa benang merahnya, dan topik apa yang belum tercakup?',
    'Bahan mana yang sebaiknya kubaca lebih dulu, dan kenapa?',
    'Kelompokkan bahan-bahanku per tema, dengan satu kalimat untuk tiap tema.',
    'Bandingkan poin penting dari bahan yang membahas topik yang sama. Di mana mereka berbeda pendapat?',
    'Susun kerangka tinjauan pustaka dari bahan di file ini.',
  ],
  review: [
    'Minggu mana yang paling baik dan paling berat, dan apa yang membedakannya?',
    'Fokus apa yang berulang kali kutulis di refleksi tetapi belum terlihat hasilnya?',
    'Sarankan satu hal untuk dilanjutkan dan satu hal untuk diubah minggu depan, dengan alasannya dari data ini.',
    'Apa yang membaik dan memburuk dari minggu ke minggu?',
    'Buatkan ringkasan satu halaman dari semua weekly review ini.',
  ],
}

/** Lima pertanyaan yang bisa dijawab dari bagian yang dipilih, bergantian antar bagian. */
export function contohPertanyaan(bagian: BagianEkspor[]) {
  const dipilih = BAGIAN_EKSPOR.map((b) => b.id).filter((id) => bagian.includes(id))
  return [
    ...GABUNGAN.filter((g) => g.perlu.every((p) => bagian.includes(p))).slice(0, 1).map((g) => g.teks),
    ...[0, 1, 2, 3, 4].flatMap((i) => dipilih.map((id) => PERTANYAAN[id][i])),
  ].slice(0, 5)
}
