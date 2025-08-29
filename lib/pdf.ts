import { runOcrOnImageDataUrl } from "@/lib/ocr"

let pdfjsLib: any | null = null
async function getPdfJs() {
  if (pdfjsLib) return pdfjsLib
  const mod = await import("pdfjs-dist/build/pdf")
  ;(mod as any).GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js"
  pdfjsLib = mod
  return mod
}

type PageText = { page: number; text: string }

export async function processPdf(file: File): Promise<PageText[]> {
  const arrayBuffer = await file.arrayBuffer()
  const pdfjs = await getPdfJs()
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise

  const results: PageText[] = []

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)

    // Try native text extraction first
    const textContent = await page.getTextContent().catch(() => null)
    const extractedText =
      textContent?.items
        ?.map((it: any) => it.str)
        .join(" ")
        .trim() || ""

    if (extractedText && extractedText.length > 30) {
      results.push({ page: p, text: normalizeWhitespace(extractedText) })
      continue
    }

    // Fallback: render and OCR
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      results.push({ page: p, text: "" })
      continue
    }
    canvas.width = viewport.width
    canvas.height = viewport.height
    const renderContext = { canvasContext: ctx, viewport }
    await page.render(renderContext).promise
    const dataUrl = canvas.toDataURL("image/png")
    const ocrText = await runOcrOnImageDataUrl(dataUrl)
    results.push({ page: p, text: normalizeWhitespace(ocrText) })
  }

  return results
}

function normalizeWhitespace(s: string) {
  return s.replace(/\s+/g, " ").trim()
}
