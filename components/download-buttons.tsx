"use client"

import { Button } from "@/components/ui/button"
import { jsPDF } from "jspdf"

type SummaryItem = { text: string; source: { page: number } }

export function DownloadButtons({
  patient,
  clinician,
  fileNameBase,
}: {
  patient: SummaryItem[] | null
  clinician: SummaryItem[] | null
  fileNameBase: string
}) {
  const downloadTxt = (name: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const downloadPdf = (name: string, title: string, items: SummaryItem[] | null | undefined) => {
    const doc = new jsPDF({ unit: "pt", format: "a4" })
    let y = 40
    doc.setFontSize(14)
    doc.text(title, 40, y)
    y += 20
    doc.setFontSize(11)
    const lines = toLines(items)
    lines.forEach((line) => {
      const split = doc.splitTextToSize(line, 515)
      if (y + split.length * 14 > 812) {
        doc.addPage()
        y = 40
      }
      doc.text(split, 40, y)
      y += split.length * 14 + 8
    })
    const disclaimer =
      "Disclaimer: This is AI-generated content. Consult a healthcare professional before making any medical decisions."
    const discSplit = doc.splitTextToSize(disclaimer, 515)
    if (y + discSplit.length * 14 > 812) {
      doc.addPage()
      y = 40
    }
    doc.setFontSize(10)
    doc.text(discSplit, 40, y)
    doc.save(name)
  }

  const patientText = toText("Patient-Friendly Summary", patient)
  const clinicianText = toText("Clinician-Focused Summary", clinician)
  const bothText = [patientText, "", clinicianText].join("\n")

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        onClick={() => downloadTxt(`${fileNameBase}-patient.txt`, patientText)}
        disabled={!patient?.length}
      >
        Download Patient (.txt)
      </Button>
      <Button
        variant="secondary"
        onClick={() => downloadTxt(`${fileNameBase}-clinician.txt`, clinicianText)}
        disabled={!clinician?.length}
      >
        Download Clinician (.txt)
      </Button>
      <Button
        variant="default"
        onClick={() => downloadTxt(`${fileNameBase}-both.txt`, bothText)}
        disabled={!patient?.length && !clinician?.length}
      >
        Download Both (.txt)
      </Button>
      <Button
        variant="outline"
        onClick={() => downloadPdf(`${fileNameBase}-patient.pdf`, "Patient-Friendly Summary", patient)}
        disabled={!patient?.length}
      >
        PDF Patient
      </Button>
      <Button
        variant="outline"
        onClick={() => downloadPdf(`${fileNameBase}-clinician.pdf`, "Clinician-Focused Summary", clinician)}
        disabled={!clinician?.length}
      >
        PDF Clinician
      </Button>
    </div>
  )
}

function toText(title: string, items: SummaryItem[] | null | undefined) {
  if (!items || items.length === 0) return `${title}\n(No content)\n`
  const lines = items.map((s, i) => `${i + 1}. ${s.text} [p.${s.source.page}]`)
  const disclaimer =
    "\nDisclaimer: This is AI-generated content. Consult a healthcare professional before making any medical decisions."
  return `${title}\n\n${lines.join("\n")}${disclaimer}\n`
}

function toLines(items: SummaryItem[] | null | undefined) {
  if (!items || items.length === 0) return ["(No content)"]
  return items.map((s, i) => `${i + 1}. ${s.text} [p.${s.source.page}]`)
}
