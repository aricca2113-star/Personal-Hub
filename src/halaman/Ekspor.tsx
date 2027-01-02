import { useState } from 'react'
import { Copy, Download } from 'lucide-react'
import {
  bacaDataEkspor,
  BAGIAN_EKSPOR,
  buatEkspor,
  contohPertanyaan,
  namaFileEkspor,
  RENTANG,
  type BagianEkspor,
  type Rentang,
} from '../data/ekspor'
import { teksTerkirim, unduh } from '../file'
import { isoTanggal } from '../format'
import { Pesan, type Kabar } from '../komponen'

export default function Ekspor() {
  const [rentang, setRentang] = useState<Rentang>('tiga')
  const [bagian, setBagian] = useState<BagianEkspor[]>(BAGIAN_EKSPOR.map((b) => b.id))
  const [yakin, setYakin] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [kabar, setKabar] = useState<Kabar>(null)
  const ulang = () => {
    setYakin(false)
    setKabar(null)
  }

  async function simpan() {
    setSibuk(true)
    try {
      const saat = new Date()
      const hariIni = isoTanggal(saat)
      const nama = namaFileEkspor(hariIni)
      unduh(nama, buatEkspor(await bacaDataEkspor(), { rentang, bagian }, saat, hariIni), 'text/markdown')
      setKabar({ jenis: 'sukses', teks: teksTerkirim(nama) })
    } catch {
      setKabar({ jenis: 'gagal', teks: 'File gagal dibuat. Tutup aplikasi, buka lagi, lalu coba ulang.' })
    }
    setYakin(false)
    setSibuk(false)
  }

  return (
    <>
      <section className="kartu">
        <p>Membuat satu file teks berisi catatanmu. Upload file itu ke Claude, lalu ajukan pertanyaan di sana.</p>
        <div className="formulir">
          <fieldset className="pilihan">
            <legend>Rentang waktu</legend>
            {RENTANG.map((r) => (
              <label key={r.id}>
                <input
                  type="radio"
                  name="rentang"
                  checked={rentang === r.id}
                  onChange={() => {
                    setRentang(r.id)
                    ulang()
                  }}
                />
                {r.nama}
              </label>
            ))}
          </fieldset>
          <div className="isian lebar" role="group" aria-labelledby="label-bagian">
            <span id="label-bagian">Bagian yang disertakan</span>
            <ul className="centang-daftar">
              {BAGIAN_EKSPOR.map((b) => (
                <li key={b.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={bagian.includes(b.id)}
                      onChange={(e) => {
                        setBagian(e.target.checked ? [...bagian, b.id] : bagian.filter((x) => x !== b.id))
                        ulang()
                      }}
                    />
                    <span>
                      {b.nama}
                      <span className="redup kecil ket-pilihan">{b.ket}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          {yakin ? (
            <div className="konfirmasi" role="alertdialog" aria-labelledby="judul-ekspor">
              <p id="judul-ekspor">
                <strong>File ini berisi data pribadimu</strong>
              </p>
              <p>
                Isinya bisa dibaca siapa pun yang memegang filenya. Aplikasi ini tidak mengirimnya ke mana pun: file hanya
                dibagikan kalau kamu sendiri yang memilih membagikannya.
              </p>
              <div className="baris-tombol">
                <button className="tombol" disabled={sibuk} onClick={simpan}>
                  <Download size={20} aria-hidden />
                  Simpan file
                </button>
                <button className="tombol kedua" disabled={sibuk} onClick={() => setYakin(false)}>
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <button
              className="tombol"
              disabled={!bagian.length}
              onClick={() => {
                setYakin(true)
                setKabar(null)
              }}
            >
              Ekspor untuk Claude
            </button>
          )}
          {!bagian.length && <p className="redup">Pilih minimal satu bagian.</p>}
          <Pesan kabar={kabar} />
          <p className="redup kecil">
            Kalau Claude menolak karena filenya terlalu panjang, pilih rentang yang lebih pendek atau kurangi bagiannya.
          </p>
        </div>
      </section>
      {bagian.length > 0 && <Pertanyaan isi={contohPertanyaan(bagian)} />}
    </>
  )
}

function Pertanyaan({ isi }: { isi: string[] }) {
  return (
    <section className="kartu daftar">
      <h2 className="kepala-daftar">Contoh pertanyaan untuk Claude</h2>
      <ul>
        {isi.map((teks) => (
          <SatuPertanyaan key={teks} teks={teks} />
        ))}
      </ul>
    </section>
  )
}

function SatuPertanyaan({ teks }: { teks: string }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  return (
    <li className="pertanyaan">
      <p>{teks}</p>
      <button
        className="tombol kedua"
        aria-label={`Salin pertanyaan: ${teks}`}
        onClick={() =>
          navigator.clipboard.writeText(teks).then(
            () => setKabar({ jenis: 'sukses', teks: 'Tersalin.' }),
            () => setKabar({ jenis: 'gagal', teks: 'Tidak bisa menyalin. Tekan lama teksnya, lalu pilih Salin.' }),
          )
        }
      >
        <Copy size={20} aria-hidden />
        Salin
      </button>
      <Pesan kabar={kabar} />
    </li>
  )
}
