import type { Potongan } from './jago'

export class PerluKataSandi extends Error {
  constructor(public salah: boolean) {
    super(salah ? 'Kata sandi salah.' : 'File ini memakai kata sandi.')
  }
}

/** Membaca teks PDF sepenuhnya di perangkat. Pembacanya baru dimuat saat dibutuhkan. */
export async function bacaPdf(data: ArrayBuffer, kataSandi?: string): Promise<Potongan[][]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  let pekerja: Worker | undefined
  if (typeof Worker !== 'undefined') {
    const { default: Pekerja } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker')
    pekerja = new Pekerja()
  }
  const worker = pekerja && new pdfjs.PDFWorker({ port: pekerja as never })
  const tugas = pdfjs.getDocument({ data: new Uint8Array(data), password: kataSandi, worker })
  try {
    const dok = await tugas.promise
    const halaman: Potongan[][] = []
    for (let n = 1; n <= dok.numPages; n++) {
      const isi = await (await dok.getPage(n)).getTextContent()
      halaman.push(
        isi.items.flatMap((i) =>
          'str' in i ? [{ teks: i.str, x: i.transform[4], y: i.transform[5], tinggi: i.height }] : [],
        ),
      )
    }
    return halaman
  } catch (e) {
    if (e instanceof pdfjs.PasswordException) {
      throw new PerluKataSandi(e.code === pdfjs.PasswordResponses.INCORRECT_PASSWORD)
    }
    throw e
  } finally {
    await tugas.destroy().catch(() => {})
    worker?.destroy()
    pekerja?.terminate()
  }
}
