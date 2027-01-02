import { useEffect, type ComponentType } from 'react'
import { ArrowLeft, Dumbbell, Ellipsis, House, Target as IkonTarget, Wallet, type LucideIcon } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useAlamat } from './kait'
import Beranda from './halaman/Beranda'
import Lainnya from './halaman/Lainnya'
import Pengaturan from './halaman/Pengaturan'
import Keuangan from './halaman/Keuangan'
import Catat from './halaman/Catat'
import Unggah from './halaman/Unggah'
import Target from './halaman/Target'
import { KebiasaanBaru, TargetBaru, UbahKebiasaan, UbahTarget } from './halaman/FormTarget'
import Jurnal, { TulisJurnal } from './halaman/Jurnal'
import Olahraga from './halaman/Olahraga'
import { AturJadwal, AturProgram, RiwayatSesi } from './halaman/AturLatihan'
import { DaftarMakanan, TambahMakan } from './halaman/Makan'
import Perpustakaan from './halaman/Perpustakaan'
import { BahanBaru, UbahBahan } from './halaman/FormBahan'
import KelolaLabel from './halaman/KelolaLabel'
import Review from './halaman/Review'
import Ekspor from './halaman/Ekspor'
import Panduan from './halaman/Panduan'

const MENU: { alamat: string; nama: string; Ikon: LucideIcon }[] = [
  { alamat: '', nama: 'Beranda', Ikon: House },
  { alamat: 'keuangan', nama: 'Keuangan', Ikon: Wallet },
  { alamat: 'olahraga', nama: 'Olahraga', Ikon: Dumbbell },
  { alamat: 'target', nama: 'Target', Ikon: IkonTarget },
  { alamat: 'lainnya', nama: 'Lainnya', Ikon: Ellipsis },
]

interface Halaman {
  judul: string
  Isi: ComponentType
  induk?: string
  /** Tujuan panah kembali, kalau bukan halaman awal `induk`. `rinci` = bagian kedua alamat. */
  kembali?: (rinci: string) => string
}

const HALAMAN: Record<string, Halaman> = {
  '': { judul: 'Beranda', Isi: Beranda },
  keuangan: { judul: 'Keuangan', Isi: Keuangan },
  catat: { judul: 'Catat pengeluaran', Isi: Catat, induk: 'keuangan' },
  unggah: { judul: 'Upload mutasi', Isi: Unggah, induk: 'keuangan' },
  olahraga: { judul: 'Olahraga', Isi: Olahraga },
  program: { judul: 'Atur latihan', Isi: AturProgram, induk: 'olahraga' },
  jadwal: { judul: 'Jadwal mingguan', Isi: AturJadwal, induk: 'olahraga' },
  riwayat: { judul: 'Riwayat latihan', Isi: RiwayatSesi, induk: 'olahraga' },
  'tambah-makan': {
    judul: 'Tambah makan',
    Isi: TambahMakan,
    induk: 'olahraga',
    kembali: (tanggal) => `olahraga/makan/${tanggal}`,
  },
  makanan: { judul: 'Daftar makanan', Isi: DaftarMakanan, induk: 'olahraga', kembali: () => 'olahraga/makan' },
  target: { judul: 'Target dan kebiasaan', Isi: Target },
  'target-baru': { judul: 'Tambah target', Isi: TargetBaru, induk: 'target' },
  'ubah-target': { judul: 'Ubah target', Isi: UbahTarget, induk: 'target' },
  'kebiasaan-baru': {
    judul: 'Tambah kebiasaan',
    Isi: KebiasaanBaru,
    induk: 'target',
    kembali: () => 'target/kebiasaan',
  },
  'ubah-kebiasaan': {
    judul: 'Ubah kebiasaan',
    Isi: UbahKebiasaan,
    induk: 'target',
    kembali: () => 'target/kebiasaan',
  },
  lainnya: { judul: 'Lainnya', Isi: Lainnya },
  jurnal: { judul: 'Jurnal', Isi: Jurnal, induk: 'lainnya' },
  tulis: {
    judul: 'Tulis jurnal',
    Isi: TulisJurnal,
    induk: 'jurnal',
    kembali: (tanggal) => `jurnal/${tanggal.slice(0, 7)}`,
  },
  perpustakaan: { judul: 'Perpustakaan', Isi: Perpustakaan, induk: 'lainnya' },
  // Komponennya sama, supaya pencarian dan saringan tetap ada saat rincian dibuka dan ditutup.
  bahan: { judul: 'Rincian bahan', Isi: Perpustakaan, induk: 'perpustakaan' },
  'tambah-bahan': { judul: 'Tambah bahan', Isi: BahanBaru, induk: 'perpustakaan' },
  'ubah-bahan': {
    judul: 'Ubah bahan',
    Isi: UbahBahan,
    induk: 'perpustakaan',
    kembali: (id) => `bahan/${id}`,
  },
  label: { judul: 'Kelola label', Isi: KelolaLabel, induk: 'perpustakaan' },
  review: { judul: 'Weekly review', Isi: Review, induk: 'lainnya' },
  pengaturan: { judul: 'Pengaturan', Isi: Pengaturan, induk: 'lainnya' },
  ekspor: { judul: 'Ekspor untuk Claude', Isi: Ekspor, induk: 'pengaturan' },
  panduan: { judul: 'Panduan', Isi: Panduan, induk: 'pengaturan' },
}

export default function App() {
  const [diminta, rinci = ''] = useAlamat().split('/')
  const alamat = Object.hasOwn(HALAMAN, diminta) ? diminta : ''
  const { judul, Isi, induk, kembali } = HALAMAN[alamat]
  const menuAktif = (induk && HALAMAN[induk].induk) ?? induk ?? alamat

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = alamat ? `${judul} · Personal Hub` : 'Personal Hub'
  }, [alamat, judul])

  return (
    <div className="kerangka">
      <nav className="menu" aria-label="Menu utama">
        <p className="merek">Personal Hub</p>
        {MENU.map(({ alamat: a, nama, Ikon }) => (
          <a key={a} href={`#/${a}`} aria-current={a === menuAktif ? 'page' : undefined}>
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
              <a className="tombol-ikon" href={`#/${kembali?.(rinci) ?? induk}`} aria-label={`Kembali ke ${HALAMAN[induk].judul}`}>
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
