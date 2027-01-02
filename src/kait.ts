import { useEffect, useState, useSyncExternalStore } from 'react'
import { bacaPengaturan, bukaDb, dengarkanPerubahan, type KunciPengaturan } from './data/db'
import { bacaDataReview } from './data/review'
import { isoTanggal } from './format'

/** Membaca ulang setiap kali data berubah. `undefined` = masih dibaca, `null` = gagal dibaca. */
function useData<T>(baca: () => Promise<T>, kunci: string) {
  const [nilai, setNilai] = useState<T | null | undefined>()
  useEffect(() => {
    let aktif = true
    const muat = () =>
      baca().then(
        (n) => aktif && setNilai(n),
        () => aktif && setNilai(null),
      )
    muat()
    const berhenti = dengarkanPerubahan(muat)
    return () => {
      aktif = false
      berhenti()
    }
  }, [kunci])
  return nilai
}

/** `undefined` = masih dibaca, `null` = belum diisi. */
export const usePengaturan = <K extends KunciPengaturan>(kunci: K) =>
  useData(async () => (await bacaPengaturan(kunci)) ?? null, kunci)

/** Semua transaksi, atau satu bulan saja (2026-12). Urut dari yang terbaru. */
export const useTransaksi = (bulan = '') =>
  useData(async () => {
    const rentang = bulan ? IDBKeyRange.bound(bulan, `${bulan}-99`) : undefined
    const semua = await (await bukaDb()).getAllFromIndex('transaksi', 'tanggal', rentang)
    const urutan = (t: (typeof semua)[number]) => `${t.tanggal} ${t.jam ?? '99'}`
    return semua.sort((a, b) => (urutan(a) < urutan(b) ? 1 : urutan(a) > urutan(b) ? -1 : 0))
  }, bulan)

export const useKategori = () =>
  useData(async () => (await (await bukaDb()).getAll('kategori')).sort((a, b) => a.urutan - b.urutan), '')

export const useTarget = () => useData(async () => (await bukaDb()).getAll('target'), '')
export const useKebiasaan = () => useData(async () => (await bukaDb()).getAll('kebiasaan'), '')
/** Semua catatan jurnal, urut dari yang terlama. */
export const useJurnal = () => useData(async () => (await bukaDb()).getAll('jurnal'), '')

/** Tulisan jurnal yang belum disimpan, urut dari yang terlama. */
export const useDrafJurnal = () => useData(async () => (await bukaDb()).getAll('drafJurnal'), '')

export const useProgram = () => useData(async () => (await bukaDb()).getAll('program'), '')
export const useJadwalLatihan = () => useData(async () => (await bukaDb()).getAll('jadwalLatihan'), '')
export const useHariLatihan = () => useData(async () => (await bukaDb()).getAll('hariLatihan'), '')
/** Semua sesi latihan, urut dari yang terlama. */
export const useSesi = () => useData(async () => (await bukaDb()).getAll('sesi'), '')
export const useMakanan = () => useData(async () => (await bukaDb()).getAll('makanan'), '')
/** Catatan makan di rentang tanggal ini, kedua ujungnya ikut. Urut dari yang pertama dicatat. */
export const useMakan = (dari: string, sampai: string) =>
  useData(
    async () => (await bukaDb()).getAllFromIndex('makan', 'tanggal', IDBKeyRange.bound(dari, sampai)),
    `${dari}|${sampai}`,
  )

/** Semua bahan perpustakaan, urut dari yang terbaru ditambahkan. */
export const useBahan = () => useData(async () => (await (await bukaDb()).getAll('bahan')).reverse(), '')
export const useDrafBahan = () => useData(async () => (await bukaDb()).getAll('drafBahan'), '')

export const useDataReview = () => useData(bacaDataReview, '')
export const useRefleksi = () => useData(async () => (await bukaDb()).getAll('refleksi'), '')
/** Refleksi yang belum disimpan. */
export const useDrafRefleksi = () => useData(async () => (await bukaDb()).getAll('drafRefleksi'), '')

/** Ikut berganti saat lewat tengah malam atau saat aplikasi dibuka lagi. */
export function useHariIni() {
  const [hari, setHari] = useState(() => new Date())
  useEffect(() => {
    const segarkan = () => setHari((lama) => (isoTanggal(lama) === isoTanggal(new Date()) ? lama : new Date()))
    const jam = setInterval(segarkan, 30_000)
    document.addEventListener('visibilitychange', segarkan)
    return () => {
      clearInterval(jam)
      document.removeEventListener('visibilitychange', segarkan)
    }
  }, [])
  return hari
}

/** Halaman aktif diambil dari alamat (#/keuangan), jadi tombol Kembali di Android berfungsi. */
export function useAlamat() {
  return useSyncExternalStore(
    (fn) => {
      window.addEventListener('hashchange', fn)
      return () => window.removeEventListener('hashchange', fn)
    },
    () => window.location.hash.replace(/^#\/?/, ''),
  )
}

interface PermintaanPasang extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let permintaan: PermintaanPasang | null = null
const pendengarPasang = new Set<() => void>()
function aturPermintaan(p: PermintaanPasang | null) {
  permintaan = p
  pendengarPasang.forEach((fn) => fn())
}
// Browser mengirim ini sekali di awal, sebelum halaman Pengaturan dibuka.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  aturPermintaan(e as PermintaanPasang)
})
window.addEventListener('appinstalled', () => aturPermintaan(null))

export function usePasang() {
  const p = useSyncExternalStore(
    (fn) => {
      pendengarPasang.add(fn)
      return () => pendengarPasang.delete(fn)
    },
    () => permintaan,
  )
  return {
    terpasang: window.matchMedia('(display-mode: standalone)').matches,
    pasang:
      p &&
      (async () => {
        await p.prompt()
        await p.userChoice
        aturPermintaan(null)
      }),
  }
}
