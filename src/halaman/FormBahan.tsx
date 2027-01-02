import { useRef, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import type { Bahan, JenisBahan, Penulis } from '../data/db'
import {
  alamatTautan,
  bahanKosong,
  buangDrafBahan,
  DRAF_BARU,
  hapusBahan,
  ISIAN,
  JENIS_BAHAN,
  semuaLabel,
  simpanBahan,
  simpanDrafBahan,
  tambahLabel,
} from '../data/pustaka'
import { namaPustaka } from '../data/sitasi'
import { isoTanggal } from '../format'
import { useAlamat, useBahan, useDrafBahan } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, Pesan, TidakAda, TombolHapus, type Kabar } from '../komponen'
import { STATUS } from './Perpustakaan'

export const BahanBaru = () => <MuatForm id={DRAF_BARU} />

export function UbahBahan() {
  const id = useAlamat().split('/')[1] ?? ''
  return <MuatForm key={id} id={id} />
}

function MuatForm({ id }: { id: string }) {
  const semua = useBahan()
  const draf = useDrafBahan()
  if (semua === null || draf === null) return <GagalBaca />
  if (!semua || !draf) return null
  const asli = id === DRAF_BARU ? bahanKosong() : semua.find((b) => b.id === id)
  if (!asli) return <TidakAda induk="perpustakaan" nama="Perpustakaan" />
  return <FormBahan asli={asli} drafAwal={draf.find((d) => d.id === id)} label={semuaLabel(semua)} />
}

const PENULIS_KOSONG: Penulis = { nama: '', lembaga: false }

