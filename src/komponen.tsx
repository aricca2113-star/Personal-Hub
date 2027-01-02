import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import type { Kategori, Transaksi } from './data/db'
import { namaKategori } from './data/kategori'
import { formatAngka, formatRupiah, formatRupiahRinci } from './format'

export type Kabar = { jenis: 'sukses' | 'gagal'; teks: string } | null

export function Pesan({ kabar }: { kabar: Kabar }) {
  return (
    <p className={`pesan ${kabar?.jenis ?? ''}`} role="status">
      {kabar?.teks}
    </p>
  )
}

/** Garis kemajuan. Angkanya selalu ditulis di dekatnya, jadi garis ini hanya hiasan bagi pembaca layar. */
export function Garis({ isi, tipis }: { isi: number; tipis?: boolean }) {
  return (
    <div className={`garis ${tipis ? 'tipis' : ''} ${!tipis && isi > 1 ? 'lewat' : ''}`} aria-hidden>
      <div style={{ width: `${Math.min(100, Math.max(0, isi * 100))}%` }} />
    </div>
  )
}

export function SisaBudget({ keluar, budget }: { keluar: number; budget: number | null }) {
  if (!budget) {
    return (
      <>
        <p>Keluar {formatRupiah(keluar)}</p>
        <p>
          Budget belum diisi. <a href="#/pengaturan">Isi budget di Pengaturan</a>
        </p>
      </>
    )
  }
  const sisa = budget - keluar
  return (
    <>
      <p className={`angka-besar ${sisa < 0 ? 'teks-bahaya' : ''}`}>
        {sisa < 0 ? `Lewat ${formatRupiah(-sisa)}` : formatRupiah(sisa)}
      </p>
      <Garis isi={keluar / budget} />
      <p className="redup">
        Terpakai {formatRupiah(keluar)} dari {formatRupiah(budget)}
      </p>
    </>
  )
}

export function IsiTransaksi({ t, kategori }: { t: Transaksi; kategori: Kategori[] }) {
  const ket = [
    t.sumber === 'tunai' ? 'Tunai' : t.rincian !== t.nama && t.rincian,
    t.kantong && (/^kantong/i.test(t.kantong) ? t.kantong : `Kantong ${t.kantong}`),
    t.jam,
  ]
  return (
    <>
      <span className="isi-transaksi">
        <span className="nama-transaksi">{t.nama || namaKategori(t.kategori, kategori)}</span>
        <small>{ket.filter(Boolean).join(' · ')}</small>
        <span className="label">{namaKategori(t.kategori, kategori)}</span>
      </span>
      <span className={`nominal ${t.jumlah > 0 ? 'aksen' : ''}`}>
        {t.jumlah > 0 ? '+' : '−'}
        {formatRupiahRinci(Math.abs(t.jumlah))}
      </span>
    </>
  )
}

