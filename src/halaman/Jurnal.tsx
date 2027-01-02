import { useState, type FormEvent } from 'react'
import {
  Angry,
  ChevronLeft,
  ChevronRight,
  Frown,
  Laugh,
  NotebookPen,
  Search,
  Smile,
  type LucideIcon,
} from 'lucide-react'
import type { Jurnal as JenisJurnal, Suasana } from '../data/db'
import { buangDraf, cariJurnal, cuplikan, kotakKalender, NAMA_SUASANA, simpanDraf, simpanJurnal } from '../data/jurnal'
import { dariIso, formatAngka, formatBulan, formatTanggal, geserBulan, isoTanggal } from '../format'
import { useAlamat, useDrafJurnal, useHariIni, useJurnal } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, Pesan, TombolHapus, type Kabar } from '../komponen'
import { namaHari, URUTAN_HARI } from './Target'

const SUASANA: { nilai: Suasana; nama: string; Ikon: LucideIcon }[] = [
  { nilai: 1, nama: NAMA_SUASANA[1], Ikon: Angry },
  { nilai: 2, nama: NAMA_SUASANA[2], Ikon: Frown },
  { nilai: 3, nama: NAMA_SUASANA[3], Ikon: Smile },
  { nilai: 4, nama: NAMA_SUASANA[4], Ikon: Laugh },
]
export const suasana = (n: Suasana | null | undefined) => SUASANA.find((s) => s.nilai === n)

const bukaBulan = (bulan: string) => window.location.replace(`#/jurnal/${bulan}`)

