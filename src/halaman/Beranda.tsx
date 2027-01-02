import { useState } from 'react'
import { BookOpen, ChevronRight, Download, Settings, Utensils, Wallet } from 'lucide-react'
import { hariTanpaBackup } from '../data/backup'
import { ringkas } from '../data/keuangan'
import { totalProtein } from '../data/makan'
import { awalMinggu, idSesi, jenisPada, NAMA_JENIS } from '../data/olahraga'
import { ringkasanSebaris, susunReview } from '../data/review'
import { berlaku } from '../data/target'
import { bacaBackupTerakhir, bacaMulai, simpanFileBackup, teksTerkirim } from '../file'
import { dariIso, formatAngka, formatGram, formatTanggal, geserHari, isoBulan, isoTanggal } from '../format'
import {
  useDataReview,
  useDrafJurnal,
  useDrafRefleksi,
  useHariIni,
  useHariLatihan,
  useJadwalLatihan,
  useKebiasaan,
  useMakan,
  usePengaturan,
  useProgram,
  useRefleksi,
  useSesi,
  useTransaksi,
} from '../kait'
import { GAGAL_BACKUP, GagalBaca, Garis, Pesan, SisaBudget, type Kabar } from '../komponen'
import { CentangKebiasaan } from './Target'

export default function Beranda() {
  const hari = useHariIni()
  const hariIni = isoTanggal(hari)
  const budget = usePengaturan('budgetBulanan')
  const transaksi = useTransaksi(isoBulan(hari))

  return (
    <div className="beranda">
      <header className="kepala">
        <h1>{formatTanggal(hari)}</h1>
        <a className="tombol-ikon" href="#/pengaturan" aria-label="Pengaturan">
          <Settings size={22} aria-hidden />
        </a>
      </header>

      <section className="kartu utama">
        <h2>Sisa budget bulan ini</h2>
        {transaksi && budget !== undefined && <SisaBudget keluar={ringkas(transaksi).keluar} budget={budget} />}
        {transaksi === null && <GagalBaca />}
      </section>

      <div className="dua-kolom rapat">
        <KebiasaanHariIni hariIni={hariIni} />
        <OlahragaHariIni hariIni={hariIni} />
      </div>

      <DrafJurnal />
      <PengingatBackup hariIni={hariIni} />

      <div className="aksi-cepat">
        <a href="#/catat">
          <Wallet size={22} aria-hidden />
          Catat pengeluaran
        </a>
        <a href={`#/tulis/${hariIni}`}>
          <BookOpen size={22} aria-hidden />
          Tulis jurnal
        </a>
        <a href="#/olahraga/makan">
          <Utensils size={22} aria-hidden />
          Catat makan
        </a>
      </div>

      <KartuReview hariIni={hariIni} />
    </div>
  )
}

function DrafJurnal() {
  const draf = useDrafJurnal()
  if (!draf?.length) return null
  const satu = draf.length === 1
  return (
    <section className="kartu daftar">
      <a href={satu ? `#/tulis/${draf[0].tanggal}` : '#/jurnal'}>
        <span>
          {satu ? 'Jurnal belum disimpan' : `${draf.length} jurnal belum disimpan`}
          <small>{satu ? formatTanggal(dariIso(draf[0].tanggal)) : 'Ketuk untuk melanjutkan'}</small>
        </span>
        <ChevronRight size={20} aria-hidden className="redup" />
      </a>
    </section>
  )
}

function PengingatBackup({ hariIni }: { hariIni: string }) {
  const [terakhir, setTerakhir] = useState(bacaBackupTerakhir)
  const [mulai] = useState(bacaMulai)
  const [kabar, setKabar] = useState<Kabar>(null)
  const hari = hariTanpaBackup(terakhir ?? mulai, hariIni)
  if (hari === null && !kabar) return null
  return (
    <section className="kartu">
      {hari !== null && (
        <div className="pengingat">
          <p>{terakhir ? `Backup terakhir ${formatAngka(hari)} hari lalu` : 'Belum pernah backup di perangkat ini'}</p>
          <button
            className="tombol kedua"
            onClick={() =>
              simpanFileBackup().then(
                ({ nama, dibuat }) => {
                  setTerakhir(dibuat)
                  setKabar({ jenis: 'sukses', teks: teksTerkirim(nama) })
                },
                () => setKabar(GAGAL_BACKUP),
              )
            }
          >
            <Download size={20} aria-hidden />
            Simpan backup
          </button>
        </div>
      )}
      <Pesan kabar={kabar} />
    </section>
  )
}

