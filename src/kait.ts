import { useEffect, useState, useSyncExternalStore } from 'react'
import { bacaPengaturan, bukaDb, dengarkanPerubahan, type Pengaturan } from './data/db'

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
export const usePengaturan = (kunci: Pengaturan['kunci']) =>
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
