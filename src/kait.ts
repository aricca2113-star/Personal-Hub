import { useEffect, useState, useSyncExternalStore } from 'react'
import { bacaPengaturan, dengarkanPerubahan, type Pengaturan } from './data/db'

/** `undefined` = masih dibaca, `null` = belum diisi. */
export function usePengaturan(kunci: Pengaturan['kunci']) {
  const [nilai, setNilai] = useState<number | null | undefined>()
  useEffect(() => {
    let aktif = true
    const muat = () =>
      bacaPengaturan(kunci).then(
        (n) => aktif && setNilai(n ?? null),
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
