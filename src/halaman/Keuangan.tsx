import { Fragment, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, FileUp, Plus } from 'lucide-react'
import type { Aturan, Kategori, Transaksi } from '../data/db'
import { buatAturan, LAINNYA, namaKategori, PINDAH } from '../data/kategori'
import { hapusCatatan, hitungSerupa, ringkas, terapkanAturan, ubahKategori, type Ringkasan } from '../data/keuangan'
import {
  formatAngka,
  formatBulan,
  formatBulanPendek,
  formatHari,
  formatRingkas,
  formatRupiah,
  formatRupiahRinci,
  geserBulan,
  isoBulan,
} from '../format'
import { useAlamat, useKategori, usePengaturan, useTransaksi } from '../kait'
import { Dialog, GAGAL_SIMPAN, GagalBaca, Garis, IsiTransaksi, Pesan, SisaBudget, TombolHapus, type Kabar } from '../komponen'
import { FormCatat } from './Catat'

const bukaBulan = (bulan: string) => window.location.replace(`#/keuangan/${bulan}`)

export default function Keuangan() {
  const diminta = useAlamat().split('/')[1] ?? ''
  const bulanIni = isoBulan(new Date())
  const bulan = /^\d{4}-(0[1-9]|1[0-2])$/.test(diminta) ? diminta : bulanIni
  const semua = useTransaksi()
  const kategori = useKategori()
  const budget = usePengaturan('budgetBulanan')
  const [saring, setSaring] = useState('keluar')
  const [dipilih, setDipilih] = useState<string | null>(null)

  const perBulan = useMemo(() => {
    const m = new Map<string, Transaksi[]>()
    for (const t of semua ?? []) {
      const b = t.tanggal.slice(0, 7)
      if (!m.has(b)) m.set(b, [])
      m.get(b)!.push(t)
    }
    return m
  }, [semua])

  if (semua === null || kategori === null) return <GagalBaca />
  if (!semua || !kategori || budget === undefined) return null

  const isi = perBulan.get(bulan) ?? []
  const r = ringkas(isi)
  const daftarBulan = [...new Set([bulan, bulanIni, ...perBulan.keys()])].sort().reverse()
  const transaksi = semua.find((t) => t.id === dipilih)

  return (
    <>
      <div className="dua-tombol">
        <a className="tombol" href="#/catat">
          <Plus size={20} aria-hidden />
          Catat pengeluaran
        </a>
        <a className="tombol kedua" href="#/unggah">
          <FileUp size={20} aria-hidden />
          Upload mutasi
        </a>
      </div>

      <div className="pilih-bulan">
        <button className="tombol-ikon" aria-label="Bulan sebelumnya" onClick={() => bukaBulan(geserBulan(bulan, -1))}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <select aria-label="Bulan" value={bulan} onChange={(e) => bukaBulan(e.target.value)}>
          {daftarBulan.map((b) => (
            <option key={b} value={b}>
              {formatBulan(b)}
            </option>
          ))}
        </select>
        <button className="tombol-ikon" aria-label="Bulan berikutnya" onClick={() => bukaBulan(geserBulan(bulan, 1))}>
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>

      <section className="kartu utama">
        <h2>Sisa budget</h2>
        <SisaBudget keluar={r.keluar} budget={budget} />
        <p className="redup">
          Uang masuk {formatRupiah(r.masuk)}
          {r.jumlahPindah > 0 && `. ${formatAngka(r.jumlahPindah)} pindah dana tidak dihitung`}
        </p>
      </section>

      <div className="dua-kolom">
        <PerKategori r={r} kategori={kategori} pilih={setSaring} />
        <Tren bulan={bulan} bulanIni={bulanIni} perBulan={perBulan} budget={budget} />
      </div>

      <Daftar isi={isi} kategori={kategori} saring={saring} setSaring={setSaring} pilih={setDipilih} />

      {transaksi && (
        <Dialog
          key={transaksi.id}
          judul={transaksi.sumber === 'tunai' ? 'Ubah pengeluaran' : 'Ubah kategori'}
          tutup={() => setDipilih(null)}
        >
          {transaksi.sumber === 'tunai' ? (
            <UbahCatatan t={transaksi} selesai={() => setDipilih(null)} />
          ) : (
            <UbahKategori t={transaksi} semua={semua} kategori={kategori} selesai={() => setDipilih(null)} />
          )}
        </Dialog>
      )}
    </>
  )
}

