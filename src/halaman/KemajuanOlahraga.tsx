import { useState, type PointerEvent } from 'react'
import { rataProtein } from '../data/makan'
import { latihanBerriwayat, sesiPerMinggu, titikBeban } from '../data/olahraga'
import { dariIso, formatAngka, formatGram, formatKg, formatTanggalPendek, formatTanggalSingkat, geserHari, isoTanggal } from '../format'
import { useHariIni, useMakan, usePengaturan, useProgram, useSesi } from '../kait'
import { GagalBaca } from '../komponen'

export default function KemajuanOlahraga() {
  const hariIni = isoTanggal(useHariIni())
  const sesi = useSesi()
  const program = useProgram()
  const makan = useMakan(geserHari(hariIni, -6), hariIni)
  const target = usePengaturan('targetProtein')
  const [diminta, setDiminta] = useState('')
  if (sesi === null || program === null || makan === null) return <GagalBaca />
  if (!sesi || !program || !makan || target === undefined) return null

  const pilihan = latihanBerriwayat(sesi, program)
  // Awalnya latihan pertama dari sesi terakhir.
  const dipilih = pilihan.find((l) => l.id === diminta) ?? pilihan.find((l) => l.id === sesi.at(-1)?.latihan[0]?.id)
  const { hari, rata } = rataProtein(makan)
  const minggu = sesiPerMinggu(sesi, hariIni)
  const puncak = Math.max(1, ...minggu.map((m) => m.sesi))

  return (
    <>
      <section className="kartu">
        <h2>Beban per latihan</h2>
        {dipilih ? (
          <>
            <select aria-label="Pilih latihan" value={dipilih.id} onChange={(e) => setDiminta(e.target.value)}>
              {pilihan.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nama}
                </option>
              ))}
            </select>
            <GrafikBeban key={dipilih.id} nama={dipilih.nama} titik={titikBeban(sesi, dipilih.id)} />
          </>
        ) : (
          <p className="redup">Grafik muncul setelah sesi latihan pertama disimpan.</p>
        )}
      </section>

      <div className="dua-kolom rapat">
        <section className="kartu">
          <h2>Sesi per minggu</h2>
          {minggu.some((m) => m.sesi) ? (
            <>
              <p>
                <span className="angka-besar">{minggu.at(-1)!.sesi}</span> <span className="redup">sesi minggu ini</span>
              </p>
              <div className="tren">
                <div className="batang-batang sesi">
                  {minggu.map((m, i) => (
                    <div key={m.senin} title={`Minggu ${formatTanggalPendek(m.senin)}: ${m.sesi} sesi`}>
                      <span className="nilai-batang" aria-hidden>
                        {m.sesi || ''}
                      </span>
                      <span
                        className={`batang ${i === minggu.length - 1 ? 'terpilih' : ''}`}
                        style={{ height: `${(m.sesi / puncak) * 100}%` }}
                        role="img"
                        aria-label={`Minggu mulai ${formatTanggalPendek(m.senin)}: ${m.sesi} sesi`}
                      />
                    </div>
                  ))}
                </div>
                <div className="sumbu" aria-hidden>
                  {minggu.map((m, i) => (
                    <span key={m.senin} className={i === minggu.length - 1 ? 'terpilih' : ''}>
                      {formatTanggalSingkat(m.senin)}
                    </span>
                  ))}
                </div>
              </div>
              <p className="redup kecil">Tanggal di bawah batang adalah hari Senin minggu itu.</p>
            </>
          ) : (
            <p className="redup">Belum ada sesi dalam 6 minggu terakhir.</p>
          )}
        </section>

        <section className="kartu">
          <h2>Rata-rata protein 7 hari terakhir</h2>
          {hari ? (
            <>
              <p>
                <span className="angka-besar">{formatGram(rata)}</span>{' '}
                <span className="redup">gram per hari{target ? `, target ${formatAngka(target)}` : ''}</span>
              </p>
              <p className="redup kecil">Dari {hari} hari yang dicatat, termasuk hari ini kalau sudah ada catatan.</p>
            </>
          ) : (
            <p className="redup">Belum ada catatan makan dalam 7 hari terakhir.</p>
          )}
        </section>
      </div>
    </>
  )
}

