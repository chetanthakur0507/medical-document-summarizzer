"use client"

import type React from "react"
import { useCallback, useRef } from "react"
import { Button } from "@/components/ui/button"

export function UploadArea({
  onFileSelected,
  disabled,
}: {
  onFileSelected: (file: File) => void | Promise<void>
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      if (disabled) return
      const file = e.dataTransfer.files?.[0]
      if (file && file.type === "application/pdf") {
        onFileSelected(file)
      } else {
        alert("Please drop a PDF file.")
      }
    },
    [disabled, onFileSelected],
  )

  const onBrowse = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      if (file.type !== "application/pdf") {
        alert("Please select a PDF file.")
        return
      }
      onFileSelected(file)
      // reset input so selecting the same file re-triggers
      e.currentTarget.value = ""
    },
    [onFileSelected],
  )

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className="rounded-md border border-dashed p-6 text-center"
      aria-label="PDF Upload area"
    >
      <p className="text-sm mb-3">Drag & drop a PDF here</p>
      <p className="text-xs text-muted-foreground mb-4">Searchable or scanned PDFs supported</p>
      <Button onClick={onBrowse} disabled={disabled} aria-label="Browse for PDF">
        Upload PDF
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={onChange}
        aria-hidden="true"
      />
    </div>
  )
}
