import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Kategori, Transaksi } from './data/db'
import { LAINNYA } from './data/kategori'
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

export const namaKategori = (id: string | null, kategori: Kategori[]) =>
  id === null
    ? 'Uang masuk'
    : (kategori.find((k) => k.id === id) ?? kategori.find((k) => k.id === LAINNYA))?.nama ?? 'Lainnya'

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

/** Isian rupiah dengan titik ribuan yang muncul sambil mengetik. `nilai` 0 = kosong. */
export function IsianRupiah(p: {
  id: string
  nilai: number
  ubah: (n: number) => void
  placeholder?: string
  besar?: boolean
  fokus?: boolean
}) {
  return (
    <div className={`kotak ${p.besar ? 'besar' : ''}`}>
      <span className="redup">Rp</span>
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
