import { useState } from 'react'
import { CalendarDays, Check, ChevronRight, History, ListChecks } from 'lucide-react'
import type { HariLatihan, IsianLatihan, JenisLatihan, Latihan, Sesi } from '../data/db'
import {
  angkaTerakhir,
  belumDisimpan,
  bukaLagi,
  gantiJenis,
  idSesi,
  JENIS_HARI,
  jenisPada,
  NAMA_JENIS,
  selesaikanSesi,
  simpanBerjalan,
  susunIsian,
} from '../data/olahraga'
import { dariIso, formatHari, formatKg, formatTanggal, isoTanggal } from '../format'
import { useAlamat, useHariIni, useHariLatihan, useJadwalLatihan, useProgram, useSesi } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, IsianTakar, Pesan, TombolHapus, type Kabar } from '../komponen'
import KemajuanOlahraga from './KemajuanOlahraga'
import Makan from './Makan'

const BAGIAN = [
  { alamat: '', nama: 'Latihan', Isi: HalamanLatihan },
  { alamat: 'makan', nama: 'Makan', Isi: Makan },
  { alamat: 'kemajuan', nama: 'Kemajuan', Isi: KemajuanOlahraga },
]

export default function Olahraga() {
  const diminta = useAlamat().split('/')[1] ?? ''
  const { alamat, Isi } = BAGIAN.find((b) => b.alamat === diminta) ?? BAGIAN[0]
  return (
    <>
      <div className="segmen">
        {BAGIAN.map((b) => (
          <button
            key={b.alamat}
            aria-pressed={alamat === b.alamat}
            onClick={() => window.location.replace(`#/olahraga${b.alamat && `/${b.alamat}`}`)}
          >
            {b.nama}
          </button>
        ))}
      </div>
      <Isi />
    </>
  )
}