function FormBahan({ asli, drafAwal, label }: { asli: Bahan; drafAwal?: Bahan; label: string[] }) {
  const baru = asli.id === DRAF_BARU
  const [draf, setDraf] = useState<Bahan | null>(drafAwal ?? null)
  const [labelBaru, setLabelBaru] = useState('')
  const [kabar, setKabar] = useState<Kabar>(null)
  const fokusKe = useRef<number | null>(null)
  const isi = draf ?? asli
  const penulis = isi.penulis.length ? isi.penulis : [PENULIS_KOSONG]
  const { terbitan, rinci } = ISIAN[isi.jenis]
  const hariIni = isoTanggal(new Date())
  const gagal = () => setKabar(GAGAL_SIMPAN)

  // Disimpan sebagai draf di setiap ketikan: pemilik berpindah ke aplikasi lain untuk menyalin ringkasan,
  // dan Android bisa menutup aplikasi ini sementara itu.
  function ubah(sebagian: Partial<Bahan>) {
    const gabung = { ...isi, ...sebagian }
    setDraf(gabung)
    setKabar(null)
    simpanDrafBahan(gabung).catch(gagal)
  }

  const ubahPenulis = (i: number, p: Partial<Penulis>) =>
    ubah({ penulis: penulis.map((x, n) => (n === i ? { ...x, ...p } : x)) })

  function tambahPenulis(setelah = penulis.length - 1) {
    fokusKe.current = setelah + 1
    ubah({ penulis: [...penulis.slice(0, setelah + 1), PENULIS_KOSONG, ...penulis.slice(setelah + 1)] })
  }

  function pakaiLabelBaru() {
    if (labelBaru.trim()) ubah({ label: tambahLabel(isi.label, labelBaru, label) })
    setLabelBaru('')
  }

  function simpan(e: FormEvent) {
    e.preventDefault()
    const salah = (teks: string) => teks.trim() && !alamatTautan(teks)
    const kurang = !isi.judul.trim()
      ? 'Isi judulnya dulu.'
      : isi.tahun && isi.tahun.length < 4
        ? 'Tulis tahun dengan 4 angka, atau kosongkan.'
        : salah(isi.sumber)
          ? 'URL atau DOI tidak dikenali. Contoh: https://contoh.com atau 10.1234/abcd.'
          : salah(isi.file) && 'Link file tidak dikenali. Salin ulang link-nya, misalnya dari Google Drive.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    simpanBahan({ ...isi, label: tambahLabel(isi.label, labelBaru, label) }, hariIni).then(
      // `replace`, supaya tombol Kembali tidak membuka formulir yang sudah disimpan.
      (id) => window.location.replace(`#/bahan/${id}`),
      gagal,
    )
  }

  const teks = (kunci: 'judul' | 'terbitan' | 'volume' | 'nomor' | 'halaman' | 'sumber' | 'file', url?: boolean) => (
    <div className="kotak">
      <input
        id={`bahan-${kunci}`}
        autoComplete="off"
        {...(url && { inputMode: 'url', autoCapitalize: 'none' })}
        value={isi[kunci]}
        onChange={(e) => ubah({ [kunci]: e.target.value })}
      />
    </div>
  )

  return (
    <section className="kartu">
      <form className="formulir form-bahan" onSubmit={simpan}>
        {draf && <p className="redup">Belum disimpan. Isian ini aman sebagai draf.</p>}
        <div className="isian">
          <label htmlFor="jenis-bahan">Jenis</label>
          <select id="jenis-bahan" value={isi.jenis} onChange={(e) => ubah({ jenis: e.target.value as JenisBahan })}>
            {JENIS_BAHAN.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="isian">
          <label htmlFor="bahan-judul">Judul</label>
          {teks('judul')}
        </div>
        <div className="isian" role="group" aria-labelledby="label-penulis">
          <span id="label-penulis">Penulis</span>
          {penulis.map((p, i) => (
            <div key={i}>
              <div className="baris">
                <div className="kotak">
                  <input
                    aria-label={`Penulis ${i + 1}`}
                    autoComplete="off"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    value={p.nama}
                    ref={(el) => {
                      if (el && fokusKe.current === i) {
                        fokusKe.current = null
                        el.focus()
                      }
                    }}
                    onChange={(e) => ubahPenulis(i, { nama: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                      e.preventDefault()
                      if (p.nama.trim()) tambahPenulis(i)
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="tombol-ikon"
                  aria-label={`Hapus penulis ${i + 1}`}
                  disabled={penulis.length === 1 && !p.nama}
                  onClick={() => ubah({ penulis: penulis.filter((_, n) => n !== i) })}
                >
                  <X size={20} aria-hidden />
                </button>
              </div>
              <div className="ket-penulis kecil">
                <label>
                  <input
                    type="checkbox"
                    checked={p.lembaga}
                    onChange={(e) => ubahPenulis(i, { lembaga: e.target.checked })}
                  />
                  Ini lembaga
                </label>
                {p.nama.trim() && <span className="redup">Di sitasi: {namaPustaka(p)}</span>}
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="tombol kedua" onClick={() => tambahPenulis()}>
              <Plus size={20} aria-hidden />
              Tambah penulis
            </button>
          </div>
        </div>
        <div className="isian">
          <label htmlFor="bahan-tahun">Tahun</label>
          <div className="kotak">
            <input
              id="bahan-tahun"
              inputMode="numeric"
              autoComplete="off"
              value={isi.tahun}
              onChange={(e) => ubah({ tahun: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            />
          </div>
        </div>
        {terbitan && (
          <div className="isian">
            <label htmlFor="bahan-terbitan">{terbitan}</label>
            {teks('terbitan')}
          </div>
        )}
        {rinci.length > 0 && (
          <div className="isian-rinci">
            {rinci.map((n) => (
              <div className="isian" key={n}>
                <label htmlFor={`bahan-${n}`}>{n[0].toUpperCase() + n.slice(1)}</label>
                {teks(n)}
              </div>
            ))}
          </div>
        )}
        <div className="isian">
          <label htmlFor="bahan-sumber">URL atau DOI</label>
          {teks('sumber', true)}
        </div>
        <div className="isian">
          <label htmlFor="bahan-file">Link file (misalnya Google Drive)</label>
          {teks('file', true)}
        </div>
        <div className="isian" role="group" aria-labelledby="label-topik">
          <span id="label-topik">Label topik</span>
          {(label.length > 0 || isi.label.length > 0) && (
            <div className="pilihan">
              {[...new Set([...label, ...isi.label])].map((l) => (
                <label key={l}>
                  <input
                    type="checkbox"
                    checked={isi.label.includes(l)}
                    onChange={(e) => ubah({ label: e.target.checked ? [...isi.label, l] : isi.label.filter((x) => x !== l) })}
                  />
                  {l}
                </label>
              ))}
            </div>
          )}
          <div className="baris">
            <div className="kotak">
              <input
                aria-label="Label baru"
                placeholder="Label baru"
                autoComplete="off"
                maxLength={40}
                value={labelBaru}
                onChange={(e) => setLabelBaru(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                  e.preventDefault()
                  pakaiLabelBaru()
                }}
              />
            </div>
            <button type="button" className="tombol kedua" disabled={!labelBaru.trim()} onClick={pakaiLabelBaru}>
              Tambah
            </button>
          </div>
        </div>
        <fieldset className="pilihan">
          <legend>Status baca</legend>
          {STATUS.map((s) => (
            <label key={s.id}>
              <input
                type="radio"
                name="status"
                checked={isi.status === s.id}
                onChange={() => ubah({ status: s.id, selesaiDibaca: s.id === 'selesai' ? hariIni : undefined })}
              />
              {s.nama}
            </label>
          ))}
        </fieldset>
        {isi.status === 'selesai' && (
          <div className="isian">
            <label htmlFor="selesai-dibaca">Tanggal selesai dibaca</label>
            <div className="kotak">
              <input
                id="selesai-dibaca"
                type="date"
                max={hariIni}
                value={isi.selesaiDibaca ?? ''}
                onChange={(e) => ubah({ selesaiDibaca: e.target.value })}
              />
            </div>
          </div>
        )}
        {(
          [
            ['poin', 'Poin penting'],
            ['ringkasan', 'Ringkasan (tempel dari Claude)'],
          ] as const
        ).map(([kunci, nama]) => (
          <div className="isian lebar" key={kunci}>
            <label htmlFor={`bahan-${kunci}`}>{nama}</label>
            <div className="kotak">
              <textarea
                id={`bahan-${kunci}`}
                rows={4}
                value={isi[kunci]}
                onChange={(e) => ubah({ [kunci]: e.target.value })}
              />
            </div>
          </div>
        ))}
        <Pesan kabar={kabar} />
        <button className="tombol">Simpan</button>
        {draf && (
          <TombolHapus
            key="draf"
            teks="Buang draf"
            akibat={baru ? 'Semua isian di halaman ini akan hilang.' : 'Isinya kembali ke yang terakhir disimpan.'}
            hapus={() => buangDrafBahan(asli.id).then(() => window.location.replace(baru ? '#/perpustakaan' : `#/bahan/${asli.id}`), gagal)}
          />
        )}
        {!baru && (
          <TombolHapus
            key="bahan"
            teks="Hapus bahan"
            akibat="Catatan, ringkasan, dan data sumbernya ikut terhapus."
            hapus={() => hapusBahan(asli.id).then(() => window.location.replace('#/perpustakaan'), gagal)}
          />
        )}
      </form>
    </section>
  )
}
