import { useState, type FormEvent } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import type { Kategori } from '../data/db'
import { kategoriTetap, PINDAH } from '../data/kategori'
import { hapusKategori, simpanKategori } from '../data/keuangan'
import { formatRupiah } from '../format'
import { useKategori } from '../kait'
import { IsianRupiah, Pesan, type Kabar } from '../komponen'

export default function AturKategori() {
  const kategori = useKategori() ?? []
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const tutup = () => setTerbuka(null)
  return (
    <section className="kartu daftar">
      <h2 className="kepala-daftar">Kategori pengeluaran</h2>
      <ul>
        {kategori.map((k) => (
          <li key={k.id}>
            <button
              className="baris-kategori"
              aria-expanded={terbuka === k.id}
              onClick={() => setTerbuka(terbuka === k.id ? null : k.id)}
            >
              <span>
                {k.nama}
                <small>
                  {k.id === PINDAH
                    ? 'Tidak dihitung sebagai pengeluaran'
                    : k.budget
                      ? `Budget ${formatRupiah(k.budget)}`
                      : 'Tanpa budget'}
                </small>
              </span>
              <ChevronDown size={20} aria-hidden className="redup" />
            </button>
            {terbuka === k.id && <FormKategori k={k} semua={kategori} selesai={tutup} />}
          </li>
        ))}
        <li>
          <button
            className="baris-kategori"
            aria-expanded={terbuka === 'baru'}
            onClick={() => setTerbuka(terbuka === 'baru' ? null : 'baru')}
          >
            <span>Tambah kategori</span>
            <Plus size={20} aria-hidden className="aksen" />
          </button>
          {terbuka === 'baru' && <FormKategori semua={kategori} selesai={tutup} />}
        </li>
      </ul>
    </section>
  )
}

function FormKategori({ k, semua, selesai }: { k?: Kategori; semua: Kategori[]; selesai: () => void }) {
  const [nama, setNama] = useState(k?.nama ?? '')
  const [budget, setBudget] = useState(k?.budget ?? 0)
  const [yakin, setYakin] = useState(false)
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar({ jenis: 'gagal', teks: 'Gagal menyimpan. Tutup aplikasi, buka lagi, lalu coba ulang.' })

  function simpan(e: FormEvent) {
    e.preventDefault()
    const rapi = nama.trim()
    if (!rapi) return setKabar({ jenis: 'gagal', teks: 'Isi nama kategorinya dulu.' })
    if (semua.some((x) => x.id !== k?.id && x.nama.toLowerCase() === rapi.toLowerCase())) {
      return setKabar({ jenis: 'gagal', teks: 'Nama ini sudah dipakai.' })
    }
    simpanKategori({ id: k?.id, nama: rapi, budget: budget || undefined }).then(selesai, gagal)
  }

  return (
    <form className="formulir form-kategori" onSubmit={simpan}>
      <div className="isian">
        <label htmlFor="nama-kategori">Nama</label>
        <div className="kotak">
          <input
            id="nama-kategori"
            autoComplete="off"
            maxLength={40}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
        </div>
      </div>
      {k?.id !== PINDAH && (
        <div className="isian">
          <label htmlFor="budget-kategori">Budget per bulan (boleh kosong)</label>
          <IsianRupiah id="budget-kategori" nilai={budget} ubah={setBudget} />
        </div>
      )}
      <Pesan kabar={kabar} />
      <div className="baris-tombol">
        <button className="tombol">Simpan</button>
        {k && !kategoriTetap(k.id) && (
          <button
            type="button"
            className={`tombol ${yakin ? 'bahaya' : 'kedua'}`}
            onClick={() => (yakin ? hapusKategori(k.id).then(selesai, gagal) : setYakin(true))}
          >
            {yakin ? 'Ketuk lagi untuk menghapus' : 'Hapus'}
          </button>
        )}
      </div>
      {yakin && <p className="redup">Transaksi di kategori ini akan dipindah ke Lainnya.</p>}
    </form>
  )
}
