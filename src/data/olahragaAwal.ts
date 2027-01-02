import type { JadwalLatihan, Makanan, Program } from './db'

// Contoh isi awal. Semuanya bisa diubah atau dihapus pemilik; berkas ini hanya dipakai sekali.
type Baris = [id: string, nama: string, set: number, repetisi: number]
const program = (jenis: Program['jenis'], isi: Baris[]): Program => ({
  jenis,
  latihan: isi.map(([id, nama, set, repetisi]) => ({ id, nama, set, repetisi, beban: null })),
})

export const PROGRAM_AWAL: Program[] = [
  program('push', [
    ['bench-press', 'Bench press', 3, 8],
    ['overhead-press', 'Overhead press', 3, 8],
    ['incline-dumbbell-press', 'Incline dumbbell press', 3, 10],
    ['lateral-raise', 'Lateral raise', 3, 15],
    ['triceps-pushdown', 'Triceps pushdown', 3, 12],
  ]),
  program('pull', [
    ['lat-pulldown', 'Lat pulldown', 3, 10],
    ['barbell-row', 'Barbell row', 3, 8],
    ['seated-cable-row', 'Seated cable row', 3, 10],
    ['face-pull', 'Face pull', 3, 15],
    ['biceps-curl', 'Biceps curl', 3, 12],
  ]),
  program('leg', [
    ['squat', 'Squat', 3, 8],
    ['romanian-deadlift', 'Romanian deadlift', 3, 8],
    ['leg-press', 'Leg press', 3, 10],
    ['leg-curl', 'Leg curl', 3, 12],
    ['calf-raise', 'Calf raise', 3, 15],
  ]),
]

export const JADWAL_AWAL: JadwalLatihan[] = [
  { hari: 1, jenis: 'push' },
  { hari: 2, jenis: 'pull' },
  { hari: 3, jenis: 'leg' },
  { hari: 4, jenis: 'off' },
  { hari: 5, jenis: 'push' },
  { hari: 6, jenis: 'pull' },
  { hari: 0, jenis: 'off' },
]

export const MAKANAN_AWAL: Makanan[] = (
  [
    ['nasi-putih', 'Nasi putih', 'piring', 5],
    ['nasi-goreng', 'Nasi goreng', 'piring', 12],
    ['mi-instan', 'Mi instan', 'bungkus', 8],
    ['roti-tawar', 'Roti tawar', 'lembar', 2.5],
    ['bubur-ayam', 'Bubur ayam', 'mangkuk', 11],
    ['telur-rebus', 'Telur rebus', 'butir', 6],
    ['telur-goreng', 'Telur goreng', 'butir', 6.5],
    ['dada-ayam', 'Dada ayam tanpa kulit', '100 gram', 30],
    ['ayam-goreng', 'Ayam goreng', 'potong', 20],
    ['sate-ayam', 'Sate ayam', 'tusuk', 3],
    ['soto-ayam', 'Soto ayam', 'mangkuk', 14],
    ['bakso', 'Bakso', 'mangkuk', 15],
    ['rendang', 'Rendang sapi', 'potong', 14],
    ['lele-goreng', 'Lele goreng', 'ekor', 15],
    ['ikan-kembung', 'Ikan kembung', 'ekor', 20],
    ['tuna-kaleng', 'Tuna kaleng', 'kaleng', 25],
    ['tempe-goreng', 'Tempe goreng', 'potong', 5],
    ['tahu-goreng', 'Tahu goreng', 'potong', 4],
    ['gado-gado', 'Gado-gado', 'piring', 14],
    ['susu', 'Susu sapi', 'gelas', 8],
    ['whey', 'Susu whey protein', 'takar', 24],
  ] as const
).map(([id, nama, satuan, protein]) => ({ id, nama, satuan, protein, perkiraan: true }))
