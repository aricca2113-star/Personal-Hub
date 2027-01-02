import { useRef, useState, type FormEvent } from 'react'
import { BookOpenText, ChevronRight, Download, MessageCircleQuestionMark, Smartphone, Upload } from 'lucide-react'
import { BackupTidakValid, bacaFileBackup, pulihkanBackup, type FileBackup } from '../data/backup'
import { simpanPengaturan, type BahasaSitasi } from '../data/db'
import { bacaBackupTerakhir, catatBackup, simpanFileBackup, teksTerkirim } from '../file'
import { formatAngka, formatWaktu } from '../format'
import { usePasang, usePengaturan } from '../kait'
import { GAGAL_BACKUP, GAGAL_SIMPAN, Pesan, type Kabar } from '../komponen'
import AturKategori from './AturKategori'

declare const __VERSI__: string
declare const __TANGGAL_VERSI__: string

export default function Pengaturan() {
  return (
    <>
      <section className="kartu">
        <h2>Budget dan target</h2>
        <IsianAngka kunci="budgetBulanan" label="Budget bulanan" awalan="Rp" />
        <IsianAngka kunci="targetProtein" label="Target protein harian" akhiran="gram" />
      </section>
      <Backup />
      <ul className="kartu daftar">
        {[
          {
            alamat: 'ekspor',
            nama: 'Ekspor untuk Claude',
            ket: 'File berisi datamu, untuk ditanyakan ke Claude',
            Ikon: MessageCircleQuestionMark,
          },
          { alamat: 'panduan', nama: 'Panduan', ket: 'Cara memakai tiap bagian dan pindah perangkat', Ikon: BookOpenText },
        ].map(({ alamat, nama, ket, Ikon }) => (
          <li key={alamat}>
            <a href={`#/${alamat}`}>
              <Ikon size={22} aria-hidden className="aksen" />
              <span>
                {nama}
                <small>{ket}</small>
              </span>
              <ChevronRight size={20} aria-hidden className="redup" />
            </a>
          </li>
        ))}
      </ul>
      <AturKategori />
      <BahasaSitasiApa />
      <Pasang />
      <p className="redup kecil">
        Versi aplikasi {__VERSI__}, {formatWaktu(new Date(__TANGGAL_VERSI__))}
      </p>
    </>
  )
}

