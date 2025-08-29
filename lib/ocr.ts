import Tesseract from "tesseract.js"

export async function runOcrOnImageDataUrl(dataUrl: string): Promise<string> {
  const res = await Tesseract.recognize(dataUrl, "eng", {
    workerPath: "https://unpkg.com/tesseract.js@5.0.5/dist/worker.min.js",
    langPath: "https://tessdata.projectnaptha.com/4.0.0",
    corePath: "https://unpkg.com/tesseract.js-core@5.0.5/tesseract-core.wasm.js",
  })
  return res.data.text || ""
}