function PerKategori({ r, kategori, pilih }: { r: Ringkasan; kategori: Kategori[]; pilih: (id: string) => void }) {
  const dikenal = new Set(kategori.map((k) => k.id))
  const nilai = (id: string) =>
    id !== LAINNYA
      ? (r.perKategori.get(id) ?? 0)
      : [...r.perKategori].reduce((n, [k, v]) => (k === LAINNYA || !dikenal.has(k) ? n + v : n), 0)
  const baris = kategori
    .filter((k) => k.id !== PINDAH)
    .map((k) => ({ ...k, nilai: nilai(k.id) }))
    .filter((k) => k.nilai > 0 || k.budget)
    .sort((a, b) => b.nilai - a.nilai)
  return (
    <section className="kartu">
      <h2>Per kategori</h2>
      {baris.length === 0 && <p className="redup">Belum ada pengeluaran di bulan ini.</p>}
      <ul className="per-kategori">
        {baris.map((k) => (
          <li key={k.id}>
            <button
              onClick={() => {
                pilih(k.id)
                document.getElementById('daftar-transaksi')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              <span>{k.nama}</span>
              <strong>{formatRupiah(k.nilai)}</strong>
              <Garis isi={k.nilai / (k.budget || r.keluar || 1)} tipis={!k.budget} />
              <small className={k.budget && k.nilai > k.budget ? 'teks-bahaya' : 'redup'}>
                {!k.budget
                  ? `${k.nilai < r.keluar / 100 ? 'Kurang dari 1' : Math.round((k.nilai / r.keluar) * 100)}% dari pengeluaran`
                  : k.nilai > k.budget
                    ? `Lewat ${formatRupiah(k.nilai - k.budget)} dari budget ${formatRupiah(k.budget)}`
                    : `Sisa ${formatRupiah(k.budget - k.nilai)} dari budget ${formatRupiah(k.budget)}`}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Tren(p: {
  bulan: string
  bulanIni: string
  perBulan: Map<string, Transaksi[]>
  budget: number | null
}) {
  const akhir = p.bulan > p.bulanIni ? p.bulan : geserBulan(p.bulan, 5) < p.bulanIni ? geserBulan(p.bulan, 5) : p.bulanIni
  const data = Array.from({ length: 6 }, (_, i) => geserBulan(akhir, i - 5)).map((b) => ({
    b,
    keluar: ringkas(p.perBulan.get(b) ?? []).keluar,
  }))
  if (!data.some((d) => d.keluar)) {
    return (
      <section className="kartu">
        <h2>Pengeluaran per bulan</h2>
        <p className="redup">Belum ada pengeluaran dalam 6 bulan ini.</p>
      </section>
    )
  }
  const puncak = Math.max(1, p.budget ?? 0, ...data.map((d) => d.keluar))
  return (
    <section className="kartu">
      <h2>Pengeluaran per bulan</h2>
      <div className="tren">
        <div className="batang-batang">
          {p.budget && <div className="garis-budget" style={{ bottom: `${(p.budget / puncak) * 100}%` }} aria-hidden />}
          {data.map(({ b, keluar }) => (
            <button
              key={b}
              title={`${formatBulan(b)}: ${formatRupiah(keluar)}`}
              aria-label={`${formatBulan(b)}: ${formatRupiah(keluar)}`}
              aria-pressed={b === p.bulan}
              onClick={() => bukaBulan(b)}
            >
              <span className="nilai-batang">{keluar > 0 ? formatRingkas(keluar) : ''}</span>
              <span className="batang" style={{ height: `${(keluar / puncak) * 100}%` }} />
            </button>
          ))}
        </div>
        <div className="sumbu" aria-hidden>
          {data.map(({ b }) => (
            <span key={b} className={b === p.bulan ? 'terpilih' : ''}>
              {formatBulanPendek(b)}
            </span>
          ))}
        </div>
      </div>
      {p.budget && <p className="redup kecil">Garis putus-putus: budget {formatRupiah(p.budget)}</p>}
    </section>
  )
}

function Daftar(p: {
  isi: Transaksi[]
  kategori: Kategori[]
  saring: string
  setSaring: (s: string) => void
  pilih: (id: string) => void
}) {
  const dikenal = new Set(p.kategori.map((k) => k.id))
  const tampil = p.isi.filter((t) => {
    if (p.saring === 'semua') return true
    if (p.saring === PINDAH) return t.kategori === PINDAH
    if (t.kategori === PINDAH) return false
    if (p.saring === 'masuk') return t.jumlah >= 0
    if (t.jumlah >= 0) return false
    return p.saring === 'keluar' || (t.kategori && dikenal.has(t.kategori) ? t.kategori : LAINNYA) === p.saring
  })
  return (
    <section className="kartu daftar" id="daftar-transaksi">
      <div className="kepala-daftar">
        <h2>Transaksi</h2>
        <select aria-label="Tampilkan" value={p.saring} onChange={(e) => p.setSaring(e.target.value)}>
          <option value="keluar">Uang keluar</option>
          <option value="masuk">Uang masuk</option>
          <option value={PINDAH}>{namaKategori(PINDAH, p.kategori)}</option>
          <option value="semua">Semua</option>
          <optgroup label="Kategori">
            {p.kategori
              .filter((k) => k.id !== PINDAH)
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
          </optgroup>
        </select>
      </div>
      {tampil.length === 0 && (
        <p className="redup kosong">
          {p.isi.length ? 'Tidak ada transaksi untuk pilihan ini.' : 'Belum ada transaksi di bulan ini.'}
        </p>
      )}
      <ul>
        {tampil.map((t, i) => (
          <Fragment key={t.id}>
            {t.tanggal !== tampil[i - 1]?.tanggal && <li className="hari">{formatHari(t.tanggal)}</li>}
            <li>
              <button className="transaksi" onClick={() => p.pilih(t.id)}>
                <IsiTransaksi t={t} kategori={p.kategori} />
              </button>
            </li>
          </Fragment>
        ))}
      </ul>
    </section>
  )
}

function UbahKategori(p: { t: Transaksi; semua: Transaksi[]; kategori: Kategori[]; selesai: () => void }) {
  const { t } = p
  const [tawaran, setTawaran] = useState<{ aturan: Aturan; serupa: number } | null>(null)
  const [kabar, setKabar] = useState<Kabar>(null)
  const pilihan = t.jumlah < 0 ? p.kategori.map((k) => k.id) : [null, PINDAH]

  async function pilih(id: string | null) {
    if (id === t.kategori) return p.selesai()
    const aturan = buatAturan(t, id)
    try {
      await ubahKategori(t.id, id)
      setTawaran({ aturan, serupa: hitungSerupa(aturan, p.semua, t.id) })
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  async function terapkan(a: Aturan) {
    try {
      await terapkanAturan(a)
      p.selesai()
    } catch {
      setKabar(GAGAL_SIMPAN)
    }
  }

  return (
    <>
      <div>
        <p className="nama-transaksi">{t.nama}</p>
        <p className="redup">
          {formatRupiahRinci(Math.abs(t.jumlah))} · {formatHari(t.tanggal)}
          {t.catatan && ` · ${t.catatan}`}
        </p>
      </div>
      {tawaran ? (
        <>
          <p>
            Diubah ke <strong>{namaKategori(tawaran.aturan.kategori, p.kategori)}</strong>.{' '}
            {tawaran.serupa > 0
              ? `Terapkan juga ke ${formatAngka(tawaran.serupa)} transaksi serupa, dan ingat untuk upload berikutnya?`
              : 'Ingat untuk transaksi serupa di upload berikutnya?'}
          </p>
          <div className="baris-tombol">
            <button className="tombol" onClick={() => terapkan(tawaran.aturan)}>
              {tawaran.serupa > 0 ? 'Terapkan dan ingat' : 'Ingat'}
            </button>
            <button className="tombol kedua" onClick={p.selesai}>
              Hanya yang ini
            </button>
          </div>
        </>
      ) : (
        <div className="pilihan" role="group" aria-label="Kategori">
          {pilihan.map((id) => (
            <button key={id ?? 'masuk'} aria-pressed={id === t.kategori} onClick={() => pilih(id)}>
              {namaKategori(id, p.kategori)}
            </button>
          ))}
        </div>
      )}
      <Pesan kabar={kabar} />
    </>
  )
}

function UbahCatatan({ t, selesai }: { t: Transaksi; selesai: () => void }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  return (
    <>
      <FormCatat awal={t} selesai={selesai} />
      <TombolHapus
        teks="Hapus"
        akibat="Pengeluaran ini tidak dihitung lagi."
        hapus={() => hapusCatatan(t.id).then(selesai, () => setKabar(GAGAL_SIMPAN))}
      />
      <Pesan kabar={kabar} />
    </>
  )
}
