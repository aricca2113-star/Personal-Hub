import { useState, type FormEvent } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Copy, Plus, Search, Utensils } from 'lucide-react'
import type { Makan as JenisMakan, Makanan, WaktuMakan } from '../data/db'
import {
  catatMakan,
  hapusMakan,
  hapusMakanan,
  MakananSudahAda,
  salinMakan,
  simpanMakanan,
  totalProtein,
  ubahPorsi,
  urutMakanan,
  WAKTU_MAKAN,
} from '../data/makan'
import { dariIso, formatGram, formatHari, geserHari, isoTanggal } from '../format'
import { useAlamat, useHariIni, useMakan, useMakanan, usePengaturan } from '../kait'
import { Dialog, GAGAL_SIMPAN, GagalBaca, Garis, IsianTakar, Kosong, Pesan, TombolHapus, type Kabar } from '../komponen'

const tanggalSah = (t: string, hariIni: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(dariIso(t).getTime()) && t < hariIni ? t : hariIni

/** "2 butir", tetapi "2 × 100 gram". */
const teksPorsi = (porsi: number, satuan: string) => `${formatGram(porsi)} ${/^\d/.test(satuan) ? '× ' : ''}${satuan}`
const perSatuan = (m: Pick<Makanan, 'protein' | 'satuan'>) => `${formatGram(m.protein)} g per ${m.satuan}`

/** Dipakai juga di Beranda. Melewati target adalah hal baik, jadi garisnya tidak memerah. */
export function ProteinHari({ total, target }: { total: number; target: number | null }) {
  return (
    <>
      <p>
        <span className="angka-besar">{formatGram(total)}</span>{' '}
        <span className="redup">{target ? `dari ${formatGram(target)} gram protein` : 'gram protein'}</span>
      </p>
      {target ? (
        <>
          <Garis isi={Math.min(1, total / target)} />
          <p className={total >= target ? 'aksen' : 'redup'}>
            {total >= target ? 'Target tercapai' : `Kurang ${formatGram(target - total)} gram lagi`}
          </p>
        </>
      ) : (
        <p>
          Target protein belum diisi. <a href="#/pengaturan">Isi di Pengaturan</a>
        </p>
      )}
    </>
  )
}

const bukaHari = (tanggal: string) => window.location.replace(`#/olahraga/makan/${tanggal}`)

export default function Makan() {
  const hariIni = isoTanggal(useHariIni())
  const tanggal = tanggalSah(useAlamat().split('/')[2] ?? '', hariIni)
  const kemarin = geserHari(tanggal, -1)
  const duaHari = useMakan(kemarin, tanggal)
  const target = usePengaturan('targetProtein')
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [kabar, setKabar] = useState<Kabar>(null)
  if (duaHari === null) return <GagalBaca />
  if (!duaHari || target === undefined) return null

  const isi = duaHari.filter((m) => m.tanggal === tanggal)
  const pilihan = isi.find((m) => m.id === dipilih)
  const pada = (t: string, w: WaktuMakan) => duaHari.filter((m) => m.tanggal === t && m.waktu === w)
  const bisaDisalin = WAKTU_MAKAN.map((w) => w.waktu).filter((w) => !pada(tanggal, w).length && pada(kemarin, w).length)
  const teksKemarin = tanggal === hariIni ? 'kemarin' : 'hari sebelumnya'
  const salin = (waktu: WaktuMakan[]) =>
    salinMakan(kemarin, tanggal, waktu).then(
      () => setKabar(null),
      () => setKabar(GAGAL_SIMPAN),
    )

  return (
    <>
      <section className="kartu">
        <div className="pilih-bulan">
          <button className="tombol-ikon" aria-label="Hari sebelumnya" onClick={() => bukaHari(kemarin)}>
            <ChevronLeft size={22} aria-hidden />
          </button>
          <h2 aria-live="polite">{tanggal === hariIni ? 'Hari ini' : formatHari(tanggal)}</h2>
          <button
            className="tombol-ikon"
            aria-label="Hari berikutnya"
            disabled={tanggal === hariIni}
            onClick={() => bukaHari(geserHari(tanggal, 1))}
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        </div>
        <ProteinHari total={totalProtein(isi)} target={target} />
        {bisaDisalin.length > 1 && (
          <button className="tombol kedua" onClick={() => salin(bisaDisalin)}>
            <Copy size={20} aria-hidden />
            Salin semua dari {teksKemarin}
          </button>
        )}
        <Pesan kabar={kabar} />
      </section>

      <div className="dua-kolom rapat">
        {WAKTU_MAKAN.map(({ waktu, nama }) => {
          const daftar = pada(tanggal, waktu)
          return (
            <section className="kartu daftar" key={waktu}>
              <div className="kepala-daftar">
                <h2>{nama}</h2>
                {daftar.length > 0 && <span>{formatGram(totalProtein(daftar))} g</span>}
              </div>
              <ul>
                {daftar.map((m) => (
                  <li key={m.id}>
                    <button className="baris-kategori" onClick={() => setDipilih(m.id)}>
                      <span>
                        {m.nama}
                        <small>{teksPorsi(m.porsi, m.satuan)}</small>
                      </span>
                      <span className="nominal">{formatGram(m.protein * m.porsi)} g</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="aksi-makan">
                <a className="tombol kedua" href={`#/tambah-makan/${tanggal}/${waktu}`} aria-label={`Tambah ${nama}`}>
                  <Plus size={20} aria-hidden />
                  Tambah
                </a>
                {bisaDisalin.includes(waktu) && (
                  <button className="tombol kedua" onClick={() => salin([waktu])}>
                    <Copy size={20} aria-hidden />
                    Salin dari {teksKemarin}
                  </button>
                )}
              </div>
            </section>
          )
        })}
      </div>

      <ul className="kartu daftar">
        <li>
          <a href="#/makanan">
            <Utensils size={22} aria-hidden className="aksen" />
            <span>
              Daftar makanan
              <small>Ubah protein per porsi atau tambah makanan</small>
            </span>
            <ChevronRight size={20} aria-hidden className="redup" />
          </a>
        </li>
      </ul>

      {pilihan && (
        <Dialog key={pilihan.id} judul={pilihan.nama} tutup={() => setDipilih(null)}>
          <UbahMakan m={pilihan} selesai={() => setDipilih(null)} />
        </Dialog>
      )}
    </>
  )
}

function UbahMakan({ m, selesai }: { m: JenisMakan; selesai: () => void }) {
  const [porsi, setPorsi] = useState<number | null>(m.porsi)
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)
  return (
    <>
      <p className="redup">{perSatuan(m)}</p>
      <IsianTakar nama="jumlah porsi" satuan={m.satuan} desimal langkah={0.5} min={0.5} nilai={porsi} ubah={setPorsi} />
      <Pesan kabar={kabar} />
      <button className="tombol" disabled={!porsi} onClick={() => ubahPorsi(m, porsi!).then(selesai, gagal)}>
        Simpan
      </button>
      <TombolHapus
        teks="Hapus"
        akibat="Makanannya tetap ada di daftar makanan."
        hapus={() => hapusMakan(m.id).then(selesai, gagal)}
      />
    </>
  )
}

export function TambahMakan() {
  const hariIni = isoTanggal(useHariIni())
  const [, diminta = '', waktuDiminta] = useAlamat().split('/')
  const tanggal = tanggalSah(diminta, hariIni)
  const { waktu, nama } = WAKTU_MAKAN.find((w) => w.waktu === waktuDiminta) ?? WAKTU_MAKAN[0]
  const makanan = useMakanan()
  const terpakai = useMakan(geserHari(tanggal, -30), tanggal)
  const [cari, setCari] = useState('')
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [baru, setBaru] = useState(false)
  if (makanan === null || terpakai === null) return <GagalBaca />
  if (!makanan || !terpakai) return null

  const isi = terpakai.filter((m) => m.tanggal === tanggal && m.waktu === waktu)
  // Yang sudah dicatat hari ini tidak ikut menentukan urutan, supaya daftar tidak bergeser sambil dipakai.
  const urut = urutMakanan(
    makanan,
    terpakai.filter((m) => m.tanggal < tanggal),
  )
  const kata = cari.trim().toLowerCase()
  const tampil = urut.filter((m) => m.nama.toLowerCase().includes(kata))

  return (
    <>
      <section className="kartu">
        <div className="kemajuan">
          <h2>
            {nama}, {tanggal === hariIni ? 'hari ini' : formatHari(tanggal)}
          </h2>
          <span>{formatGram(totalProtein(isi))} g</span>
        </div>
        <p className="redup" role="status">
          {isi.length ? isi.map((m) => `${m.nama} ${teksPorsi(m.porsi, m.satuan)}`).join(', ') : 'Ketuk makanan di bawah untuk mencatat.'}
        </p>
        {isi.length > 0 && (
          <a className="tombol" href={`#/olahraga/makan/${tanggal}`}>
            Selesai
          </a>
        )}
      </section>
      <div className="kotak cari">
        <Search size={20} aria-hidden className="redup" />
        <input
          type="search"
          aria-label="Cari makanan"
          placeholder="Cari makanan"
          autoComplete="off"
          enterKeyHint="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
      <ul className="kartu daftar">
        {tampil.map((m) => (
          <li key={m.id}>
            <BarisMakanan m={m} terbuka={dipilih === m.id} tekan={() => setDipilih(dipilih === m.id ? null : m.id)} />
            {dipilih === m.id && (
              <PilihPorsi
                m={m}
                catat={(porsi) =>
                  catatMakan(tanggal, waktu, m, porsi).then(() => {
                    setDipilih(null)
                    setCari('')
                    window.scrollTo(0, 0)
                  })
                }
              />
            )}
          </li>
        ))}
        <li>
          <button className="baris-kategori" onClick={() => setBaru(true)}>
            <span>{kata && !tampil.length ? `Tambah “${cari.trim()}” ke daftar` : 'Tambah makanan'}</span>
            <Plus size={20} aria-hidden className="aksen" />
          </button>
        </li>
      </ul>
      {baru && (
        <Dialog judul="Tambah makanan" tutup={() => setBaru(false)}>
          <FormMakanan
            nama={cari.trim()}
            selesai={(m) => {
              setBaru(false)
              if (!m) return
              setCari(m.nama)
              setDipilih(m.id)
            }}
          />
        </Dialog>
      )}
    </>
  )
}

function BarisMakanan({ m, terbuka, tekan }: { m: Makanan; terbuka: boolean; tekan: () => void }) {
  return (
    <button className="baris-kategori" aria-expanded={terbuka} onClick={tekan}>
      <span>
        {m.nama}
        <small>
          {perSatuan(m)}
          {m.perkiraan && ' (perkiraan)'}
        </small>
      </span>
      <ChevronDown size={20} aria-hidden className="redup" />
    </button>
  )
}

function PilihPorsi({ m, catat }: { m: Makanan; catat: (porsi: number) => Promise<void> }) {
  const [porsi, setPorsi] = useState<number | null>(1)
  const [kabar, setKabar] = useState<Kabar>(null)
  const [sibuk, setSibuk] = useState(false)
  return (
    <div className="formulir form-kategori">
      <IsianTakar nama="jumlah porsi" satuan={m.satuan} desimal langkah={0.5} min={0.5} nilai={porsi} ubah={setPorsi} />
      <Pesan kabar={kabar} />
      <button
        className="tombol"
        disabled={!porsi || sibuk}
        onClick={() => {
          setSibuk(true)
          catat(porsi!).catch(() => {
            setSibuk(false)
            setKabar(GAGAL_SIMPAN)
          })
        }}
      >
        Catat {formatGram(m.protein * (porsi ?? 0))} g protein
      </button>
    </div>
  )
}

function FormMakanan(p: { awal?: Makanan; nama?: string; selesai: (m?: Makanan) => void }) {
  const { awal } = p
  const [nama, setNama] = useState(awal?.nama ?? p.nama ?? '')
  const [satuan, setSatuan] = useState(awal?.satuan ?? '')
  const [protein, setProtein] = useState<number | null>(awal?.protein ?? null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = (e?: unknown) =>
    setKabar(e instanceof MakananSudahAda ? { jenis: 'gagal', teks: 'Makanan ini sudah ada di daftar.' } : GAGAL_SIMPAN)

  function simpan(e: FormEvent) {
    e.preventDefault()
    const kurang = !nama.trim()
      ? 'Isi nama makanannya dulu.'
      : !satuan.trim()
        ? 'Isi satuan porsinya dulu, misalnya piring.'
        : protein === null && 'Isi gram proteinnya dulu. Boleh 0.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    simpanMakanan({ id: awal?.id, nama: nama.trim(), satuan: satuan.trim(), protein: protein! }).then(p.selesai, gagal)
  }

  return (
    <form className="formulir" onSubmit={simpan}>
      <div className="isian">
        <label htmlFor="nama-makanan">Nama</label>
        <div className="kotak">
          <input
            id="nama-makanan"
            autoComplete="off"
            maxLength={50}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
        </div>
      </div>
      <div className="isian">
        <label htmlFor="satuan-makanan">Satuan porsi</label>
        <div className="kotak">
          <input
            id="satuan-makanan"
            autoComplete="off"
            maxLength={20}
            placeholder="piring, potong, 100 gram"
            value={satuan}
            onChange={(e) => setSatuan(e.target.value)}
          />
        </div>
      </div>
      <div className="isian">
        <label htmlFor="protein-makanan">Protein per satu porsi</label>
        <IsianTakar id="protein-makanan" nama="protein" satuan="gram" desimal nilai={protein} ubah={setProtein} />
      </div>
      {awal && <p className="redup kecil">Berlaku untuk catatan berikutnya. Catatan yang sudah ada tidak berubah.</p>}
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <button className="tombol">Simpan</button>
        {awal && (
          <TombolHapus
            teks="Hapus"
            akibat="Catatan makan yang sudah ada tidak ikut terhapus."
            hapus={() => hapusMakanan(awal.id).then(() => p.selesai(), gagal)}
          />
        )}
      </div>
    </form>
  )
}

export function DaftarMakanan() {
  const makanan = useMakanan()
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const [baru, setBaru] = useState(false)
  if (makanan === null) return <GagalBaca />
  if (!makanan) return null
  return (
    <>
      <button className="tombol" onClick={() => setBaru(true)}>
        <Plus size={20} aria-hidden />
        Tambah makanan
      </button>
      <p className="redup">
        Angka bertanda perkiraan adalah nilai umum. Ubah kalau kamu tahu angka yang lebih tepat, misalnya dari kemasan.
      </p>
      {!makanan.length && <Kosong>Belum ada makanan di daftar.</Kosong>}
      {makanan.length > 0 && (
        <ul className="kartu daftar">
          {urutMakanan(makanan, []).map((m) => (
            <li key={m.id}>
              <BarisMakanan m={m} terbuka={terbuka === m.id} tekan={() => setTerbuka(terbuka === m.id ? null : m.id)} />
              {terbuka === m.id && (
                <div className="form-kategori">
                  <FormMakanan awal={m} selesai={() => setTerbuka(null)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {baru && (
        <Dialog judul="Tambah makanan" tutup={() => setBaru(false)}>
          <FormMakanan selesai={() => setBaru(false)} />
        </Dialog>
      )}
    </>
  )
}
