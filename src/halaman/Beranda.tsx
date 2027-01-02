import { useEffect, useState } from 'react'
import { BookOpen, CalendarCheck, Settings, Wallet } from 'lucide-react'
import { ringkas } from '../data/keuangan'
import { formatTanggal, isoBulan } from '../format'
import { usePengaturan, useTransaksi } from '../kait'
import { SisaBudget } from '../komponen'

function useHariIni() {
  const [hari, setHari] = useState(() => new Date())
  useEffect(() => {
    const segarkan = () => document.visibilityState === 'visible' && setHari(new Date())
    document.addEventListener('visibilitychange', segarkan)
    return () => document.removeEventListener('visibilitychange', segarkan)
  }, [])
  return hari
}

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
        <a href="#/jurnal">
          <BookOpen size={22} aria-hidden />
          Tulis jurnal
        </a>
        <a href="#/review">
          <CalendarCheck size={22} aria-hidden />
          Weekly review
        </a>
      </div>

      <div className="dua-kolom">
        <section className="kartu">
          <h2>Kebiasaan hari ini</h2>
          <p className="redup">Hadir di Tahap 3.</p>
        </section>
        <section className="kartu">
          <h2>Latihan dan protein</h2>
          {protein && <p>Target protein {protein} gram per hari</p>}
          <p className="redup">Hadir di Tahap 4.</p>
        </section>
      </div>
    </>
  )
}