function HalamanLatihan() {
  const hariIni = isoTanggal(useHariIni())
  const program = useProgram()
  const jadwal = useJadwalLatihan()
  const hari = useHariLatihan()
  const sesi = useSesi()
  const [kabar, setKabar] = useState<Kabar>(null)
  if (program === null || jadwal === null || hari === null || sesi === null) return <GagalBaca />
  if (!program || !jadwal || !hari || !sesi) return null

  const kini = hari.find((h) => h.tanggal === hariIni)
  const jenis = jenisPada(hariIni, jadwal, kini)
  const latihan = program.find((p) => p.jenis === jenis)?.latihan ?? []
  const berjalan = jenis === 'off' ? undefined : kini?.berjalan[jenis]
  const tersimpan = jenis === 'off' ? undefined : sesi.find((s) => s.id === idSesi(hariIni, jenis))

  return (
    <>
      <BelumDisimpan hari={hari} hariIni={hariIni} />
      <section className="kartu">
        <h2>{formatTanggal(dariIso(hariIni))}</h2>
        <div className="pilihan empat" role="group" aria-label="Jenis hari ini">
          {JENIS_HARI.map((j) => (
            <button
              key={j}
              aria-pressed={j === jenis}
              onClick={() =>
                gantiJenis(hariIni, j).then(
                  () => setKabar(null),
                  () => setKabar(GAGAL_SIMPAN),
                )
              }
            >
              {NAMA_JENIS[j]}
            </button>
          ))}
        </div>
        {jenis !== jenisPada(hariIni, jadwal) && (
          <p className="redup kecil">Diganti untuk hari ini saja. Jadwalnya {NAMA_JENIS[jenisPada(hariIni, jadwal)]}.</p>
        )}
        <Pesan kabar={kabar} />
      </section>

      {jenis === 'off' ? (
        <section className="kartu">
          <h2>Hari istirahat</h2>
          <p>Tidak ada latihan hari ini. Makan tetap bisa dicatat.</p>
          <div className="baris-tombol">
            <a className="tombol" href="#/olahraga/makan">
              Catat makan
            </a>
          </div>
        </section>
      ) : tersimpan && !berjalan ? (
        <SesiSelesai s={tersimpan} />
      ) : (
        <FormLatihan
          key={`${hariIni}|${jenis}`}
          tanggal={hariIni}
          jenis={jenis}
          program={latihan}
          berjalan={berjalan}
          sesi={sesi}
        />
      )}

      <ul className="kartu daftar">
        {[
          {
            alamat: `program/${jenis === 'off' ? 'push' : jenis}`,
            nama: 'Atur latihan',
            ket: 'Daftar latihan Push, Pull, dan Leg',
            Ikon: ListChecks,
          },
          { alamat: 'jadwal', nama: 'Jadwal mingguan', ket: 'Jenis hari Senin sampai Minggu', Ikon: CalendarDays },
          { alamat: 'riwayat', nama: 'Riwayat latihan', ket: 'Sesi yang sudah disimpan', Ikon: History },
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
    </>
  )
}

function BelumDisimpan({ hari, hariIni }: { hari: HariLatihan[]; hariIni: string }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)
  return belumDisimpan(hari, hariIni).map(({ tanggal, jenis, isi }) => (
    <section className="kartu" key={idSesi(tanggal, jenis)}>
      <h2>
        Latihan {NAMA_JENIS[jenis]} {formatHari(tanggal)} belum disimpan
      </h2>
      <p>{isi.filter((x) => x.selesai).length} latihan sudah dicentang.</p>
      <div className="baris-tombol">
        <button className="tombol" onClick={() => selesaikanSesi(tanggal, jenis, isi).catch(gagal)}>
          Simpan sesi
        </button>
        <TombolHapus
          teks="Buang"
          akibat="Centang dan angka hari itu akan hilang."
          hapus={() => simpanBerjalan(tanggal, jenis, undefined).catch(gagal)}
        />
      </div>
      <Pesan kabar={kabar} />
    </section>
  ))
}

export function DaftarAngka({ latihan }: { latihan: Latihan[] }) {
  return (
    <dl className="rincian">
      {latihan.map((l) => (
        <div key={l.id}>
          <dt>{l.nama}</dt>
          <dd>
            {formatKg(l.beban)} <span className="redup">× {l.repetisi}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function SesiSelesai({ s }: { s: Sesi }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  return (
    <section className="kartu">
      <h2 className="aksen">Latihan {NAMA_JENIS[s.jenis]} selesai</h2>
      <DaftarAngka latihan={s.latihan} />
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <button className="tombol kedua" onClick={() => bukaLagi(s).catch(() => setKabar(GAGAL_SIMPAN))}>
          Ubah atau lanjutkan
        </button>
      </div>
    </section>
  )
}

function FormLatihan(p: {
  tanggal: string
  jenis: JenisLatihan
  program: Latihan[]
  berjalan?: IsianLatihan[]
  sesi: Sesi[]
}) {
  const { tanggal, jenis } = p
  const sesiIni = idSesi(tanggal, jenis)
  const [isi, setIsi] = useState(() => susunIsian(p.program, p.berjalan ?? [], p.sesi, sesiIni))
  const [kabar, setKabar] = useState<Kabar>(null)
  const jumlah = isi.filter((x) => x.selesai).length

  function ubah(id: string, baru: Partial<IsianLatihan>) {
    const berikut = isi.map((x) => (x.id === id ? { ...x, ...baru } : x))
    setIsi(berikut)
    setKabar(null)
    simpanBerjalan(tanggal, jenis, berikut).catch(() => setKabar(GAGAL_SIMPAN))
  }

  async function selesai() {
    if (!jumlah) return setKabar({ jenis: 'gagal', teks: 'Centang minimal satu latihan dulu.' })
    try {
      await selesaikanSesi(tanggal, jenis, isi)
      window.scrollTo(0, 0)
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  if (!isi.length) {
    return (
      <section className="kartu">
        <p>
          Belum ada latihan {NAMA_JENIS[jenis]}. <a href={`#/program/${jenis}`}>Tambah latihan</a>
        </p>
      </section>
    )
  }

  return (
    <>
      {isi.map((l) => {
        const lalu = angkaTerakhir(p.sesi, l.id, sesiIni)
        const rencana = p.program.find((x) => x.id === l.id)
        return (
          <section key={l.id} className={`kartu latihan ${l.selesai ? 'sudah' : ''}`}>
            <div className="kepala-latihan">
              <div>
                <h2>{l.nama}</h2>
                {l.selesai ? (
                  <p>
                    {formatKg(l.beban)} × {l.repetisi}
                  </p>
                ) : (
                  rencana && (
                    <p className="redup kecil">
                      Rencana {rencana.set} set × {rencana.repetisi}
                      {rencana.beban !== null && `, ${formatKg(rencana.beban)}`}
                    </p>
                  )
                )}
                <p className="redup kecil">
                  {lalu
                    ? `Terakhir ${formatKg(lalu.beban)} × ${lalu.repetisi} (${formatHari(lalu.tanggal)})`
                    : 'Belum ada sesi sebelumnya'}
                </p>
              </div>
              <button
                className="centang-besar"
                role="checkbox"
                aria-checked={l.selesai}
                aria-label={`${l.nama} selesai`}
                onClick={() => ubah(l.id, { selesai: !l.selesai })}
              >
                <Check size={32} aria-hidden />
              </button>
            </div>
            {!l.selesai && (
              <>
                <IsianTakar
                  nama={`beban ${l.nama}`}
                  satuan="kg"
                  desimal
                  langkah={2.5}
                  nilai={l.beban}
                  ubah={(beban) => ubah(l.id, { beban })}
                />
                <IsianTakar
                  nama={`repetisi ${l.nama}`}
                  satuan="kali"
                  langkah={1}
                  nilai={l.repetisi || null}
                  ubah={(n) => ubah(l.id, { repetisi: n ?? 0 })}
                />
              </>
            )}
          </section>
        )
      })}
      <div className="akhir-latihan">
        <Pesan kabar={kabar} />
        <button className="tombol raksasa" onClick={selesai}>
          Selesai latihan
        </button>
        <p className="redup kecil">
          {jumlah} dari {isi.length} dicentang. Hanya latihan yang dicentang yang disimpan.
        </p>
      </div>
    </>
  )
}
