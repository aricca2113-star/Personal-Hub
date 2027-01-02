import { BookOpen, CalendarCheck, ChevronRight, Library, Settings } from 'lucide-react'

const ISI = [
  { alamat: 'jurnal', nama: 'Jurnal', ket: 'Catatan dan suasana hati harian', Ikon: BookOpen },
  { alamat: 'perpustakaan', nama: 'Perpustakaan', ket: 'Sumber, link, dan catatan riset', Ikon: Library },
  { alamat: 'review', nama: 'Weekly review', ket: 'Ringkasan dan refleksi mingguan', Ikon: CalendarCheck },
  { alamat: 'pengaturan', nama: 'Pengaturan', ket: 'Budget, backup, ekspor untuk Claude, dan panduan', Ikon: Settings },
]

export default function Lainnya() {
  return (
    <ul className="kartu daftar">
      {ISI.map(({ alamat, nama, ket, Ikon }) => (
        <li key={alamat}>
          <a href={`#/${alamat}`}>
            <Ikon size={22} aria-hidden className="aksen" />
            <span>
              {nama}
              <small>{ket}</small>
            </span>
            <ChevronRight size={20} aria-hidden className="redup" />
          </a>
        </li>
      ))}
    </ul>
  )
}
