import { useState, type FormEvent } from 'react'
import { BookOpen, Check, Circle, Copy, ExternalLink, FileText, Pencil, Plus, Search, Tags, type LucideIcon } from 'lucide-react'
import type { Bahan, StatusBaca } from '../data/db'
import {
  alamatTautan,
  bahanCepat,
  DRAF_BARU,
  ISIAN,
  JENIS_BAHAN,
  saringBahan,
  semuaLabel,
  simpanBahan,
  ubahStatus,
  type Saringan,
} from '../data/pustaka'
import { daftarPustaka, dataKurang, sitasiTeks, teksHtml, teksPolos, type Potongan } from '../data/sitasi'
import { formatAngka, formatTanggalPendek, isoTanggal } from '../format'
import { useAlamat, useBahan, useDrafBahan, usePengaturan } from '../kait'
import { Dialog, GAGAL_SIMPAN, GagalBaca, Pesan, type Kabar } from '../komponen'

export const STATUS: { id: StatusBaca; nama: string; Ikon: LucideIcon }[] = [
  { id: 'belum', nama: 'Belum', Ikon: Circle },
  { id: 'sedang', nama: 'Sedang', Ikon: BookOpen },
  { id: 'selesai', nama: 'Selesai', Ikon: Check },
]

const SEMUA: Saringan = { cari: '', label: '', status: '' }
// Diingat selama aplikasi terbuka, supaya saringan masih ada setelah mengisi formulir.
let saringanTerakhir = SEMUA

