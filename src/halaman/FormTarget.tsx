import { useRef, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import type { Kebiasaan, Tahap, Target } from '../data/db'
import { hapusKebiasaan, hapusTarget, hariTerakhir, idBaru, simpanKebiasaan, simpanTarget } from '../data/target'
import { isoTanggal } from '../format'
import { useAlamat, useKebiasaan, useTarget } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, IsianBilangan, Pesan, TidakAda, TombolHapus, type Kabar } from '../komponen'
import { namaHari, URUTAN_HARI } from './Target'

// `replace`, supaya tombol Kembali tidak membuka formulir yang sudah disimpan.
const keTarget = () => window.location.replace('#/target')
const keKebiasaan = () => window.location.replace('#/target/kebiasaan')

export function TargetBaru() {
  return <FormTarget />
}

export function UbahTarget() {
  const id = useAlamat().split('/')[1]
  const semua = useTarget()
  if (semua === null) return <GagalBaca />
  if (!semua) return null
  const awal = semua.find((t) => t.id === id)
  return awal ? <FormTarget key={id} awal={awal} /> : <TidakAda induk="target" nama="Target" />
}

export function KebiasaanBaru() {
  const target = useTarget()
  if (target === null) return <GagalBaca />
  return target ? <FormKebiasaan target={target} /> : null
}

export function UbahKebiasaan() {
  const id = useAlamat().split('/')[1]
  const semua = useKebiasaan()
  const target = useTarget()
  if (semua === null || target === null) return <GagalBaca />
  if (!semua || !target) return null
  const awal = semua.find((k) => k.id === id)
  return awal ? <FormKebiasaan key={id} awal={awal} target={target} /> : <TidakAda induk="target/kebiasaan" nama="Kebiasaan" />
}

const tahapKosong = (): Tahap => ({ id: idBaru(), nama: '', selesai: false })

function FormTarget({ awal }: { awal?: Target }) {
  const [judul, setJudul] = useState(awal?.judul ?? '')
  const [jenis, setJenis] = useState<Target['jenis']>(awal?.jenis ?? 'tahap')
  const [tahap, setTahap] = useState(() => (awal?.tahap.length ? awal.tahap : [tahapKosong()]))
  const [kini, setKini] = useState(awal?.kini ?? 0)
  const [sasaran, setSasaran] = useState(awal?.sasaran ?? 0)
  const [satuan, setSatuan] = useState(awal?.satuan ?? '')
  const [langkah, setLangkah] = useState(awal?.langkah ?? 1)
  const [tenggat, setTenggat] = useState(awal?.tenggat ?? '')
  const [catatan, setCatatan] = useState(awal?.catatan ?? '')
  const [kabar, setKabar] = useState<Kabar>(null)
  const fokusKe = useRef<string | null>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)

  function tambahTahap(setelah = tahap.length - 1) {
    const baru = tahapKosong()
    fokusKe.current = baru.id
    setTahap([...tahap.slice(0, setelah + 1), baru, ...tahap.slice(setelah + 1)])
  }

  function simpan(e: FormEvent) {
    e.preventDefault()
    const isiTahap = tahap.map((t) => ({ ...t, nama: t.nama.trim() })).filter((t) => t.nama)
    const kurang = !judul.trim()
      ? 'Isi judul targetnya dulu.'
      : jenis === 'tahap' && !isiTahap.length
        ? 'Tulis minimal satu tahap.'
        : jenis === 'angka' && !sasaran && 'Isi angka yang dituju dulu.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    simpanTarget({
      id: awal?.id ?? idBaru(),
      judul: judul.trim(),
      tenggat: tenggat || undefined,
      catatan: catatan.trim(),
      jenis,
      tahap: isiTahap,
      kini,
      sasaran,
      satuan: satuan.trim(),
      langkah: langkah || 1,
    }).then(keTarget, gagal)
  }

  return (
    <section className="kartu">
      <form className="formulir" onSubmit={simpan} onChange={() => setKabar(null)}>
        <div className="isian">
          <label htmlFor="judul">Judul</label>
          <div className="kotak">
            <input
              id="judul"
              autoComplete="off"
              autoFocus={!awal}
              maxLength={80}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
            />
          </div>
        </div>
        <fieldset className="pilihan">
          <legend>Cara menghitung kemajuan</legend>
          <label>
            <input type="radio" name="jenis" checked={jenis === 'tahap'} onChange={() => setJenis('tahap')} />
            Daftar tahap
          </label>
          <label>
            <input type="radio" name="jenis" checked={jenis === 'angka'} onChange={() => setJenis('angka')} />
            Angka
          </label>
        </fieldset>
        {jenis === 'tahap' ? (
          <div className="isian" role="group" aria-labelledby="label-tahap">
            <span id="label-tahap">Tahap</span>
            {tahap.map((t, i) => (
              <div className="baris" key={t.id}>
                <div className="kotak">
                  <input
                    aria-label={`Tahap ${i + 1}`}
                    autoComplete="off"
                    enterKeyHint="next"
                    maxLength={120}
                    value={t.nama}
                    ref={(el) => {
                      if (el && fokusKe.current === t.id) {
                        fokusKe.current = null
                        el.focus()
                      }
                    }}
                    onChange={(e) => setTahap(tahap.map((x) => (x.id === t.id ? { ...x, nama: e.target.value } : x)))}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                      e.preventDefault()
                      if (t.nama.trim()) tambahTahap(i)
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="tombol-ikon"
                  aria-label={`Hapus tahap ${i + 1}`}
                  disabled={tahap.length === 1}
                  onClick={() => setTahap(tahap.filter((x) => x.id !== t.id))}
                >
                  <X size={20} aria-hidden />
                </button>
              </div>
            ))}
            <div>
              <button type="button" className="tombol kedua" onClick={() => tambahTahap()}>
                <Plus size={20} aria-hidden />
                Tambah tahap
              </button>
            </div>
          </div>
        ) : (
          <div className="isian-angka">
            <div className="isian">
              <label htmlFor="sasaran">Angka yang dituju</label>
              <IsianBilangan id="sasaran" nilai={sasaran} ubah={setSasaran} placeholder="24" />
            </div>
            <div className="isian">
              <label htmlFor="satuan">Satuan</label>
              <div className="kotak">
                <input
                  id="satuan"
                  autoComplete="off"
                  autoCapitalize="none"
                  maxLength={20}
                  placeholder="buku"
                  value={satuan}
                  onChange={(e) => setSatuan(e.target.value)}
                />
              </div>
            </div>
            <div className="isian">
              <label htmlFor="kini">Sudah tercapai</label>
              <IsianBilangan id="kini" nilai={kini} ubah={setKini} />
            </div>
            <div className="isian">
              <label htmlFor="langkah">Sekali tambah</label>
              <IsianBilangan id="langkah" nilai={langkah} ubah={setLangkah} placeholder="1" />
            </div>
          </div>
        )}
        <div className="isian">
          <label htmlFor="tenggat">Tenggat (boleh kosong)</label>
          <div className="kotak">
            <input id="tenggat" type="date" value={tenggat} onChange={(e) => setTenggat(e.target.value)} />
          </div>
        </div>
        <div className="isian">
          <label htmlFor="catatan-target">Catatan (boleh kosong)</label>
          <div className="kotak">
            <textarea
              id="catatan-target"
              rows={3}
              maxLength={500}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
        </div>
        <Pesan kabar={kabar} />
        <button className="tombol">Simpan</button>
        {awal && (
          <TombolHapus
            teks="Hapus target"
            akibat="Kemajuan target ini ikut terhapus. Kebiasaan yang terkait tetap ada."
            hapus={() => hapusTarget(awal.id).then(keTarget, gagal)}
          />
        )}
      </form>
    </section>
  )
}

