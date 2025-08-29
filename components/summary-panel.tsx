"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

type SummaryItem = { text: string; source: { page: number } }

export function SummaryPanel({
  title,
  data,
  disclaimer,
  otherView,
}: {
  title: string
  data: SummaryItem[] | null
  disclaimer?: boolean
  otherView?: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-pretty">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!data && <p className="text-sm text-muted-foreground">No summary yet. Click "Generate Summaries".</p>}
        {data && data.length === 0 && <p className="text-sm">No salient content detected.</p>}
        {data && data.length > 0 && (
          <div className="space-y-3">
            {data.map((s, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-sm leading-relaxed text-pretty">{s.text}</span>
                <Badge variant="secondary" className="ml-auto shrink-0" aria-label={`Source page ${s.source.page}`}>
                  p.{s.source.page}
                </Badge>
              </div>
            ))}
          </div>
        )}
        {disclaimer && (
          <p className="text-xs text-muted-foreground border-t pt-3">
            This is AI-generated content. Consult a healthcare professional before making any medical decisions.
          </p>
        )}
        {otherView && (
          <p className="text-xs text-muted-foreground">Tip: Switch tabs to compare with the {otherView} view.</p>
        )}
      </CardContent>
    </Card>
  )
}
