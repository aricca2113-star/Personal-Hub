import { useRef, useState, type FormEvent } from 'react'
import { FileUp } from 'lucide-react'
import { bacaPdf, PerluKataSandi } from '../data/bacaPdf'
import { bacaMutasiJago, MutasiTidakValid } from '../data/jago'
import { ringkas, siapkanMutasi, simpanMutasi, type CalonMutasi } from '../data/keuangan'
import { formatAngka, formatHari, formatRupiah } from '../format'
import { useKategori } from '../kait'
import { IsiTransaksi, Pesan, type Kabar } from '../komponen'

export default function Unggah() {
  const pilihFile = useRef<HTMLInputElement>(null)
  const kategori = useKategori() ?? []
  const [terkunci, setTerkunci] = useState<File | null>(null)
  const [sandi, setSandi] = useState('')
  const [calon, setCalon] = useState<CalonMutasi | null>(null)
  const [bulanTersimpan, setBulanTersimpan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [kabar, setKabar] = useState<Kabar>(null)

  async function baca(file: File, kataSandi?: string) {
    setKabar(null)
    setCalon(null)
    setBulanTersimpan('')
    setSibuk(true)
    try {
      const isi = bacaMutasiJago(await bacaPdf(await file.arrayBuffer(), kataSandi))
      setCalon(await siapkanMutasi(isi))
      setTerkunci(null)
      setSandi('')
    } catch (e) {
      if (e instanceof PerluKataSandi) {
        setTerkunci(file)
        if (e.salah) setKabar({ jenis: 'gagal', teks: 'Kata sandi salah. Coba lagi.' })
      } else {
        setTerkunci(null)
        setKabar({
          jenis: 'gagal',
          teks: e instanceof MutasiTidakValid ? e.message : 'File tidak bisa dibaca. Pastikan filenya PDF dari aplikasi Jago.',
        })
      }
    }
    setSibuk(false)
  }

  async function simpan({ baru, periode }: CalonMutasi) {
    setSibuk(true)
    try {
      await simpanMutasi(baru)
      setBulanTersimpan(baru.reduce((b, t) => (t.tanggal > b ? t.tanggal : b), '').slice(0, 7))
      setKabar({ jenis: 'sukses', teks: `${formatAngka(baru.length)} transaksi ${periode} tersimpan.` })
      setCalon(null)
    } catch {
      setKabar({ jenis: 'gagal', teks: 'Gagal menyimpan. Tidak ada transaksi yang ditambahkan.' })
    }
    setSibuk(false)
  }

  return (
    <>
      <section className="kartu">
        <h2>Laporan bulanan Bank Jago (PDF)</h2>
        <p>File dibaca di perangkat ini saja dan tidak dikirim ke mana pun.</p>
        <div className="baris-tombol">
          <button className={`tombol ${calon ? 'kedua' : ''}`} disabled={sibuk} onClick={() => pilihFile.current?.click()}>
            <FileUp size={20} aria-hidden />
            {calon ? 'Pilih file lain' : 'Pilih file PDF'}
          </button>
          <input
            ref={pilihFile}
            type="file"
            hidden
            accept="application/pdf,.pdf"
            aria-label="Pilih file mutasi"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) baca(file)
            }}
          />
        </div>
        {terkunci && (
          <form
            className="isian"
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              baca(terkunci, sandi)
            }}
          >
            <label htmlFor="sandi">File ini memakai kata sandi</label>
            <div className="baris">
              <div className="kotak">
                <input
                  id="sandi"
                  type="password"
                  autoComplete="off"
                  autoFocus
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                />
              </div>
              <button className="tombol" disabled={!sandi || sibuk}>
                Buka
              </button>
            </div>
            <p className="redup">Kata sandi tidak disimpan.</p>
          </form>
        )}
        {sibuk && <p role="status">Memproses...</p>}
        <Pesan kabar={kabar} />
        {bulanTersimpan && <a href={`#/keuangan/${bulanTersimpan}`}>Lihat hasilnya di Keuangan</a>}
      </section>

      {calon && <Pratinjau calon={calon} sibuk={sibuk} simpan={() => simpan(calon)} batal={() => setCalon(null)} />}

      {!!calon?.baru.length && (
        <ul className="kartu daftar" aria-label="Transaksi yang terbaca">
          {calon.baru.map((t) => (
            <li key={t.id} className="transaksi">
              <span className="tanggal-transaksi">{formatHari(t.tanggal)}</span>
              <IsiTransaksi t={t} kategori={kategori} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Pratinjau(p: { calon: CalonMutasi; sibuk: boolean; simpan: () => void; batal: () => void }) {
  const { periode, baru, sudahAda, tidakCocok } = p.calon
  const r = ringkas(baru)
  return (
    <section className="kartu">
      <h2>Pratinjau {periode}</h2>
      {baru.length > 0 ? (
        <>
          <dl className="rincian">
            <dt>Transaksi baru</dt>
            <dd>{formatAngka(baru.length)}</dd>
            {sudahAda > 0 && (
              <>
                <dt>Sudah ada, dilewati</dt>
                <dd>{formatAngka(sudahAda)}</dd>
              </>
            )}
            <dt>Total keluar</dt>
            <dd>{formatRupiah(r.keluar)}</dd>
            <dt>Total masuk</dt>
            <dd>{formatRupiah(r.masuk)}</dd>
            <dt>Pindah dana, tidak dihitung</dt>
            <dd>{formatAngka(r.jumlahPindah)} transaksi</dd>
          </dl>
          {tidakCocok.length > 0 && (
            <p className="teks-bahaya">
              Jumlah yang terbaca di kantong {tidakCocok.join(', ')} berbeda dengan ringkasan di file. Mungkin ada
              transaksi yang terlewat.
            </p>
          )}
          <p className="redup">Kategori bisa diubah setelah disimpan.</p>
          <div className="baris-tombol">
            <button className="tombol" disabled={p.sibuk} onClick={p.simpan}>
              Simpan {formatAngka(baru.length)} transaksi
            </button>
            <button className="tombol kedua" disabled={p.sibuk} onClick={p.batal}>
              Batal
            </button>
          </div>
        </>
      ) : (
        <p>
          {sudahAda
            ? `Semua ${formatAngka(sudahAda)} transaksi di file ini sudah ada. Tidak ada yang perlu disimpan.`
            : 'Tidak ada transaksi di file ini.'}
        </p>
      )}
    </section>
  )
}