function FormKebiasaan({ awal, target }: { awal?: Kebiasaan; target: Target[] }) {
  const hariAwal = awal ? hariTerakhir(awal) : URUTAN_HARI
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [setiapHari, setSetiapHari] = useState(hariAwal.length === 7)
  const [hari, setHari] = useState(hariAwal.length === 7 ? [] : hariAwal)
  const [terkait, setTerkait] = useState(target.some((t) => t.id === awal?.target) ? awal!.target! : '')
  const [kabar, setKabar] = useState<Kabar>(null)
  const gagal = () => setKabar(GAGAL_SIMPAN)

  function simpan(e: FormEvent) {
    e.preventDefault()
    const kurang = !nama.trim() ? 'Isi nama kebiasaannya dulu.' : !setiapHari && !hari.length && 'Pilih minimal satu hari.'
    if (kurang) return setKabar({ jenis: 'gagal', teks: kurang })
    simpanKebiasaan(
      { nama: nama.trim(), hari: setiapHari ? URUTAN_HARI : hari, target: terkait || undefined },
      isoTanggal(new Date()),
      awal?.id,
    ).then(keKebiasaan, gagal)
  }

  return (
    <section className="kartu">
      <form className="formulir" onSubmit={simpan} onChange={() => setKabar(null)}>
        <div className="isian">
          <label htmlFor="nama-kebiasaan">Nama</label>
          <div className="kotak">
            <input
              id="nama-kebiasaan"
              autoComplete="off"
              autoFocus={!awal}
              maxLength={60}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>
        </div>
        <fieldset className="pilihan">
          <legend>Hari berlaku</legend>
          <label>
            <input type="radio" name="berlaku" checked={setiapHari} onChange={() => setSetiapHari(true)} />
            Setiap hari
          </label>
          <label>
            <input type="radio" name="berlaku" checked={!setiapHari} onChange={() => setSetiapHari(false)} />
            Hari tertentu
          </label>
        </fieldset>
        {!setiapHari && (
          <div className="pilihan tujuh" role="group" aria-label="Pilih hari">
            {URUTAN_HARI.map((h) => (
              <label key={h}>
                <input
                  type="checkbox"
                  checked={hari.includes(h)}
                  onChange={(e) => setHari(e.target.checked ? [...hari, h] : hari.filter((x) => x !== h))}
                />
                {namaHari(h)}
              </label>
            ))}
          </div>
        )}
        {target.length > 0 && (
          <div className="isian">
            <label htmlFor="terkait">Target terkait (boleh kosong)</label>
            <select id="terkait" value={terkait} onChange={(e) => setTerkait(e.target.value)}>
              <option value="">Tidak ada</option>
              {target.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.judul}
                </option>
              ))}
            </select>
          </div>
        )}
        <Pesan kabar={kabar} />
        <button className="tombol">Simpan</button>
        {awal && (
          <TombolHapus
            teks="Hapus kebiasaan"
            akibat="Semua centang kebiasaan ini ikut terhapus."
            hapus={() => hapusKebiasaan(awal.id).then(keKebiasaan, gagal)}
          />
        )}
      </form>
    </section>
  )
}
