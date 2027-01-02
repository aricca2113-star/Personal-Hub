import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Plus } from 'lucide-react'
import type { JenisHari, JenisLatihan, Latihan, Sesi } from '../data/db'
import {
  aturJadwal,
  geserLatihan,
  hapusLatihan,
  hapusSesi,
  JENIS_HARI,
  JENIS_LATIHAN,
  NamaDipakai,
  NAMA_JENIS,
  simpanLatihan,
} from '../data/olahraga'
import { dariIso, formatHariPanjang, formatKg, formatTanggal } from '../format'
import { useAlamat, useJadwalLatihan, useProgram, useSesi } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, IsianTakar, Pesan, TombolHapus, type Kabar } from '../komponen'
import { DaftarAngka } from './Olahraga'
import { URUTAN_HARI } from './Target'

export function AturProgram() {
  const diminta = useAlamat().split('/')[1]
  const jenis = JENIS_LATIHAN.find((j) => j === diminta) ?? 'push'
  const program = useProgram()
  if (program === null) return <GagalBaca />
  return (
    <>
      <div className="segmen">
        {JENIS_LATIHAN.map((j) => (
          <button key={j} aria-pressed={j === jenis} onClick={() => window.location.replace(`#/program/${j}`)}>
            {NAMA_JENIS[j]}
          </button>
        ))}
      </div>
      {program && (
        <DaftarProgram key={jenis} jenis={jenis} latihan={program.find((p) => p.jenis === jenis)?.latihan ?? []} />
      )}
    </>
  )
}

function DaftarProgram({ jenis, latihan }: { jenis: JenisLatihan; latihan: Latihan[] }) {
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const tutup = () => setTerbuka(null)
  const geser = (id: string, arah: -1 | 1) =>
    geserLatihan(jenis, id, arah).then(
      () => setKabar(null),
      () => setKabar(GAGAL_SIMPAN),
    )
  return (
    <section className="kartu daftar">
      <h2 className="kepala-daftar">Latihan {NAMA_JENIS[jenis]}</h2>
      <Pesan kabar={kabar} />
      <ul>
        {latihan.map((l, i) => (
          <li key={l.id}>
            <div className="baris-urut">
              <button
                className="baris-kategori"
                aria-expanded={terbuka === l.id}
                onClick={() => setTerbuka(terbuka === l.id ? null : l.id)}
              >
                <span>
                  {l.nama}
                  <small>
                    {l.set} set × {l.repetisi}, {l.beban === null ? 'beban kosong' : formatKg(l.beban)}
                  </small>
                </span>
              </button>
              <button className="tombol-ikon" aria-label={`Naikkan ${l.nama}`} disabled={i === 0} onClick={() => geser(l.id, -1)}>
                <ArrowUp size={22} aria-hidden />
              </button>
              <button
                className="tombol-ikon"
                aria-label={`Turunkan ${l.nama}`}
                disabled={i === latihan.length - 1}
                onClick={() => geser(l.id, 1)}
              >
                <ArrowDown size={22} aria-hidden />
              </button>
            </div>
            {terbuka === l.id && <FormLatihan jenis={jenis} awal={l} selesai={tutup} />}
          </li>
        ))}
        <li>
          <button
            className="baris-kategori"
            aria-expanded={terbuka === 'baru'}
            onClick={() => setTerbuka(terbuka === 'baru' ? null : 'baru')}
          >
            <span>Tambah latihan</span>
            <Plus size={20} aria-hidden className="aksen" />
          </button>
          {terbuka === 'baru' && <FormLatihan jenis={jenis} selesai={tutup} />}
        </li>
      </ul>
    </section>
  )
}

