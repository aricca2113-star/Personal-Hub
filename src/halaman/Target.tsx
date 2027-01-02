import { useState } from 'react'
import { Minus, Pencil, Plus } from 'lucide-react'
import type { Kebiasaan, Target as JenisTarget } from '../data/db'
import {
  berlaku,
  centangKebiasaan,
  centangTahap,
  hariTerakhir,
  hitungBeruntun,
  persentase,
  tambahAngka,
  tujuhHari,
  type KeadaanHari,
} from '../data/target'
import { dariIso, formatAngka, formatHariMinggu, formatTanggal, formatTanggalPendek, isoTanggal } from '../format'
import { useAlamat, useHariIni, useKebiasaan, useTarget } from '../kait'
import { GAGAL_SIMPAN, GagalBaca, Garis, Pesan, type Kabar } from '../komponen'

export const URUTAN_HARI = [1, 2, 3, 4, 5, 6, 0]
// 3 Januari 2027 jatuh pada hari Minggu.
export const namaHari = (hari: number) => formatHariMinggu(new Date(2027, 0, 3 + hari))

export default function Target() {
  const bagian = useAlamat().split('/')[1] === 'kebiasaan' ? 'kebiasaan' : 'target'
  const target = useTarget()
  const kebiasaan = useKebiasaan()
  const hariIni = isoTanggal(useHariIni())
  if (target === null || kebiasaan === null) return <GagalBaca />
  return (
    <>
      <div className="segmen">
        {/* `replace`, supaya tombol Kembali tidak bolak-balik di antara dua bagian ini. */}
        {(['target', 'kebiasaan'] as const).map((b) => (
          <button
            key={b}
            aria-pressed={bagian === b}
            onClick={() => window.location.replace(b === 'target' ? '#/target' : '#/target/kebiasaan')}
          >
            {b === 'target' ? 'Target' : 'Kebiasaan'}
          </button>
        ))}
      </div>
      {target && kebiasaan && (
        <>
          <div className="dua-kolom rapat">
            {bagian === 'target'
              ? target.map((t) => <KartuTarget key={t.id} t={t} hariIni={hariIni} />)
              : kebiasaan.map((k) => (
                  <KartuKebiasaan
                    key={k.id}
                    k={k}
                    hariIni={hariIni}
                    terkait={target.find((t) => t.id === k.target)?.judul}
                  />
                ))}
          </div>
          {bagian === 'target' && !target.length && (
            <p className="redup">Belum ada target. Mulai dari satu yang paling penting tahun ini.</p>
          )}
          {bagian === 'kebiasaan' && !kebiasaan.length && (
            <p className="redup">Belum ada kebiasaan. Mulai dari satu yang mudah dilakukan setiap hari.</p>
          )}
          <a className="tombol" href={bagian === 'target' ? '#/target-baru' : '#/kebiasaan-baru'}>
            <Plus size={20} aria-hidden />
            {bagian === 'target' ? 'Tambah target' : 'Tambah kebiasaan'}
          </a>
        </>
      )}
    </>
  )
}

function Tenggat({ tanggal, hariIni, selesai }: { tanggal: string; hariIni: string; selesai: boolean }) {
  const sisa = Math.round((dariIso(tanggal).getTime() - dariIso(hariIni).getTime()) / 86_400_000)
  const lewat = sisa < 0 && !selesai
  return (
    <p className={`kecil ${lewat ? 'teks-bahaya' : 'redup'}`}>
      Tenggat {formatTanggalPendek(tanggal)}
      {!selesai && (sisa < 0 ? `, lewat ${formatAngka(-sisa)} hari` : sisa === 0 ? ', hari ini' : `, ${formatAngka(sisa)} hari lagi`)}
    </p>
  )
}

