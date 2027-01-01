function Segera({ tahap, isi }: { tahap: number; isi: string[] }) {
  return (
    <section className="kartu">
      <h2>Dibuat di Tahap {tahap}</h2>
      <p>Nanti di sini kamu bisa:</p>
      <ul className="poin">
        {isi.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  )
}

export const Keuangan = () => (
  <Segera
    tahap={2}
    isi={['Mencatat pengeluaran tunai', 'Mengunggah mutasi bank dan e-wallet', 'Melihat pengeluaran per kategori dibanding budget']}
  />
)
export const TargetKebiasaan = () => (
  <Segera tahap={3} isi={['Memecah target tahunan jadi tahap', 'Mencentang kebiasaan harian', 'Melihat hitungan hari beruntun']} />
)
export const Jurnal = () => (
  <Segera tahap={3} isi={['Menulis catatan singkat harian', 'Memilih suasana hati', 'Mencari catatan lama']} />
)
export const Olahraga = () => (
  <Segera tahap={4} isi={['Membuka latihan sesuai jadwal hari ini', 'Mencatat beban dan melihat kemajuannya', 'Mencatat makan dan protein']} />
)
export const Perpustakaan = () => (
  <Segera tahap={5} isi={['Menyimpan PDF, link, dan catatan', 'Memberi label topik dan mencari', 'Menyalin sitasi']} />
)
export const WeeklyReview = () => (
  <Segera tahap={6} isi={['Melihat ringkasan minggu secara otomatis', 'Menulis refleksi mingguan']} />
)
