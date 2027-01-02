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

export const Perpustakaan = () => (
  <Segera tahap={5} isi={['Menyimpan PDF, link, dan catatan', 'Memberi label topik dan mencari', 'Menyalin sitasi']} />
)
export const WeeklyReview = () => (
  <Segera tahap={6} isi={['Melihat ringkasan minggu secara otomatis', 'Menulis refleksi mingguan']} />
)
