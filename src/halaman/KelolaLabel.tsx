import { useState, type FormEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { gantiLabel, hapusLabel, semuaLabel } from '../data/pustaka'
import { formatAngka } from '../format'
import { useBahan } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, Pesan, TombolHapus, type Kabar } from '../komponen'

export default function KelolaLabel() {
  const bahan = useBahan()
  const [terbuka, setTerbuka] = useState<string | null>(null)
  if (bahan === null) return <GagalBaca />
  if (!bahan) return null
  const semua = semuaLabel(bahan)
  if (!semua.length) return <p className="redup">Belum ada label. Label dibuat saat mengisi bahan.</p>
  return (
    <section className="kartu daftar">
      <ul>
        {semua.map((l) => (
          <li key={l}>
            <button
              className="baris-kategori"
              aria-expanded={terbuka === l}
              onClick={() => setTerbuka(terbuka === l ? null : l)}
            >
              <span>
                {l}
                <small>Dipakai di {formatAngka(bahan.filter((b) => b.label.includes(l)).length)} bahan</small>
              </span>
              <ChevronDown size={20} aria-hidden className="redup" />
            </button>
            {terbuka === l && <FormLabel lama={l} semua={semua} selesai={() => setTerbuka(null)} />}
          </li>
        ))}
      </ul>
    </section>
  )
}

function FormLabel({ lama, semua, selesai }: { lama: string; semua: string[]; selesai: () => void }) {
  const [nama, setNama] = useState(lama)
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)

  function simpan(e: FormEvent) {
    e.preventDefault()
    const rapi = nama.trim().replace(/\s+/g, ' ')
    if (!rapi) return setKabar({ jenis: 'gagal', teks: 'Isi nama labelnya dulu.' })
    if (semua.some((x) => x !== lama && x.toLowerCase() === rapi.toLowerCase())) {
      return setKabar({ jenis: 'gagal', teks: 'Nama ini sudah dipakai.' })
    }
    gantiLabel(lama, rapi).then(selesai, gagal)
  }

  return (
    <form className="formulir form-kategori" onSubmit={simpan}>
      <div className="isian">
        <label htmlFor="nama-label">Nama</label>
        <div className="kotak">
          <input
            id="nama-label"
            autoComplete="off"
            maxLength={40}
            value={nama}
            onChange={(e) => {
              setNama(e.target.value)
              setKabar(null)
            }}
          />
        </div>
      </div>
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <button className="tombol">Simpan</button>
        <TombolHapus
          teks="Hapus"
          akibat="Label dilepas dari semua bahan. Bahannya tetap ada."
          hapus={() => hapusLabel(lama).then(selesai, gagal)}
        />
      </div>
    </form>
  )
}