/** Batas bawah, batas atas, dan jarak garis bantu dengan angka yang enak dibaca. */
function sumbuBeban(nilai: number[]) {
  const [kecil, besar] = [Math.min(...nilai), Math.max(...nilai)]
  const kasar = Math.max(besar - kecil, 5) / 3
  const jarak = [2.5, 5, 10, 20, 50, 100, 200, 500].find((j) => j >= kasar) ?? 500
  const bawah = Math.max(0, Math.floor(kecil / jarak) * jarak)
  const atas = Math.max(bawah + jarak, Math.ceil(besar / jarak) * jarak)
  return { bawah, atas, garis: Array.from({ length: Math.round((atas - bawah) / jarak) + 1 }, (_, i) => bawah + i * jarak) }
}

function GrafikBeban({ nama, titik }: { nama: string; titik: ReturnType<typeof titikBeban> }) {
  const [pilih, setPilih] = useState(titik.length - 1)
  if (!titik.length) return <p className="redup">Belum ada beban yang dicatat untuk latihan ini.</p>

  const { bawah, atas, garis } = sumbuBeban(titik.map((t) => t.beban))
  const waktu = titik.map((t) => dariIso(t.tanggal).getTime())
  const [awal, akhir] = [waktu[0], waktu.at(-1)!]
  const x = (i: number) => (akhir === awal ? 50 : ((waktu[i] - awal) / (akhir - awal)) * 100)
  const y = (beban: number) => ((atas - beban) / (atas - bawah)) * 100
  // Data bisa berkurang selagi halaman terbuka.
  const aktif = Math.min(pilih, titik.length - 1)
  const t = titik[aktif]

  function terdekat(e: PointerEvent<HTMLDivElement>) {
    const k = e.currentTarget.getBoundingClientRect()
    const di = ((e.clientX - k.left) / k.width) * 100
    setPilih(titik.reduce((dekat, _, i) => (Math.abs(x(i) - di) < Math.abs(x(dekat) - di) ? i : dekat), 0))
  }

  return (
    <>
      <p role="status">
        <strong>{formatKg(t.beban)}</strong>{' '}
        <span className="redup">
          × {t.repetisi}, {formatTanggalPendek(t.tanggal)}
        </span>
      </p>
      <div className="grafik">
        <div className="sumbu-beban" aria-hidden>
          {garis.map((g) => (
            <span key={g} style={{ top: `${y(g)}%` }}>
              {formatAngka(g)}
            </span>
          ))}
        </div>
        <div
          className="bidang"
          role="slider"
          tabIndex={0}
          aria-label={`Grafik beban ${nama}`}
          aria-valuemin={1}
          aria-valuemax={titik.length}
          aria-valuenow={aktif + 1}
          aria-valuetext={`${formatTanggalPendek(t.tanggal)}: ${formatKg(t.beban)}, ${t.repetisi} kali`}
          onPointerDown={terdekat}
          onPointerMove={terdekat}
          onKeyDown={(e) => {
            const arah = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
            if (!arah) return
            e.preventDefault()
            setPilih(Math.min(titik.length - 1, Math.max(0, aktif + arah)))
          }}
        >
          {garis.map((g) => (
            <i key={g} className="garis-bantu" style={{ top: `${y(g)}%` }} />
          ))}
          <i className="garis-pilih" style={{ left: `${x(aktif)}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <polyline points={titik.map((p, i) => `${x(i)},${y(p.beban)}`).join(' ')} />
          </svg>
          {titik.map(
            (p, i) =>
              (titik.length <= 10 || i === aktif) && (
                <i
                  key={p.tanggal}
                  className={`titik ${i === aktif ? 'aktif' : ''}`}
                  style={{ left: `${x(i)}%`, top: `${y(p.beban)}%` }}
                />
              ),
          )}
        </div>
      </div>
      {titik.length > 1 ? (
        <p className="ujung-sumbu redup kecil" aria-hidden>
          <span>{formatTanggalPendek(titik[0].tanggal)}</span>
          <span>{formatTanggalPendek(titik.at(-1)!.tanggal)}</span>
        </p>
      ) : (
        <p className="redup kecil">Garisnya terbentuk mulai sesi kedua.</p>
      )}
      <details>
        <summary>Lihat semua angka</summary>
        <dl className="rincian">
          {titik.toReversed().map((p) => (
            <div key={p.tanggal}>
              <dt>{formatTanggalPendek(p.tanggal)}</dt>
              <dd>
                {formatKg(p.beban)} <span className="redup">× {p.repetisi}</span>
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  )
}
