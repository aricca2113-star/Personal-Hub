import { bukaDb, kabariPerubahan, type Aturan, type Kategori, type Transaksi } from './db'
import { bulatkan, type IsiMutasi } from './jago'
import { cocok, kategoriTetap, LAINNYA, PINDAH, tandaiRekeningSendiri, tentukanKategori } from './kategori'

export interface CalonMutasi {
  periode: string
  baru: Transaksi[]
  sudahAda: number
  tidakCocok: string[]
}

/** Menyiapkan pratinjau: belum ada yang disimpan. */
export async function siapkanMutasi(isi: IsiMutasi): Promise<CalonMutasi> {
  const db = await bukaDb()
  const [lama, aturan, kategori] = await Promise.all([
    db.getAll('transaksi'),
    db.getAll('aturan'),
    db.getAll('kategori'),
  ])
  const idLama = new Set(lama.map((t) => t.id))
  const ada = new Set(kategori.map((k) => k.id))
  const baru = tandaiRekeningSendiri(isi.transaksi, lama)
    .filter((t) => !idLama.has(t.id))
    .map((t) => ({ ...t, kategori: tentukanKategori(t, aturan, ada) }))
  return {
    periode: isi.periode,
    baru,
    sudahAda: isi.transaksi.length - baru.length,
    tidakCocok: isi.tidakCocok,
  }
}

/** Transaksi yang sudah ada dibiarkan, supaya koreksi kategori pemilik tidak tertimpa. */
export async function simpanMutasi(baru: Transaksi[]) {
  const db = await bukaDb()
  const tx = db.transaction('transaksi', 'readwrite')
  for (const t of baru) if (!(await tx.store.getKey(t.id))) tx.store.put(t)
  await tx.done
  kabariPerubahan()
}

export interface IsiCatatan {
  jumlah: number
  kategori: string
  tanggal: string
  catatan: string
}

export async function simpanCatatan(isi: IsiCatatan, id = `tunai:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`) {
  await (await bukaDb()).put('transaksi', {
    id,
    sumber: 'tunai',
    tanggal: isi.tanggal,
    nama: isi.catatan.trim(),
    jumlah: -isi.jumlah,
    kategori: isi.kategori,
  })
  kabariPerubahan()
}

export async function hapusCatatan(id: string) {
  await (await bukaDb()).delete('transaksi', id)
  kabariPerubahan()
}

export async function ubahKategori(id: string, kategori: string | null) {
  const db = await bukaDb()
  const tx = db.transaction('transaksi', 'readwrite')
  const t = await tx.store.get(id)
  if (t) await tx.store.put({ ...t, kategori })
  await tx.done
  kabariPerubahan()
}

const serupa = (a: Aturan, t: Transaksi) => t.sumber !== 'tunai' && cocok(a, t)

/** Transaksi lain yang akan ikut berubah kalau aturan ini diterapkan. */
export const hitungSerupa = (a: Aturan, semua: Transaksi[], kecuali: string) =>
  semua.filter((t) => t.id !== kecuali && t.kategori !== a.kategori && serupa(a, t)).length

export async function terapkanAturan(a: Aturan) {
  const db = await bukaDb()
  const tx = db.transaction(['transaksi', 'aturan'], 'readwrite')
  await tx.objectStore('aturan').put(a)
  const tempat = tx.objectStore('transaksi')
  for (const t of await tempat.getAll()) {
    if (t.kategori !== a.kategori && serupa(a, t)) tempat.put({ ...t, kategori: a.kategori })
  }
  await tx.done
  kabariPerubahan()
}

export async function simpanKategori(k: Omit<Kategori, 'id' | 'urutan'> & { id?: string }) {
  const db = await bukaDb()
  const tx = db.transaction('kategori', 'readwrite')
  const semua = await tx.store.getAll()
  const lama = semua.find((x) => x.id === k.id)
  // Kategori baru ditaruh sebelum Pindah dana dan Lainnya.
  const urutan = lama?.urutan ?? Math.max(0, ...semua.filter((x) => !kategoriTetap(x.id)).map((x) => x.urutan)) + 0.01
  await tx.store.put({ id: lama?.id ?? `k${Date.now()}`, nama: k.nama, budget: k.budget, urutan })
  await tx.done
  kabariPerubahan()
}

/** Transaksinya dipindah ke Lainnya, dan aturan yang menuju kategori ini dilupakan. */
export async function hapusKategori(id: string) {
  if (kategoriTetap(id)) return
  const db = await bukaDb()
  const tx = db.transaction(['transaksi', 'aturan', 'kategori'], 'readwrite')
  tx.objectStore('kategori').delete(id)
  for (const a of await tx.objectStore('aturan').getAll()) {
    if (a.kategori === id) tx.objectStore('aturan').delete(a.id)
  }
  for (const t of await tx.objectStore('transaksi').getAll()) {
    if (t.kategori === id) tx.objectStore('transaksi').put({ ...t, kategori: LAINNYA })
  }
  await tx.done
  kabariPerubahan()
}

export interface Ringkasan {
  keluar: number
  masuk: number
  jumlahPindah: number
  perKategori: Map<string, number>
}

/** Pindah dana tidak pernah ikut dihitung, baik sebagai uang keluar maupun uang masuk. */
export function ringkas(transaksi: Transaksi[]): Ringkasan {
  const r: Ringkasan = { keluar: 0, masuk: 0, jumlahPindah: 0, perKategori: new Map() }
  for (const t of transaksi) {
    if (t.kategori === PINDAH) r.jumlahPindah++
    else if (t.jumlah >= 0) r.masuk = bulatkan(r.masuk + t.jumlah)
    else {
      const k = t.kategori ?? LAINNYA
      r.keluar = bulatkan(r.keluar - t.jumlah)
      r.perKategori.set(k, bulatkan((r.perKategori.get(k) ?? 0) - t.jumlah))
    }
  }
  return r
}