function KartuReview({ hariIni }: { hariIni: string }) {
  const data = useDataReview()
  const refleksi = useRefleksi()
  const draf = useDrafRefleksi()
  const senin = awalMinggu(hariIni)
  const lalu = geserHari(senin, -7)
  const ajak = hariIni === senin && refleksi && draf && !refleksi.some((r) => r.minggu === lalu)
  return (
    <section className="kartu daftar">
      <a href="#/review">
        <span>
          Weekly review
          <small>
            {data === null ? 'Data tidak bisa dibaca.' : data ? ringkasanSebaris(susunReview(data, hariIni, hariIni)) : '…'}
          </small>
        </span>
        <ChevronRight size={20} aria-hidden className="redup" />
      </a>
      {ajak && (
        <a className="ajakan" href={`#/review/${lalu}`}>
          <span>
            {draf.some((r) => r.minggu === lalu) ? 'Lanjutkan refleksi minggu lalu' : 'Isi refleksi minggu lalu'}
          </span>
          <ChevronRight size={20} aria-hidden />
        </a>
      )}
    </section>
  )
}

function OlahragaHariIni({ hariIni }: { hariIni: string }) {
  const program = useProgram()
  const jadwal = useJadwalLatihan()
  const hari = useHariLatihan()
  const sesi = useSesi()
  const makan = useMakan(hariIni, hariIni)
  const target = usePengaturan('targetProtein')
  const gagal = [program, jadwal, hari, sesi, makan].includes(null)
  const siap = program && jadwal && hari && sesi && makan && target !== undefined
  if (!siap) return <section className="kartu utama">{gagal && <GagalBaca />}</section>

  const jenis = jenisPada(hariIni, jadwal, hari.find((h) => h.tanggal === hariIni))
  const selesai = jenis !== 'off' && sesi.some((s) => s.id === idSesi(hariIni, jenis))
  const jumlah = program.find((p) => p.jenis === jenis)?.latihan.length ?? 0
  const protein = totalProtein(makan)
  return (
    <section className="kartu daftar">
      <a href="#/olahraga">
        <span>
          <small>Latihan hari ini</small>
          <strong>{NAMA_JENIS[jenis]}</strong>
          {', '}
          {jenis === 'off' ? 'hari istirahat' : selesai ? <b className="aksen">sudah selesai</b> : `${jumlah} latihan`}
        </span>
        <ChevronRight size={20} aria-hidden className="redup" />
      </a>
      <a href="#/olahraga/makan">
        <span>
          <small>Protein hari ini</small>
          <strong>{formatGram(protein)}</strong>{' '}
          {target ? `dari ${formatGram(target)} gram` : 'gram, target belum diisi'}
          {!!target && <Garis isi={Math.min(1, protein / target)} />}
        </span>
        <ChevronRight size={20} aria-hidden className="redup" />
      </a>
    </section>
  )
}

/** Lebih dari ini diringkas, supaya Beranda tetap pendek. */
const KEBIASAAN_TAMPIL = 5

function KebiasaanHariIni({ hariIni }: { hariIni: string }) {
  const semua = useKebiasaan()
  const [lengkap, setLengkap] = useState(false)
  const isi = semua?.filter((k) => berlaku(k, hariIni)) ?? []
  const bisaDiringkas = isi.length > KEBIASAAN_TAMPIL + 1
  const tampil = bisaDiringkas && !lengkap ? isi.slice(0, KEBIASAAN_TAMPIL) : isi
  return (
    <section className="kartu">
      <div className="kemajuan">
        <h2>Kebiasaan hari ini</h2>
        {isi.length > 0 && (
          <span className="redup">
            {isi.filter((k) => k.centang.includes(hariIni)).length} dari {isi.length}
          </span>
        )}
      </div>
      {semua === null && <GagalBaca />}
      {semua?.length === 0 && (
        <p>
          Belum ada kebiasaan. <a href="#/kebiasaan-baru">Tambah kebiasaan</a>
        </p>
      )}
      {semua && semua.length > 0 && !isi.length && <p className="redup">Tidak ada yang berlaku hari ini.</p>}
      {isi.length > 0 && (
        <ul className="centang-daftar">
          {tampil.map((k) => (
            <li key={k.id}>
              <CentangKebiasaan k={k} hariIni={hariIni} teks={k.nama} />
            </li>
          ))}
        </ul>
      )}
      {bisaDiringkas && (
        <button className="tombol-teks" aria-expanded={lengkap} onClick={() => setLengkap(!lengkap)}>
          {lengkap ? 'Ringkas lagi' : `Tampilkan ${isi.length - KEBIASAAN_TAMPIL} lainnya`}
        </button>
      )}
    </section>
  )
}
