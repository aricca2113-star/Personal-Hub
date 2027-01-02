import { useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react'
import type { Refleksi } from '../data/db'
import {
  buangDrafRefleksi,
  ISI_REFLEKSI,
  refleksiKosong,
  samaRefleksi,
  simpanDrafRefleksi,
  simpanRefleksi,
} from '../data/refleksi'
import { namaMinggu, SOROTAN_KOSONG, susunReview, teksReview, type Bagian, type Baris, type Review as IsiReview } from '../data/review'
import { dariIso, formatHariMinggu, formatTanggal, geserHari, isoTanggal } from '../format'
import { useAlamat, useDataReview, useDrafRefleksi, useHariIni, useRefleksi } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, Garis, Pesan, TombolHapus, type Kabar } from '../komponen'
import { suasana } from './Jurnal'

// `replace`, supaya tombol Kembali tidak menelusuri minggu satu per satu.
const bukaMinggu = (senin: string) => window.location.replace(`#/review/${senin}`)

export default function Review() {
  const diminta = useAlamat().split('/')[1] ?? ''
  const hariIni = isoTanggal(useHariIni())
  const data = useDataReview()
  const sah = /^\d{4}-\d{2}-\d{2}$/.test(diminta) && !Number.isNaN(dariIso(diminta).getTime()) && diminta <= hariIni
  if (data === null) return <GagalBaca />
  if (!data) return null

  const review = susunReview(data, sah ? diminta : hariIni, hariIni)
  const { senin, berjalan } = review.minggu
  return (
    <>
      <div>
        <div className="pilih-bulan pilih-minggu">
          <button
            className="tombol-ikon"
            aria-label="Minggu sebelumnya"
            onClick={() => bukaMinggu(geserHari(senin, -7))}
          >
            <ChevronLeft size={22} aria-hidden />
          </button>
          <h2 aria-live="polite">{namaMinggu(senin)}</h2>
          <button
            className="tombol-ikon"
            aria-label="Minggu berikutnya"
            disabled={berjalan}
            onClick={() => bukaMinggu(geserHari(senin, 7))}
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        </div>
        {berjalan && <p className="redup kecil tengah">Minggu ini masih berjalan, angkanya sementara.</p>}
      </div>
      <IsiMinggu key={senin} review={review} />
    </>
  )
}