export default function Jurnal() {
  const diminta = useAlamat().split('/')[1] ?? ''
  const semua = useJurnal()
  const hariIni = isoTanggal(useHariIni())
  // Disimpan di riwayat peramban, supaya hasil pencarian masih ada saat kembali dari sebuah catatan.
  const [cari, setCari] = useState<string>(() => window.history.state?.cari ?? '')
  const bulanIni = hariIni.slice(0, 7)
  const bulan = /^\d{4}-(0[1-9]|1[0-2])$/.test(diminta) && diminta < bulanIni ? diminta : bulanIni

  if (semua === null) return <GagalBaca />
  if (!semua) return null

  return (
    <>
      <a className="tombol" href={`#/tulis/${hariIni}`}>
        <NotebookPen size={20} aria-hidden />
        {semua.some((j) => j.tanggal === hariIni) ? 'Ubah jurnal hari ini' : 'Tulis jurnal hari ini'}
      </a>
      <DrafTertinggal />
      <div className="kotak cari">
        <Search size={20} aria-hidden className="redup" />
        <input
          type="search"
          aria-label="Cari di jurnal"
          placeholder="Cari di jurnal"
          autoComplete="off"
          enterKeyHint="search"
          value={cari}
          onChange={(e) => {
            setCari(e.target.value)
            window.history.replaceState({ cari: e.target.value }, '')
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
      {cari.trim() ? (
        <Hasil hasil={cariJurnal(semua, cari)} cari={cari} />
      ) : (
        <Kalender bulan={bulan} hariIni={hariIni} semua={semua} />
      )}
    </>
  )
}

/** Jalan kembali ke tulisan yang belum disimpan, termasuk dari hari-hari sebelumnya. */
function DrafTertinggal() {
  const draf = useDrafJurnal()
  if (!draf?.length) return null
  return (
    <section className="kartu">
      <h2>Jurnal belum disimpan</h2>
      <ul className="tautan-draf">
        {draf.map((d) => (
          <li key={d.tanggal}>
            <a className="tombol kedua" href={`#/tulis/${d.tanggal}`}>
              Lanjutkan {formatTanggal(dariIso(d.tanggal))}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Hasil({ hasil, cari }: { hasil: JenisJurnal[]; cari: string }) {
  return (
    <section className="kartu daftar">
      <p className="kosong redup" role="status">
        {hasil.length ? `${formatAngka(hasil.length)} catatan ditemukan` : 'Tidak ada catatan yang cocok.'}
      </p>
      <ul>
        {hasil.map((j) => {
          const s = suasana(j.suasana)
          return (
            <li key={j.tanggal}>
              <a href={`#/tulis/${j.tanggal}`}>
                <span>
                  <small>{formatTanggal(dariIso(j.tanggal))}</small>
                  {cuplikan(j.teks, cari)}
                </span>
                {s && <s.Ikon size={24} className="aksen" aria-label={s.nama} />}
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Kalender({ bulan, hariIni, semua }: { bulan: string; hariIni: string; semua: JenisJurnal[] }) {
  const isi = new Map(semua.map((j) => [j.tanggal, j]))
  return (
    <section className="kartu">
      <div className="pilih-bulan">
        <button className="tombol-ikon" aria-label="Bulan sebelumnya" onClick={() => bukaBulan(geserBulan(bulan, -1))}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <h2 aria-live="polite">{formatBulan(bulan)}</h2>
        <button
          className="tombol-ikon"
          aria-label="Bulan berikutnya"
          disabled={bulan >= hariIni.slice(0, 7)}
          onClick={() => bukaBulan(geserBulan(bulan, 1))}
        >
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>
      <div className="tujuh nama-hari redup" aria-hidden>
        {URUTAN_HARI.map((h) => (
          <span key={h}>{namaHari(h)}</span>
        ))}
      </div>
      <div className="tujuh kalender">
        {kotakKalender(bulan).map((t, i) => {
          if (!t) return <span key={i} />
          const angka = Number(t.slice(8))
          if (t > hariIni) {
            return (
              <span key={t} className="tanggal redup">
                {angka}
              </span>
            )
          }
          const j = isi.get(t)
          const s = suasana(j?.suasana)
          const Ikon = s?.Ikon ?? (j && NotebookPen)
          return (
            <a
              key={t}
              href={`#/tulis/${t}`}
              className={`tanggal ${s ? `suasana-${s.nilai}` : ''}`}
              aria-current={t === hariIni ? 'date' : undefined}
              aria-label={`${formatTanggal(dariIso(t))}: ${s?.nama ?? (j ? 'ada catatan' : 'belum ada catatan')}`}
            >
              {angka}
              {Ikon && <Ikon size={20} aria-hidden />}
            </a>
          )
        })}
      </div>
      {!semua.length && <p className="redup">Belum ada catatan. Ketuk tanggal untuk menulis, juga untuk hari yang sudah lewat.</p>}
      <p className="keterangan kecil redup">
        {SUASANA.map(({ nilai, nama, Ikon }) => (
          <span key={nilai}>
            <Ikon size={18} aria-hidden /> {nama}
          </span>
        ))}
      </p>
    </section>
  )
}

export function TulisJurnal() {
  const diminta = useAlamat().split('/')[1] ?? ''
  const hariIni = isoTanggal(useHariIni())
  const sah = /^\d{4}-\d{2}-\d{2}$/.test(diminta) && !Number.isNaN(dariIso(diminta).getTime()) && diminta <= hariIni
  const tanggal = sah ? diminta : hariIni
  const semua = useJurnal()
  const draf = useDrafJurnal()
  if (semua === null || draf === null) return <GagalBaca />
  if (!semua || !draf) return null
  const cari = (isi: JenisJurnal[]) => isi.find((j) => j.tanggal === tanggal)
  return <FormJurnal key={tanggal} tanggal={tanggal} awal={cari(semua)} drafAwal={cari(draf)} />
}

type Isi = Pick<JenisJurnal, 'teks' | 'suasana'>

function FormJurnal({ tanggal, awal, drafAwal }: { tanggal: string; awal?: JenisJurnal; drafAwal?: JenisJurnal }) {
  const [draf, setDraf] = useState<Isi | null>(drafAwal ?? null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const isi: Isi = draf ?? { teks: awal?.teks ?? '', suasana: awal?.suasana ?? null }

  function ubah(baru: Partial<Isi>) {
    const gabung = { ...isi, ...baru }
    setDraf(gabung.teks === (awal?.teks ?? '') && gabung.suasana === (awal?.suasana ?? null) ? null : gabung)
    setKabar(null)
    simpanDraf({ tanggal, teks: gabung.teks, suasana: gabung.suasana }).catch(() => setKabar(GAGAL_SIMPAN))
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const kosong = !isi.teks.trim() && !isi.suasana
    if (kosong && !awal) {
      return setKabar({ jenis: 'gagal', teks: 'Pilih suasana hati atau tulis catatannya dulu.' })
    }
    try {
      await simpanJurnal({ tanggal, teks: isi.teks, suasana: isi.suasana })
      setDraf(null)
      setKabar({ jenis: 'sukses', teks: kosong ? 'Catatan dihapus dari tanggal ini.' : 'Tersimpan.' })
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  return (
    <section className="kartu">
      <form className="formulir" onSubmit={simpan}>
        <h2>{formatTanggal(dariIso(tanggal))}</h2>
        <div className="isian">
          <label htmlFor="teks-jurnal">Catatan singkat</label>
          <div className="kotak">
            <textarea
              id="teks-jurnal"
              rows={5}
              maxLength={2000}
              value={isi.teks}
              onChange={(e) => ubah({ teks: e.target.value })}
            />
          </div>
        </div>
        <div className="isian">
          <span id="label-suasana">Suasana hati</span>
          <div className="suasana" role="group" aria-labelledby="label-suasana">
            {SUASANA.map(({ nilai, nama, Ikon }) => (
              <button
                key={nilai}
                type="button"
                aria-pressed={isi.suasana === nilai}
                onClick={() => ubah({ suasana: isi.suasana === nilai ? null : nilai })}
              >
                <Ikon size={28} aria-hidden />
                {nama}
              </button>
            ))}
          </div>
        </div>
        {draf && !kabar && <p className="redup">Belum disimpan. Tulisan ini aman sebagai draf.</p>}
        <Pesan kabar={kabar} />
        <button className="tombol">Simpan</button>
        {draf && (
          <TombolHapus
            teks="Buang draf"
            akibat={awal ? 'Isinya kembali ke catatan yang terakhir disimpan.' : 'Tulisan ini akan hilang.'}
            hapus={() =>
              buangDraf(tanggal).then(
                () => {
                  setDraf(null)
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
