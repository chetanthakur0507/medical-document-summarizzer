"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { UploadArea } from "@/components/upload-area"
import { SummaryPanel } from "@/components/summary-panel"
import { DownloadButtons } from "@/components/download-buttons"
import { processPdf } from "@/lib/pdf"
import { generateSummaries } from "@/lib/summarize"
import demoQA from "@/data/demo-qa.json"
import { InfoCircledIcon } from "@radix-ui/react-icons"

type PageText = { page: number; text: string }
type SummaryItem = { text: string; source: { page: number } }

export default function HomePage() {
  const [pages, setPages] = useState<PageText[] | null>(null)
  const [extracting, setExtracting] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [patientSummary, setPatientSummary] = useState<SummaryItem[] | null>(null)
  const [clinicianSummary, setClinicianSummary] = useState<SummaryItem[] | null>(null)
  const [sideBySide, setSideBySide] = useState(true)
  const [useDemo, setUseDemo] = useState(false)
  const fileRef = useRef<File | null>(null)

  const onFilesSelected = useCallback(async (file: File) => {
    fileRef.current = file
    setExtracting(true)
    setPatientSummary(null)
    setClinicianSummary(null)
    try {
      const result = await processPdf(file)
      setPages(result)
    } catch (e) {
      console.error("[v0] PDF processing error:", e)
      alert("Failed to process the PDF. Please try another file.")
      setPages(null)
    } finally {
      setExtracting(false)
    }
  }, [])

  const canGenerate = useMemo(() => {
    if (useDemo) return true
    return !!pages && pages.length > 0
  }, [pages, useDemo])

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return
    setGenerating(true)
    try {
      const textByPage: PageText[] = useDemo ? demoQA.sampleDocument : (pages as PageText[])

      const { patient, clinician } = await generateSummaries(textByPage, demoQA as any)
      setPatientSummary(patient)
      setClinicianSummary(clinician)
    } catch (e) {
      console.error("[v0] Summarization error:", e)
      alert("Failed to generate summary. Try a smaller document or refresh.")
    } finally {
      setGenerating(false)
    }
  }, [canGenerate, pages, useDemo])

  return (
    <main className="mx-auto max-w-6xl p-6">
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold text-balance">Medical Document Summarizer</h1>
        <p className="text-muted-foreground mt-1 text-pretty">
          Upload a medical PDF to generate Patient-Friendly and Clinician-Focused summaries with source references.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>1) Upload Medical PDF</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <UploadArea onFileSelected={onFilesSelected} disabled={extracting} />
            {extracting && (
              <p className="text-sm text-muted-foreground">
                Extracting text (OCR for scanned pages may take longer)...
              </p>
            )}
            {pages && !extracting && (
              <p className="text-sm text-muted-foreground">
                Extracted {pages.length} page{pages.length === 1 ? "" : "s"} successfully.
              </p>
            )}
            <div className="flex items-center gap-2">
              <Switch id="demo" checked={useDemo} onCheckedChange={setUseDemo} />
              <Label htmlFor="demo">Use demo dataset (no upload needed)</Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2) Options</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="view">Side-by-side view</Label>
              <Switch id="view" checked={sideBySide} onCheckedChange={setSideBySide} />
            </div>
            <Button onClick={handleGenerate} disabled={!canGenerate || extracting || generating}>
              {generating ? "Generating..." : "Generate Summaries"}
            </Button>
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <InfoCircledIcon className="mt-0.5 h-4 w-4" />
              <p>
                No external LLM APIs are used. Summaries are generated locally using extractive ranking and rule-based
                rewriting tuned with a demo medical Q&A dataset.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-6">
        <Tabs defaultValue={sideBySide ? "both" : "patient"} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="patient">Patient-Friendly</TabsTrigger>
            <TabsTrigger value="clinician">Clinician-Focused</TabsTrigger>
            <TabsTrigger value="both" disabled={!sideBySide}>
              Side-by-Side
            </TabsTrigger>
          </TabsList>
          <TabsContent value="patient" className="mt-4">
            <SummaryPanel
              title="Patient-Friendly Summary"
              disclaimer
              data={patientSummary}
              otherView={clinicianSummary ? "Clinician-Focused" : undefined}
            />
          </TabsContent>
          <TabsContent value="clinician" className="mt-4">
            <SummaryPanel
              title="Clinician-Focused Summary"
              disclaimer
              data={clinicianSummary}
              otherView={patientSummary ? "Patient-Friendly" : undefined}
            />
          </TabsContent>
          <TabsContent value="both" className="mt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <SummaryPanel title="Patient-Friendly" disclaimer data={patientSummary} />
              <SummaryPanel title="Clinician-Focused" disclaimer data={clinicianSummary} />
            </div>
          </TabsContent>
        </Tabs>
      </section>

      <section className="mt-6">
        <DownloadButtons
          patient={patientSummary}
          clinician={clinicianSummary}
          fileNameBase={fileRef.current?.name?.replace(/\.pdf$/i, "") || "medical-summary"}
        />
      </section>
    </main>
  )
}