function KartuTarget({ t, hariIni }: { t: JenisTarget; hariIni: string }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  const persen = persentase(t)
  const jalankan = (kerja: Promise<void>) =>
    kerja.then(
      () => setKabar(null),
      () => setKabar(GAGAL_SIMPAN),
    )
  return (
    <section className="kartu">
      <div className="kepala-kartu">
        <h2>{t.judul}</h2>
        <a className="tombol-ikon" href={`#/ubah-target/${t.id}`} aria-label={`Ubah ${t.judul}`}>
          <Pencil size={20} aria-hidden />
        </a>
      </div>
      {t.tenggat && <Tenggat tanggal={t.tenggat} hariIni={hariIni} selesai={persen === 100} />}
      <p className="kemajuan">
        <span>
          {t.jenis === 'angka'
            ? `${formatAngka(t.kini)} dari ${formatAngka(t.sasaran)} ${t.satuan}`
            : `${t.tahap.filter((x) => x.selesai).length} dari ${t.tahap.length} tahap`}
        </span>
        <strong className={persen === 100 ? 'aksen' : ''}>{persen === 100 ? 'Selesai, 100%' : `${persen}%`}</strong>
      </p>
      <Garis isi={persen / 100} />
      {t.jenis === 'angka' ? (
        <div className="tambah-cepat">
          <button
            className="tombol kedua"
            aria-label={`Kurangi ${formatAngka(t.langkah)} ${t.satuan}`}
            disabled={t.kini === 0}
            onClick={() => jalankan(tambahAngka(t.id, -t.langkah))}
          >
            <Minus size={20} aria-hidden />
          </button>
          <button className="tombol" onClick={() => jalankan(tambahAngka(t.id, t.langkah))}>
            <Plus size={20} aria-hidden />
            Tambah {formatAngka(t.langkah)} {t.satuan}
          </button>
        </div>
      ) : (
        <ul className="centang-daftar">
          {t.tahap.map((x) => (
            <li key={x.id}>
              <label>
                <input
                  type="checkbox"
                  checked={x.selesai}
                  onChange={(e) => jalankan(centangTahap(t.id, x.id, e.target.checked))}
                />
                <span>{x.nama}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {t.catatan && <p className="redup teks-bebas">{t.catatan}</p>}
      <Pesan kabar={kabar} />
    </section>
  )
}

/** Satu baris yang bisa dicentang, dipakai juga di Beranda. */
export function CentangKebiasaan({ k, hariIni, teks }: { k: Kebiasaan; hariIni: string; teks: string }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  const beruntun = hitungBeruntun(k, hariIni)
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={k.centang.includes(hariIni)}
          onChange={(e) =>
            centangKebiasaan(k.id, hariIni, e.target.checked).then(
              () => setKabar(null),
              () => setKabar(GAGAL_SIMPAN),
            )
          }
        />
        <span>{teks}</span>
        {beruntun > 0 && <small>{formatAngka(beruntun)} hari beruntun</small>}
      </label>
      <Pesan kabar={kabar} />
    </>
  )
}

const KETERANGAN: Record<KeadaanHari, string> = {
  selesai: 'selesai',
  terlewat: 'terlewat',
  menunggu: 'belum dicentang',
  libur: 'tidak berlaku',
  kosong: 'sebelum kebiasaan dibuat',
}

function KartuKebiasaan({ k, hariIni, terkait }: { k: Kebiasaan; hariIni: string; terkait?: string }) {
  const [kabar, setKabar] = useState<Kabar>(null)
  const minggu = tujuhHari(k, hariIni)
  const berlakuMinggu = minggu.filter((h) => h.keadaan !== 'libur' && h.keadaan !== 'kosong')
  const hari = hariTerakhir(k)
  return (
    <section className="kartu">
      <div className="kepala-kartu">
        <h2>{k.nama}</h2>
        <a className="tombol-ikon" href={`#/ubah-kebiasaan/${k.id}`} aria-label={`Ubah ${k.nama}`}>
          <Pencil size={20} aria-hidden />
        </a>
      </div>
      <p className="redup kecil">
        {hari.length === 7
          ? 'Setiap hari'
          : URUTAN_HARI.filter((h) => hari.includes(h))
              .map(namaHari)
              .join(', ')}
        {terkait && ` · Target: ${terkait}`}
      </p>
      <div className="centang-daftar">
        {berlaku(k, hariIni) ? (
          <CentangKebiasaan k={k} hariIni={hariIni} teks="Hari ini" />
        ) : (
          <p className="libur-hari-ini redup">
            <span>Tidak berlaku hari ini</span>
            {hitungBeruntun(k, hariIni) > 0 && <small>{formatAngka(hitungBeruntun(k, hariIni))} hari beruntun</small>}
          </p>
        )}
      </div>
      <ul className="tujuh minggu" aria-label="Tujuh hari terakhir">
        {minggu.map(({ tanggal, keadaan }) => (
          <li key={tanggal}>
            <span aria-hidden>{namaHari(dariIso(tanggal).getDay())}</span>
            <button
              aria-label={`${formatTanggal(dariIso(tanggal))}: ${KETERANGAN[keadaan]}`}
              aria-pressed={keadaan === 'selesai'}
              disabled={keadaan !== 'selesai' && !berlaku(k, tanggal)}
              onClick={() =>
                centangKebiasaan(k.id, tanggal, keadaan !== 'selesai').then(
                  () => setKabar(null),
                  () => setKabar(GAGAL_SIMPAN),
                )
              }
            >
              <span aria-hidden className={`bulatan ${keadaan}`}>
                {keadaan === 'selesai' ? '✓' : keadaan === 'terlewat' ? '✕' : keadaan === 'libur' ? '–' : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="redup kecil">
        7 hari terakhir: {berlakuMinggu.filter((h) => h.keadaan === 'selesai').length} dari {berlakuMinggu.length} hari
        yang berlaku. Lupa mencentang? Ketuk harinya.
      </p>
      <Pesan kabar={kabar} />
    </section>
  )
}
