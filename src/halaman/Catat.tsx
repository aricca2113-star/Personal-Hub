import { useState, type FormEvent } from 'react'
import type { Transaksi } from '../data/db'
import { PINDAH } from '../data/kategori'
import { simpanCatatan } from '../data/keuangan'
import { formatRupiah, isoTanggal } from '../format'
import { useKategori } from '../kait'
import { IsianRupiah, namaKategori, Pesan, type Kabar } from '../komponen'

export default function Catat() {
  return (
    <section className="kartu">
      <FormCatat />
    </section>
  )
}

export function FormCatat({ awal, selesai }: { awal?: Transaksi; selesai?: () => void }) {
  const kategori = useKategori()
  const [jumlah, setJumlah] = useState(awal ? -awal.jumlah : 0)
  const [pilihan, setPilihan] = useState(awal?.kategori ?? '')
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? isoTanggal(new Date()))
  const [catatan, setCatatan] = useState(awal?.nama ?? '')
  const [kabar, setKabar] = useState<Kabar>(null)

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const kurang = !jumlah ? 'Isi jumlahnya dulu.' : !pilihan ? 'Pilih kategorinya dulu.' : !tanggal && 'Isi tanggalnya dulu.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    try {
      await simpanCatatan({ jumlah, kategori: pilihan, tanggal, catatan }, awal?.id)
      if (selesai) return selesai()
      setKabar({
        jenis: 'sukses',
        teks: `Tersimpan: ${formatRupiah(jumlah)} untuk ${namaKategori(pilihan, kategori ?? [])}.`,
      })
      setJumlah(0)
      setPilihan('')
      setCatatan('')
    } catch {
      setKabar({ jenis: 'gagal', teks: 'Gagal menyimpan. Tutup aplikasi, buka lagi, lalu coba ulang.' })
    }
  }

  return (
    <form className="formulir" onSubmit={simpan} onChange={() => setKabar(null)}>
      <div className="isian">
        <label htmlFor="jumlah">Jumlah</label>
        <IsianRupiah id="jumlah" nilai={jumlah} ubah={setJumlah} besar fokus={!awal} />
      </div>
      <fieldset className="pilihan">
        <legend>Kategori</legend>
        {(kategori ?? [])
          .filter((k) => k.id !== PINDAH)
          .map((k) => (
            <label key={k.id}>
              <input
                type="radio"
                name="kategori"
                checked={pilihan === k.id}
                onChange={() => setPilihan(k.id)}
              />
              {k.nama}
            </label>
          ))}
      </fieldset>
      <div className="isian">
        <label htmlFor="tanggal">Tanggal</label>
        <div className="kotak">
          <input id="tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </div>
      </div>
      <div className="isian">
        <label htmlFor="catatan">Catatan (boleh kosong)</label>
        <div className="kotak">
          <input
            id="catatan"
            autoComplete="off"
            maxLength={80}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </div>
      </div>
      <Pesan kabar={kabar} />
      <button className="tombol">Simpan</button>
    </form>
  )
}
