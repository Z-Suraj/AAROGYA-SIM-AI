const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_EXT = /\.(pdf|txt|md)$/i

export function validateReportFile(file) {
  if (!file) return { ok: false, error: 'No file selected.' }
  if (!ALLOWED_EXT.test(file.name)) {
    return { ok: false, error: 'Unsupported file type. Please upload a .pdf, .txt, or .md demonstration report.' }
  }
  if (file.size === 0) {
    return { ok: false, error: 'The selected file is empty.' }
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: 'File exceeds the 10 MB limit for local browser processing.' }
  }
  return { ok: true }
}

/**
 * Extracts text from a PDF or TXT/MD file locally in the browser.
 * Lazy-loads pdfjs-dist only when a PDF is provided.
 */
export async function processReportFile(file, { signal, onProgress } = {}) {
  const check = validateReportFile(file)
  if (!check.ok) throw new Error(check.error)

  if (signal?.aborted) throw new DOMException('Processing cancelled.', 'AbortError')

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) {
    onProgress?.(0.5)
    const text = await file.text()
    if (signal?.aborted) throw new DOMException('Processing cancelled.', 'AbortError')
    onProgress?.(1)
    const trimmed = text.trim()
    if (!trimmed) throw new Error('The uploaded text file contains no readable text.')
    return { text: trimmed, pages: [{ pageNumber: 1, text: trimmed }], pageCount: 1 }
  }

  onProgress?.(0.1)
  const [pdfjs, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])

  if (signal?.aborted) throw new DOMException('Processing cancelled.', 'AbortError')

  pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default
  const buffer = await file.arrayBuffer()
  if (signal?.aborted) throw new DOMException('Processing cancelled.', 'AbortError')

  const loadingTask = pdfjs.getDocument({ data: buffer })
  const onAbort = () => { loadingTask.destroy().catch(() => {}) }
  signal?.addEventListener('abort', onAbort, { once: true })

  let doc = null
  try {
    doc = await loadingTask.promise
    const pages = []
    for (let p = 1; p <= doc.numPages; p++) {
      if (signal?.aborted) throw new DOMException('Processing cancelled.', 'AbortError')
      const page = await doc.getPage(p)
      const content = await page.getTextContent()
      const pageText = content.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim()
      if (pageText) pages.push({ pageNumber: p, text: pageText })
      onProgress?.(0.15 + 0.85 * (p / doc.numPages))
    }

    const fullText = pages.map((p) => p.text).join('\n\n').trim()
    if (!fullText || fullText.length < 10) {
      throw new Error('No selectable text was found in this PDF (it may be a scanned image). Please paste the report text manually or select a synthetic demonstration report.')
    }
    return { text: fullText, pages, pageCount: doc.numPages }
  } finally {
    signal?.removeEventListener('abort', onAbort)
    if (doc) await doc.destroy().catch(() => {})
  }
}