function IsianAngka(p: { kunci: 'budgetBulanan' | 'targetProtein'; label: string; awalan?: string; akhiran?: string }) {
  const tersimpan = usePengaturan(p.kunci)
  const [draf, setDraf] = useState<string | null>(null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const teks = draf ?? (tersimpan ? formatAngka(tersimpan) : '')

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const angka = Number(teks.replace(/\D/g, ''))
    try {
      await simpanPengaturan(p.kunci, angka || undefined)
      setDraf(null)
      setKabar({ jenis: 'sukses', teks: angka ? 'Tersimpan.' : 'Dikosongkan.' })
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  return (
    <form className="isian" onSubmit={simpan}>
      <label htmlFor={p.kunci}>{p.label}</label>
      <div className="baris">
        <div className="kotak">
          {p.awalan && <span className="redup">{p.awalan}</span>}
          <input
            id={p.kunci}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={teks}
            onChange={(e) => {
              const digit = e.target.value.replace(/\D/g, '').slice(0, 12)
              setDraf(digit && formatAngka(Number(digit)))
              setKabar(null)
            }}
          />
          {p.akhiran && <span className="redup">{p.akhiran}</span>}
        </div>
        <button className="tombol" disabled={draf === null}>
          Simpan
        </button>
      </div>
      <Pesan kabar={kabar} />
    </form>
  )
}

const BAHASA: { id: BahasaSitasi; nama: string }[] = [
  { id: 'inggris', nama: 'Inggris' },
  { id: 'indonesia', nama: 'Indonesia' },
]

function BahasaSitasiApa() {
  const tersimpan = usePengaturan('bahasaSitasi')
  const [kabar, setKabar] = useState<Kabar>(null)
  const dipilih = tersimpan ?? 'inggris'
  return (
    <section className="kartu">
      <h2 id="label-bahasa">Bahasa sitasi</h2>
      <div className="segmen" role="group" aria-labelledby="label-bahasa">
        {BAHASA.map((b) => (
          <button
            key={b.id}
            aria-pressed={tersimpan !== undefined && dipilih === b.id}
            onClick={() =>
              simpanPengaturan('bahasaSitasi', b.id).then(
                () => setKabar(null),
                () => setKabar(GAGAL_SIMPAN),
              )
            }
          >
            {b.nama}
          </button>
        ))}
      </div>
      <p className="redup">
        {dipilih === 'inggris'
          ? 'Contoh: (Contoh & Karangan, n.d.) dan (Contoh et al., 2024).'
          : 'Contoh: (Contoh dan Karangan, t.t.) dan (Contoh dkk., 2024).'}
      </p>
      <Pesan kabar={kabar} />
    </section>
  )
}

function Backup() {
  const [terakhir, setTerakhir] = useState(bacaBackupTerakhir)
  const [calon, setCalon] = useState<FileBackup | null>(null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const [sibuk, setSibuk] = useState(false)
  const pilihFile = useRef<HTMLInputElement>(null)

  async function simpanFile() {
    setKabar(null)
    setCalon(null)
    try {
      const { nama, dibuat } = await simpanFileBackup()
      setTerakhir(dibuat)
      setKabar({ jenis: 'sukses', teks: teksTerkirim(nama) })
    } catch {
      setKabar(GAGAL_BACKUP)
    }
  }

  async function periksaFile(file: File | undefined) {
    if (!file) return
    setKabar(null)
    setCalon(null)
    try {
      setCalon(bacaFileBackup(await file.text()))
    } catch (e) {
      setKabar({ jenis: 'gagal', teks: e instanceof BackupTidakValid ? e.message : 'File tidak bisa dibaca.' })
    }
  }

  async function pulihkan(b: FileBackup) {
    setSibuk(true)
    try {
      await pulihkanBackup(b)
      catatBackup(b.dibuat)
      setTerakhir(b.dibuat)
      setKabar({ jenis: 'sukses', teks: 'Data berhasil dipulihkan.' })
    } catch (e) {
      setKabar({
        jenis: 'gagal',
        teks: e instanceof BackupTidakValid ? e.message : 'Restore gagal. Data di perangkat ini tidak diubah.',
      })
    }
    setCalon(null)
    setSibuk(false)
  }

  return (
    <section className="kartu">
      <h2>Backup dan restore</h2>
      <p>
        Data hanya tersimpan di perangkat ini. Simpan backup secara rutin, dan pakai file yang sama untuk memindahkan
        data ke laptop.
      </p>
      <p className="redup">
        {terakhir ? `Backup terakhir: ${formatWaktu(new Date(terakhir))}` : 'Belum pernah backup di perangkat ini.'}
      </p>
      <div className="baris-tombol">
        <button className="tombol" onClick={simpanFile}>
          <Download size={20} aria-hidden />
          Simpan backup
        </button>
        <button className="tombol kedua" onClick={() => pilihFile.current?.click()}>
          <Upload size={20} aria-hidden />
          Restore dari file
        </button>
        {/* Tanpa penyaring jenis file: sebagian HP Android salah mengenali file .json. */}
        <input
          ref={pilihFile}
          type="file"
          hidden
          aria-label="Pilih file backup"
          onChange={(e) => {
            periksaFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {calon && (
        <div className="konfirmasi" role="alertdialog" aria-labelledby="judul-konfirmasi">
          <p id="judul-konfirmasi">
            <strong>Ganti semua data di perangkat ini?</strong>
          </p>
          <p>
            Isinya akan diganti dengan backup tanggal {formatWaktu(new Date(calon.dibuat))}. Data yang dicatat di
            perangkat ini dan tidak ada di backup akan hilang.
          </p>
          <div className="baris-tombol">
            <button className="tombol bahaya" disabled={sibuk} onClick={() => pulihkan(calon)}>
              Ganti data
            </button>
            <button className="tombol kedua" disabled={sibuk} onClick={() => setCalon(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
      <Pesan kabar={kabar} />
    </section>
  )
}

function Pasang() {
  const { terpasang, pasang } = usePasang()
  if (terpasang) return null
  return (
    <section className="kartu">
      <h2>Pasang di perangkat</h2>
      {pasang ? (
        <>
          <p>Aplikasi akan muncul di layar utama dan bisa dibuka tanpa internet.</p>
          <div className="baris-tombol">
            <button className="tombol" onClick={pasang}>
              <Smartphone size={20} aria-hidden />
              Pasang aplikasi
            </button>
          </div>
        </>
      ) : (
        <p>
          Kalau belum terpasang: buka halaman ini di Chrome, ketuk menu titik tiga di kanan atas, lalu pilih “Tambahkan
          ke layar utama” atau “Instal aplikasi”.
        </p>
      )}
    </section>
  )
}