export function Dialog({ judul, tutup, children }: { judul: string; tutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={judul}
      onClose={tutup}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
    >
      <div className="isi-dialog">
        <div className="kepala">
          <h2>{judul}</h2>
          <button className="tombol-ikon" aria-label="Tutup" onClick={() => ref.current?.close()}>
            <X size={22} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

interface PropIsianBilangan {
  id: string
  nilai: number
  ubah: (n: number) => void
  placeholder?: string
  besar?: boolean
  fokus?: boolean
}

/** Isian bilangan bulat dengan titik ribuan yang muncul sambil mengetik. `nilai` 0 = kosong. */
export function IsianBilangan(p: PropIsianBilangan & { awalan?: string }) {
  return (
    <div className={`kotak ${p.besar ? 'besar' : ''}`}>
      {p.awalan && <span className="redup">{p.awalan}</span>}
      <input
        id={p.id}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={p.fokus}
        placeholder={p.placeholder ?? '0'}
        value={p.nilai ? formatAngka(p.nilai) : ''}
        onChange={(e) => p.ubah(Number(e.target.value.replace(/\D/g, '').slice(0, 12)))}
      />
    </div>
  )
}

export const IsianRupiah = (p: PropIsianBilangan) => <IsianBilangan {...p} awalan="Rp" />

const teksTakar = (n: number | null) => (n === null ? '' : String(n).replace('.', ','))
const bacaTakar = (teks: string) => (/\d/.test(teks) ? Number(teks.replace(',', '.')) : null)

/** Angka kecil (kg, repetisi, porsi, gram) dengan papan angka dan, kalau ada `langkah`, tombol kurang dan tambah. */
export function IsianTakar(p: {
  id?: string
  nama: string
  nilai: number | null
  ubah: (n: number | null) => void
  desimal?: boolean
  langkah?: number
  min?: number
  satuan?: string
}) {
  const { nilai, langkah, min = 0 } = p
  // Teks yang sedang diketik (misalnya "42,") dipertahankan selama artinya masih sama dengan `nilai`.
  const [teks, setTeks] = useState(() => teksTakar(nilai))
  const tampil = bacaTakar(teks) === nilai ? teks : teksTakar(nilai)
  const pola = p.desimal ? /^\d{0,3}([.,]\d{0,2})?$/ : /^\d{0,3}$/
  const geser = (arah: number) =>
    p.ubah(Math.min(999, Math.max(min, Math.round(((nilai ?? 0) + arah * langkah!) * 100) / 100)))
  return (
    <div className="takar">
      {langkah && (
        <button
          type="button"
          className="tombol kedua"
          aria-label={`Kurangi ${p.nama}`}
          disabled={nilai === null || nilai <= min}
          onClick={() => geser(-1)}
        >
          <Minus size={24} aria-hidden />
        </button>
      )}
      <div className="kotak">
        <input
          id={p.id}
          aria-label={p.id ? undefined : p.nama}
          inputMode={p.desimal ? 'decimal' : 'numeric'}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="–"
          value={tampil}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onChange={(e) => {
            if (!pola.test(e.target.value)) return
            setTeks(e.target.value)
            p.ubah(bacaTakar(e.target.value))
          }}
        />
        {p.satuan && <span className="redup">{p.satuan}</span>}
      </div>
      {langkah && (
        <button type="button" className="tombol kedua" aria-label={`Tambah ${p.nama}`} onClick={() => geser(1)}>
          <Plus size={24} aria-hidden />
        </button>
      )}
    </div>
  )
}

export const GAGAL_SIMPAN: Kabar = {
  jenis: 'gagal',
  teks: 'Gagal menyimpan. Tutup aplikasi, buka lagi, lalu coba ulang.',
}

export const GAGAL_BACKUP: Kabar = {
  jenis: 'gagal',
  teks: 'Backup gagal dibuat. Tutup aplikasi, buka lagi, lalu coba ulang.',
}

export const GagalBaca = () => <p role="alert">Data tidak bisa dibaca. Tutup aplikasi, lalu buka lagi.</p>

/** Isi halaman yang belum ada datanya, bentuknya sama di semua halaman. */
export const Kosong = ({ children }: { children: ReactNode }) => (
  <section className="kartu">
    <p className="redup">{children}</p>
  </section>
)

/** Alamatnya menunjuk ke isi yang sudah dihapus, misalnya dari tombol Kembali. */
export const TidakAda = ({ induk, nama }: { induk: string; nama: string }) => (
  <section className="kartu">
    <p>Isi ini sudah tidak ada. Mungkin sudah dihapus.</p>
    <p>
      <a href={`#/${induk}`}>Kembali ke {nama}</a>
    </p>
  </section>
)

/** Perlu dua kali ketuk supaya tidak terhapus tanpa sengaja. */
export function TombolHapus({ teks, akibat, hapus }: { teks: string; akibat: string; hapus: () => void }) {
  const [yakin, setYakin] = useState(false)
  return (
    <>
      <button type="button" className={`tombol ${yakin ? 'bahaya' : 'kedua'}`} onClick={() => (yakin ? hapus() : setYakin(true))}>
        {yakin ? `Ketuk lagi untuk ${/^buang/i.test(teks) ? 'membuang' : 'menghapus'}` : teks}
      </button>
      {yakin && <p className="redup">{akibat}</p>}
    </>
  )
}
