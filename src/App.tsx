import { useEffect, type ComponentType } from 'react'
import { ArrowLeft, Dumbbell, Ellipsis, House, Target, Wallet, type LucideIcon } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useAlamat } from './kait'
import Beranda from './halaman/Beranda'
import Lainnya from './halaman/Lainnya'
import Pengaturan from './halaman/Pengaturan'
import Keuangan from './halaman/Keuangan'
import Catat from './halaman/Catat'
import Unggah from './halaman/Unggah'
import { Jurnal, Olahraga, Perpustakaan, TargetKebiasaan, WeeklyReview } from './halaman/Segera'

const MENU: { alamat: string; nama: string; Ikon: LucideIcon }[] = [
  { alamat: '', nama: 'Beranda', Ikon: House },
  { alamat: 'keuangan', nama: 'Keuangan', Ikon: Wallet },
  { alamat: 'olahraga', nama: 'Olahraga', Ikon: Dumbbell },
  { alamat: 'target', nama: 'Target', Ikon: Target },
  { alamat: 'lainnya', nama: 'Lainnya', Ikon: Ellipsis },
]

const HALAMAN: Record<string, { judul: string; Isi: ComponentType; induk?: string }> = {
  '': { judul: 'Beranda', Isi: Beranda },
  keuangan: { judul: 'Keuangan', Isi: Keuangan },
  catat: { judul: 'Catat pengeluaran', Isi: Catat, induk: 'keuangan' },
  unggah: { judul: 'Upload mutasi', Isi: Unggah, induk: 'keuangan' },
  olahraga: { judul: 'Olahraga', Isi: Olahraga },
  target: { judul: 'Target dan kebiasaan', Isi: TargetKebiasaan },
  lainnya: { judul: 'Lainnya', Isi: Lainnya },
  jurnal: { judul: 'Jurnal', Isi: Jurnal, induk: 'lainnya' },
  perpustakaan: { judul: 'Perpustakaan', Isi: Perpustakaan, induk: 'lainnya' },
  review: { judul: 'Weekly review', Isi: WeeklyReview, induk: 'lainnya' },
  pengaturan: { judul: 'Pengaturan', Isi: Pengaturan, induk: 'lainnya' },
}

export default function App() {
  const diminta = useAlamat().split('/')[0]
  const alamat = Object.hasOwn(HALAMAN, diminta) ? diminta : ''
  const { judul, Isi, induk } = HALAMAN[alamat]

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = alamat ? `${judul} · Personal Hub` : 'Personal Hub'
  }, [alamat, judul])

  return (
    <div className="kerangka">
      <nav className="menu" aria-label="Menu utama">
        <p className="merek">Personal Hub</p>
        {MENU.map(({ alamat: a, nama, Ikon }) => (
          <a key={a} href={`#/${a}`} aria-current={a === (induk ?? alamat) ? 'page' : undefined}>
            <span className="ikon-menu">
              <Ikon size={22} aria-hidden />
            </span>
            {nama}
          </a>
        ))}
      </nav>
      <main>
        {alamat !== '' && (
          <header className="kepala">
            {induk && (
              <a className="tombol-ikon" href={`#/${induk}`} aria-label={`Kembali ke ${HALAMAN[induk].judul}`}>
                <ArrowLeft size={22} aria-hidden />
              </a>
            )}
            <h1>{judul}</h1>
          </header>
        )}
        <Isi />
      </main>
      <KabarVersi />
    </div>
  )
}

function KabarVersi() {
  const {
    needRefresh: [adaVersiBaru],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, daftar) {
      // Aplikasi yang terpasang jarang ditutup total, jadi cek versi baru saat dibuka lagi.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') daftar?.update().catch(() => {})
      })
    },
  })
  if (!adaVersiBaru) return null
  return (
    <div className="kabar" role="status">
      <span>Ada versi baru aplikasi.</span>
      <button onClick={() => updateServiceWorker(true)}>Perbarui</button>
    </div>
  )
}
