import { BookOpen, CalendarCheck, Settings, Wallet } from 'lucide-react'
import { ringkas } from '../data/keuangan'
import { totalProtein } from '../data/makan'
import { idSesi, jenisPada, NAMA_JENIS } from '../data/olahraga'
import { berlaku } from '../data/target'
import { formatTanggal, isoBulan, isoTanggal } from '../format'
import { useHariIni, useHariLatihan, useJadwalLatihan, useKebiasaan, useMakan, usePengaturan, useProgram, useSesi, useTransaksi } from '../kait'
import { GagalBaca, SisaBudget } from '../komponen'
import { DrafTertinggal } from './Jurnal'
import { ProteinHari } from './Makan'
import { CentangKebiasaan } from './Target'

export default function Beranda() {
  const hari = useHariIni()
  const budget = usePengaturan('budgetBulanan')
  const transaksi = useTransaksi(isoBulan(hari))

  return (
    <>
      <header className="kepala">
        <h1>{formatTanggal(hari)}</h1>
        <a className="tombol-ikon" href="#/pengaturan" aria-label="Pengaturan">
          <Settings size={22} aria-hidden />
        </a>
      </header>

      <DrafTertinggal />

      <section className="kartu utama">
        <h2>Sisa budget bulan ini</h2>
        {transaksi && budget !== undefined && <SisaBudget keluar={ringkas(transaksi).keluar} budget={budget} />}
      </section>

      <div className="aksi-cepat">
        <a href="#/catat">
          <Wallet size={22} aria-hidden />
          Catat pengeluaran
        </a>
        <a href={`#/tulis/${isoTanggal(hari)}`}>
          <BookOpen size={22} aria-hidden />
          Tulis jurnal
        </a>
        <a href="#/review">
          <CalendarCheck size={22} aria-hidden />
          Weekly review
        </a>
      </div>

      <div className="dua-kolom">
        <KebiasaanHariIni hariIni={isoTanggal(hari)} />
        <OlahragaHariIni hariIni={isoTanggal(hari)} />
      </div>
    </>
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
  if (!siap) return <section className="kartu">{gagal && <GagalBaca />}</section>

  const jenis = jenisPada(hariIni, jadwal, hari.find((h) => h.tanggal === hariIni))
  const selesai = jenis !== 'off' && sesi.some((s) => s.id === idSesi(hariIni, jenis))
  const jumlah = program.find((p) => p.jenis === jenis)?.latihan.length ?? 0
  return (
    <section className="kartu">
      <h2>Latihan hari ini</h2>
      <p>
        <span className="angka-besar">{NAMA_JENIS[jenis]}</span>{' '}
        <span className={selesai ? 'aksen' : 'redup'}>
          {jenis === 'off' ? 'hari istirahat' : selesai ? 'sudah selesai' : `${jumlah} latihan`}
        </span>
      </p>
      {jenis !== 'off' && (
        <a className={`tombol ${selesai ? 'kedua' : ''}`} href="#/olahraga">
          {selesai ? 'Lihat latihan' : 'Buka latihan'}
        </a>
      )}
      <h2 className="bagian-kartu">Protein hari ini</h2>
      <ProteinHari total={totalProtein(makan)} target={target} />
      <a className="tombol kedua" href="#/olahraga/makan">
        Catat makan
      </a>
    </section>
  )
}

function KebiasaanHariIni({ hariIni }: { hariIni: string }) {
  const semua = useKebiasaan()
  const isi = semua?.filter((k) => berlaku(k, hariIni)) ?? []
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
          {isi.map((k) => (
            <li key={k.id}>
              <CentangKebiasaan k={k} hariIni={hariIni} teks={k.nama} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