export default function Perpustakaan() {
  const [halaman, id] = useAlamat().split('/')
  const dipilih = halaman === 'bahan' ? id : undefined
  const semua = useBahan()
  const draf = useDrafBahan()
  const [tersimpan, setTersimpan] = useState(saringanTerakhir)
  const [cepat, setCepat] = useState(false)
  const [kabar, setKabar] = useState<Kabar>(null)

  if (semua === null || draf === null) return <GagalBaca />
  if (!semua || !draf) return null

  const label = semuaLabel(semua)
  const saringan = label.includes(tersimpan.label) ? tersimpan : { ...tersimpan, label: '' }
  const saring = (baru: Partial<Saringan>) => {
    saringanTerakhir = { ...saringan, ...baru }
    setTersimpan(saringanTerakhir)
    setKabar(null)
  }
  const hasil = saringBahan(semua, saringan)
  const bahan = semua.find((b) => b.id === dipilih)

  return (
    <div className={`pustaka ${dipilih ? 'rinci' : ''}`}>
      <div className="kolom-daftar">
        <div className="dua-tombol">
          <button className="tombol" onClick={() => setCepat(true)}>
            <Plus size={20} aria-hidden />
            Tambah cepat
          </button>
          <a className="tombol kedua" href="#/tambah-bahan">
            Isi lengkap
          </a>
        </div>
        <Pesan kabar={kabar} />
        {draf.length > 0 && (
          <section className="kartu">
            <h2>Isian belum disimpan</h2>
            <ul className="tautan-draf">
              {draf.map((d) => (
                <li key={d.id}>
                  <a className="tombol kedua" href={d.id === DRAF_BARU ? '#/tambah-bahan' : `#/ubah-bahan/${d.id}`}>
                    <span className="dua-baris">Lanjutkan {d.judul.trim() || 'bahan tanpa judul'}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {semua.length > 0 && (
          <>
            <div className="kotak cari">
              <Search size={20} aria-hidden className="redup" />
              <input
                type="search"
                aria-label="Cari di perpustakaan"
                placeholder="Cari judul, penulis, atau isi"
                autoComplete="off"
                enterKeyHint="search"
                value={saringan.cari}
                onChange={(e) => saring({ cari: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </div>
            <div className="saringan">
              <select aria-label="Saring label" value={saringan.label} onChange={(e) => saring({ label: e.target.value })}>
                <option value="">Semua label</option>
                {label.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              <select
                aria-label="Saring status baca"
                value={saringan.status}
                onChange={(e) => saring({ status: e.target.value as Saringan['status'] })}
              >
                <option value="">Semua status</option>
                {STATUS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} dibaca
                  </option>
                ))}
              </select>
            </div>
            <section className="kartu daftar">
              <div className="kepala-daftar">
                <span className="redup kecil" role="status">
                  {hasil.length === semua.length
                    ? `${formatAngka(semua.length)} bahan`
                    : `${formatAngka(hasil.length)} dari ${formatAngka(semua.length)} bahan`}
                </span>
                {label.length > 0 && (
                  <a className="tautan-label" href="#/label">
                    <Tags size={18} aria-hidden />
                    Kelola label
                  </a>
                )}
              </div>
              {hasil.length ? (
                <ul>
                  {hasil.map((b) => (
                    <li key={b.id}>
                      <BarisBahan b={b} dipilih={b.id === dipilih} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="kosong redup">Tidak ada bahan yang cocok.</p>
              )}
            </section>
          </>
        )}
        {!semua.length && (
          <p className="redup">Belum ada bahan. Mulai dari Tambah cepat: cukup judul dan link, sisanya bisa menyusul.</p>
        )}
      </div>
      <div className="kolom-rinci">
        {bahan ? (
          <Rincian key={bahan.id} b={bahan} adaDraf={draf.some((d) => d.id === bahan.id)} />
        ) : dipilih ? (
          <p>Bahan ini sudah tidak ada. Mungkin sudah dihapus.</p>
        ) : (
          semua.length > 0 && <p className="redup">Pilih satu bahan di daftar untuk melihat rinciannya.</p>
        )}
      </div>
      {cepat && (
        <Dialog judul="Tambah cepat" tutup={() => setCepat(false)}>
          <FormCepat
            selesai={() => {
              setCepat(false)
              // Saringan dilepas, supaya bahan baru pasti terlihat.
              saring(SEMUA)
              setKabar({ jenis: 'sukses', teks: 'Tersimpan di urutan teratas.' })
            }}
          />
        </Dialog>
      )}
    </div>
  )
}

function ringkasPenulis(b: Bahan) {
  const nama = b.penulis.map((p) => p.nama)
  return nama.length > 2 ? `${nama[0]} dkk.` : nama.join(' dan ')
}

function Status({ status }: { status: StatusBaca }) {
  const { nama, Ikon } = STATUS.find((s) => s.id === status)!
  return (
    <span className={`status-baca ${status}`}>
      <Ikon size={16} aria-hidden />
      {nama} dibaca
    </span>
  )
}

const Label = ({ label }: { label: string[] }) => label.map((l) => <span className="label" key={l}>{l}</span>)

function BarisBahan({ b, dipilih }: { b: Bahan; dipilih: boolean }) {
  return (
    <a className="baris-bahan" href={`#/bahan/${b.id}`} aria-current={dipilih || undefined}>
      <strong>{b.judul}</strong>
      <small>{[ringkasPenulis(b), b.tahun].filter(Boolean).join(' · ') || 'Penulis dan tahun belum diisi'}</small>
      <span className="label-label">
        <Status status={b.status} />
        <Label label={b.label} />
      </span>
    </a>
  )
}

function FormCepat({ selesai }: { selesai: () => void }) {
  const [judul, setJudul] = useState('')
  const [link, setLink] = useState('')
  const [kabar, setKabar] = useState<Kabar>(null)

  function simpan(e: FormEvent) {
    e.preventDefault()
    const kurang = !judul.trim()
      ? 'Isi judulnya dulu.'
      : link.trim() && !alamatTautan(link) && 'Link tidak dikenali. Salin ulang alamatnya, atau kosongkan dulu.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    simpanBahan(bahanCepat(judul, link), isoTanggal(new Date())).then(selesai, () => setKabar(GAGAL_SIMPAN))
  }

  return (
    <form className="formulir" onSubmit={simpan} onChange={() => setKabar(null)}>
      <div className="isian">
        <label htmlFor="judul-cepat">Judul</label>
        <div className="kotak">
          <input
            id="judul-cepat"
            autoComplete="off"
            autoFocus
            enterKeyHint="next"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
          />
        </div>
      </div>
      <div className="isian">
        <label htmlFor="link-cepat">Link atau DOI</label>
        <div className="kotak">
          <input
            id="link-cepat"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </div>
      </div>
      <Pesan kabar={kabar} />
      <button className="tombol">Simpan</button>
    </form>
  )
}

function Rincian({ b, adaDraf }: { b: Bahan; adaDraf: boolean }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  const { terbitan, rinci } = ISIAN[b.jenis]
  const sumber = alamatTautan(b.sumber)
  const file = alamatTautan(b.file)
  const data: [string, string][] = [
    ['Jenis', JENIS_BAHAN.find((j) => j.id === b.jenis)!.nama],
    ['Penulis', b.penulis.map((p) => p.nama).join('; ')],
    ['Tahun', b.tahun],
    ...(terbitan ? [[terbitan, b.terbitan] as [string, string]] : []),
    ...rinci.map((n): [string, string] => [n[0].toUpperCase() + n.slice(1), b[n]]),
    ['Ditambahkan', formatTanggalPendek(b.ditambahkan)],
    ['Selesai dibaca', b.selesaiDibaca ? formatTanggalPendek(b.selesaiDibaca) : ''],
  ]
  return (
    <>
      <section className="kartu">
        <div className="kepala-kartu">
          <h2>{b.judul}</h2>
          <a className="tombol-ikon" href={`#/ubah-bahan/${b.id}`} aria-label="Ubah bahan ini">
            <Pencil size={20} aria-hidden />
          </a>
        </div>
        {adaDraf && (
          <p>
            Ada perubahan yang belum disimpan. <a href={`#/ubah-bahan/${b.id}`}>Lanjutkan</a>
          </p>
        )}
        {b.label.length > 0 && (
          <p className="label-label">
            <Label label={b.label} />
          </p>
        )}
        <dl className="data-bahan">
          {data
            .filter(([, isi]) => isi)
            .map(([nama, isi]) => (
              <div key={nama}>
                <dt className="redup">{nama}</dt>
                <dd>{isi}</dd>
              </div>
            ))}
        </dl>
        {(sumber || file) && (
          <div className="baris-tombol">
            {sumber && (
              <a className="tombol kedua" href={sumber} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={20} aria-hidden />
                Buka sumber
              </a>
            )}
            {file && (
              <a className="tombol kedua" href={file} target="_blank" rel="noopener noreferrer">
                <FileText size={20} aria-hidden />
                Buka file
              </a>
            )}
          </div>
        )}
        <p id="label-status">Status baca</p>
        <div className="segmen" role="group" aria-labelledby="label-status">
          {STATUS.map((s) => (
            <button
              key={s.id}
              aria-pressed={b.status === s.id}
              onClick={() =>
                ubahStatus(b.id, s.id, isoTanggal(new Date())).then(
                  () => setKabar(null),
                  () => setKabar(GAGAL_SIMPAN),
                )
              }
            >
              {s.nama}
            </button>
          ))}
        </div>
        <Pesan kabar={kabar} />
      </section>
      {b.poin && <TeksPanjang judul="Poin penting" teks={b.poin} />}
      {b.ringkasan && <TeksPanjang judul="Ringkasan" teks={b.ringkasan} />}
      <Sitasi b={b} />
    </>
  )
}

function TeksPanjang({ judul, teks }: { judul: string; teks: string }) {
  const panjang = teks.length > 700 || teks.split('\n').length > 12
  const [buka, setBuka] = useState(false)
  return (
    <section className="kartu">
      <h2>{judul}</h2>
      <p className={`teks-panjang ${panjang && !buka ? 'terpotong' : ''}`}>{teks}</p>
      {panjang && (
        <button className="tombol kedua" aria-expanded={buka} onClick={() => setBuka(!buka)}>
          {buka ? 'Ringkas lagi' : 'Tampilkan semua'}
        </button>
      )}
    </section>
  )
}

function Sitasi({ b }: { b: Bahan }) {
  const kurang = dataKurang(b)
  const bahasa = usePengaturan('bahasaSitasi')
  if (bahasa === undefined) return null
  return (
    <section className="kartu">
      <h2>Sitasi APA edisi 7</h2>
      <BarisSitasi nama="Daftar pustaka" isi={daftarPustaka(b, bahasa ?? 'inggris')} />
      <BarisSitasi nama="Dalam teks" isi={sitasiTeks(b, bahasa ?? 'inggris')} />
      {kurang.length > 0 && (
        <p className="sitasi-kurang">
          <strong>Belum diisi:</strong> {kurang.join(', ')}. Sitasi tetap bisa dipakai, tetapi{' '}
          <a href={`#/ubah-bahan/${b.id}`}>lengkapi</a> kalau datanya ada.
        </p>
      )}
      {b.jenis === 'catatan' && (
        <p className="redup kecil">Di APA, catatan pribadi biasanya tidak dimasukkan ke daftar pustaka.</p>
      )}
      <p className="redup kecil">
        Judul disalin persis seperti diketik. Di APA, huruf besar hanya di awal judul dan pada nama diri.
      </p>
    </section>
  )
}

async function salin(isi: Potongan[]) {
  const polos = teksPolos(isi)
  try {
    const jadi = (jenis: string, teks: string) => new Blob([teks], { type: jenis })
    await navigator.clipboard.write([
      new ClipboardItem({ 'text/html': jadi('text/html', teksHtml(isi)), 'text/plain': jadi('text/plain', polos) }),
    ])
  } catch {
    await navigator.clipboard.writeText(polos)
  }
}

function BarisSitasi({ nama, isi }: { nama: string; isi: Potongan[] }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  return (
    <div className="sitasi">
      <h3>{nama}</h3>
      <p>{isi.map((p, i) => (p.miring ? <em key={i}>{p.teks}</em> : p.teks))}</p>
      <button
        className="tombol kedua"
        aria-label={`Salin sitasi: ${nama.toLowerCase()}`}
        onClick={() =>
          salin(isi).then(
            () => setKabar({ jenis: 'sukses', teks: 'Tersalin.' }),
            () => setKabar({ jenis: 'gagal', teks: 'Tidak bisa menyalin. Tekan lama teksnya, lalu pilih Salin.' }),
          )
        }
      >
        <Copy size={20} aria-hidden />
        Salin sitasi
      </button>
      <Pesan kabar={kabar} />
    </div>
  )
}