/** Dipasang ulang setiap ganti minggu, supaya draf refleksi dibaca lagi dari penyimpanan. */
function IsiMinggu({ review }: { review: IsiReview }) {
  const { senin } = review.minggu
  const semua = useRefleksi()
  const draf = useDrafRefleksi()
  // `undefined` = belum disentuh, `null` = baru disimpan atau dibuang.
  const [ketikan, setKetikan] = useState<Refleksi | null | undefined>()
  const [kabar, setKabar] = useState<Kabar>(null)

  const gagal = semua === null || draf === null
  const siap = !!semua && !!draf
  const asli = semua?.find((r) => r.minggu === senin) ?? refleksiKosong(senin)
  const belumDisimpan = ketikan === undefined ? draf?.find((r) => r.minggu === senin) : ketikan
  const isi = belumDisimpan ?? asli

  return (
    <>
      <section className="kartu">
        <h2>Sorotan</h2>
        {review.sorotan.length ? (
          <ul className="poin">
            {review.sorotan.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        ) : (
          <p className="redup">{SOROTAN_KOSONG}</p>
        )}
      </section>
      <div className="dua-kolom rapat">
        {review.bagian.map((b) => (
          <KartuBagian key={b.judul} b={b} />
        ))}
      </div>
      {gagal && <GagalBaca />}
      {siap && (
        <>
          <FormRefleksi isi={isi} asli={asli} adaDraf={!!belumDisimpan} ubahKetikan={setKetikan} />
          <div className="akhir-latihan">
            <button
              className="tombol kedua"
              onClick={() =>
                navigator.clipboard.writeText(teksReview(review, isi)).then(
                  () => setKabar({ jenis: 'sukses', teks: 'Ringkasan tersalin.' }),
                  () => setKabar({ jenis: 'gagal', teks: 'Tidak bisa menyalin. Coba ketuk tombolnya sekali lagi.' }),
                )
              }
            >
              <Copy size={20} aria-hidden />
              Salin ringkasan
            </button>
            <Pesan kabar={kabar} />
          </div>
        </>
      )}
    </>
  )
}

function KartuBagian({ b }: { b: Bagian }) {
  return (
    <section className="kartu">
      <h2>{b.judul}</h2>
      {b.utama && (
        <div className="utama-review">
          <p className="redup kecil">{b.utama.nama}</p>
          <p className="angka-besar">{b.utama.nilai}</p>
          {b.utama.garis !== undefined && <Garis isi={b.utama.garis} />}
          {b.utama.ket && <p className="redup">{b.utama.ket}</p>}
        </div>
      )}
      {b.suasana?.some((s) => s.suasana) && <DeretSuasana isi={b.suasana} />}
      {b.baris.length > 0 && (
        <ul className="baris-review">
          {b.baris.map((x, i) => (
            <SatuBaris key={i} b={x} />
          ))}
        </ul>
      )}
      {[b.kosong, ...b.catatan].filter(Boolean).map((c) => (
        <p key={c} className="redup">
          {c}
        </p>
      ))}
    </section>
  )
}

const SatuBaris = ({ b }: { b: Baris }) => (
  <li>
    <p className="kemajuan">
      <span>{b.nama}</span>
      <strong>{b.nilai}</strong>
    </p>
    {b.garis !== undefined && <Garis isi={b.garis} tipis />}
    {b.ket && <p className="redup kecil">{b.ket}</p>}
  </li>
)

function DeretSuasana({ isi }: { isi: NonNullable<Bagian['suasana']> }) {
  return (
    <ul className="tujuh deret-suasana" aria-label="Suasana hati Senin sampai Minggu">
      {isi.map(({ tanggal, suasana: n }) => {
        const s = suasana(n)
        return (
          <li
            key={tanggal}
            className={s ? `suasana-${s.nilai}` : ''}
            aria-label={`${formatTanggal(dariIso(tanggal))}: ${s?.nama ?? 'tidak diisi'}`}
          >
            <span aria-hidden>{formatHariMinggu(dariIso(tanggal))}</span>
            {s ? <s.Ikon size={22} aria-hidden /> : <span aria-hidden>–</span>}
            <span aria-hidden>{s?.nama}</span>
          </li>
        )
      })}
    </ul>
  )
}

function FormRefleksi(p: {
  isi: Refleksi
  asli: Refleksi
  adaDraf: boolean
  ubahKetikan: (r: Refleksi | null) => void
}) {
  const { isi, asli } = p
  const [kabar, setKabar] = useState<Kabar>(null)
  const kosong = samaRefleksi(asli, refleksiKosong(isi.minggu))

  function ubah(baru: Partial<Refleksi>) {
    const gabung = { ...isi, ...baru }
    p.ubahKetikan(samaRefleksi(gabung, asli) ? null : gabung)
    setKabar(null)
    simpanDrafRefleksi(gabung).catch(() => setKabar(GAGAL_SIMPAN))
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const dihapus = ISI_REFLEKSI.every(({ kunci }) => !isi[kunci].trim())
    if (dihapus && kosong) return setKabar({ jenis: 'gagal', teks: 'Tulis minimal satu isian dulu.' })
    try {
      await simpanRefleksi(isi)
      p.ubahKetikan(null)
      setKabar({ jenis: 'sukses', teks: dihapus ? 'Refleksi minggu ini dihapus.' : 'Tersimpan.' })
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  return (
    <section className="kartu">
      <form className="formulir" onSubmit={simpan}>
        <h2>Refleksi</h2>
        {ISI_REFLEKSI.map(({ kunci, nama }) => (
          <div className="isian lebar" key={kunci}>
            <label htmlFor={`refleksi-${kunci}`}>{nama}</label>
            <div className="kotak">
              <textarea
                id={`refleksi-${kunci}`}
                rows={2}
                maxLength={1000}
                value={isi[kunci]}
                onChange={(e) => ubah({ [kunci]: e.target.value })}
              />
            </div>
          </div>
        ))}
        {p.adaDraf && !kabar && <p className="redup">Belum disimpan. Tulisan ini aman sebagai draf.</p>}
        <Pesan kabar={kabar} />
        <button className="tombol">Simpan refleksi</button>
        {p.adaDraf && (
          <TombolHapus
            teks="Buang draf"
            akibat={kosong ? 'Tulisan ini akan hilang.' : 'Isinya kembali ke refleksi yang terakhir disimpan.'}
            hapus={() =>
              buangDrafRefleksi(isi.minggu).then(
                () => {
                  p.ubahKetikan(null)
                  setKabar(null)
                },
                () => setKabar(GAGAL_SIMPAN),
              )
            }
          />
        )}
      </form>
    </section>
  )
}
