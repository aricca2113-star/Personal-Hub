import { BookOpen, CalendarCheck, Settings, Wallet } from 'lucide-react'
import { ringkas } from '../data/keuangan'
import { berlaku } from '../data/target'
import { formatTanggal, isoBulan, isoTanggal } from '../format'
import { useHariIni, useKebiasaan, usePengaturan, useTransaksi } from '../kait'
import { GagalBaca, SisaBudget } from '../komponen'
import { CentangKebiasaan } from './Target'

export default function Beranda() {
  const hari = useHariIni()
  const budget = usePengaturan('budgetBulanan')
  const transaksi = useTransaksi(isoBulan(hari))
  const protein = usePengaturan('targetProtein')

  return (
    <>
      <header className="kepala">
        <h1>{formatTanggal(hari)}</h1>
        <a className="tombol-ikon" href="#/pengaturan" aria-label="Pengaturan">
          <Settings size={22} aria-hidden />
        </a>
      </header>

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
        <section className="kartu">
          <h2>Latihan dan protein</h2>
          {protein && <p>Target protein {protein} gram per hari</p>}
          <p className="redup">Hadir di Tahap 4.</p>
        </section>
      </div>
    </>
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