function FormLatihan({ jenis, awal, selesai }: { jenis: JenisLatihan; awal?: Latihan; selesai: () => void }) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [set, setSet] = useState<number | null>(awal?.set ?? 3)
  const [repetisi, setRepetisi] = useState<number | null>(awal?.repetisi ?? 10)
  const [beban, setBeban] = useState(awal?.beban ?? null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)

  function simpan(e: FormEvent) {
    e.preventDefault()
    const rapi = nama.trim()
    if (!rapi) return setKabar({ jenis: 'gagal', teks: 'Isi nama latihannya dulu.' })
    if (!set || !repetisi) return setKabar({ jenis: 'gagal', teks: 'Isi set dan repetisinya dulu.' })
    simpanLatihan(jenis, { id: awal?.id, nama: rapi, set, repetisi, beban }).then(selesai, (e) =>
      e instanceof NamaDipakai
        ? setKabar({ jenis: 'gagal', teks: `Latihan ini sudah ada di ${NAMA_JENIS[jenis]}.` })
        : gagal(),
    )
  }

  return (
    <form className="formulir form-kategori" onSubmit={simpan}>
      <div className="isian">
        <label htmlFor="nama-latihan">Nama</label>
        <div className="kotak">
          <input
            id="nama-latihan"
            autoComplete="off"
            maxLength={50}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
        </div>
      </div>
      {awal && nama.trim() !== awal.nama && (
        <p className="redup kecil">
          Riwayatnya tetap menyambung. Untuk latihan yang berbeda, pakai Tambah latihan.
        </p>
      )}
      <div className="isian-angka">
        <div className="isian">
          <label htmlFor="set">Set</label>
          <IsianTakar id="set" nama="set" nilai={set} ubah={setSet} />
        </div>
        <div className="isian">
          <label htmlFor="repetisi">Repetisi</label>
          <IsianTakar id="repetisi" nama="repetisi" nilai={repetisi} ubah={setRepetisi} />
        </div>
      </div>
      <div className="isian">
        <label htmlFor="beban">Beban (boleh kosong)</label>
        <IsianTakar id="beban" nama="beban" satuan="kg" desimal nilai={beban} ubah={setBeban} />
      </div>
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <button className="tombol">Simpan</button>
        {awal && (
          <TombolHapus
            teks="Hapus"
            akibat="Sesi yang sudah disimpan tidak ikut terhapus."
            hapus={() => hapusLatihan(jenis, awal.id).then(selesai, gagal)}
          />
        )}
      </div>
    </form>
  )
}

export function AturJadwal() {
  const jadwal = useJadwalLatihan()
  const [kabar, setKabar] = useState<Kabar>(null)
  if (jadwal === null) return <GagalBaca />
  if (!jadwal) return null
  return (
    <section className="kartu">
      <p className="redup">Perubahan langsung tersimpan.</p>
      <div className="jadwal">
        {URUTAN_HARI.map((hari) => (
          <label key={hari}>
            {formatHariPanjang(hari)}
            <select
              value={jadwal.find((j) => j.hari === hari)?.jenis ?? 'off'}
              onChange={(e) =>
                aturJadwal(hari, e.target.value as JenisHari).then(
                  () => setKabar(null),
                  () => setKabar(GAGAL_SIMPAN),
                )
              }
            >
              {JENIS_HARI.map((j) => (
                <option key={j} value={j}>
                  {NAMA_JENIS[j]}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <Pesan kabar={kabar} />
    </section>
  )
}

export function RiwayatSesi() {
  const sesi = useSesi()
  const [terbuka, setTerbuka] = useState<string | null>(null)
  if (sesi === null) return <GagalBaca />
  if (!sesi) return null
  if (!sesi.length) return <p className="redup">Belum ada sesi. Sesi muncul di sini setelah menekan Selesai latihan.</p>
  return (
    <ul className="kartu daftar">
      {sesi.toReversed().map((s) => (
        <li key={s.id}>
          <button
            className="baris-kategori"
            aria-expanded={terbuka === s.id}
            onClick={() => setTerbuka(terbuka === s.id ? null : s.id)}
          >
            <span>
              {NAMA_JENIS[s.jenis]}
              <small>
                {formatTanggal(dariIso(s.tanggal))}, {s.latihan.length} latihan
              </small>
            </span>
            <ChevronDown size={20} aria-hidden className="redup" />
          </button>
          {terbuka === s.id && <RincianSesi s={s} />}
        </li>
      ))}
    </ul>
  )
}

function RincianSesi({ s }: { s: Sesi }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  return (
    <div className="formulir form-kategori">
      <DaftarAngka latihan={s.latihan} />
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <TombolHapus
          teks="Hapus sesi"
          akibat="Angka sesi ini juga hilang dari grafik."
          hapus={() => hapusSesi(s).catch(() => setKabar(GAGAL_SIMPAN))}
        />
      </div>
    </div>
  )
}
