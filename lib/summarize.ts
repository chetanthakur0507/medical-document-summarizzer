import { splitIntoSentences, tokenize, jaccard, tfidfScores, cosineSim } from "@/lib/text-utils"
import { MEDICAL_GLOSSARY } from "@/data/medical-glossary"

type PageText = { page: number; text: string }
type SummaryItem = { text: string; source: { page: number } }

type DemoQA = {
  clinicalKeywords: string[]
  patientKeywords: string[]
  sampleDocument: { page: number; text: string }[]
}

export async function generateSummaries(
  pages: PageText[],
  demoQA: DemoQA,
): Promise<{ patient: SummaryItem[]; clinician: SummaryItem[] }> {
  const perPageSentences = pages.map((pg) => ({
    page: pg.page,
    sentences: splitIntoSentences(pg.text)
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
  }))

  const all: { page: number; s: string }[] = []
  perPageSentences.forEach(({ page, sentences }) => {
    for (const s of sentences) all.push({ page, s })
  })
  if (all.length === 0) return { patient: [], clinician: [] }

  const sentenceTexts = all.map((x) => x.s)
  const tokenSets = sentenceTexts.map((s) => new Set(tokenize(s)))
  const N = sentenceTexts.length
  const edges: number[][] = Array.from({ length: N }, () => Array(N).fill(0))

  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const sim = jaccard(tokenSets[i], tokenSets[j])
      if (sim > 0) {
        edges[i][j] = sim
        edges[j][i] = sim
      }
    }
  }

  const d = 0.85
  let scores = Array(N).fill(1 / N)
  for (let iter = 0; iter < 20; iter++) {
    const newScores = Array(N).fill((1 - d) / N)
    for (let i = 0; i < N; i++) {
      let sum = 0
      for (let j = 0; j < N; j++) {
        const wji = edges[j][i]
        if (wji === 0) continue
        const out = edges[j].reduce((a, b) => a + b, 0) || 1
        sum += (scores[j] * wji) / out
      }
      newScores[i] += d * sum
    }
    scores = newScores
  }

  const patientBoost = buildKeywordBoost(demoQA.patientKeywords)
  const clinicianBoost = buildKeywordBoost(demoQA.clinicalKeywords)

  const topK = clamp(Math.round(N * 0.1), 5, 20)
  const rankedIdx = scores
    .map((v, i) => [i, v] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(topK * 2, 30))

  const tfidf = tfidfScores(sentenceTexts)

  const patientSel = selectWithStyle(rankedIdx, sentenceTexts, tfidf, {
    boost: patientBoost,
    max: topK,
  }).map((i) => ({ text: simplifyForPatient(all[i].s), source: { page: all[i].page } }))

  const clinicianSel = selectWithStyle(rankedIdx, sentenceTexts, tfidf, {
    boost: clinicianBoost,
    max: topK,
  }).map((i) => ({ text: preserveClinicalDetail(all[i].s), source: { page: all[i].page } }))

  return { patient: patientSel, clinician: clinicianSel }
}

// Helpers

function buildKeywordBoost(keywords: string[]) {
  const set = new Set(keywords.map((k) => k.toLowerCase()))
  return (s: string) => {
    const toks = tokenize(s)
    const overlap = toks.filter((t) => set.has(t)).length
    return 1 + Math.min(overlap, 5) * 0.08
  }
}

function selectWithStyle(
  ranked: readonly (readonly [number, number])[],
  sentences: string[],
  tfidf: Map<string, number>[],
  opts: { boost: (s: string) => number; max: number },
) {
  const selected: number[] = []
  const threshCos = 0.78
  for (const [idx, baseScore] of ranked) {
    const s = sentences[idx]
    const score = baseScore * opts.boost(s)
    if (s.length < 40) continue
    const tooSimilar = selected.some((j) => cosineSim(tfidf[idx], tfidf[j]) > threshCos)
    if (tooSimilar) continue
    selected.push(idx)
    if (selected.length >= opts.max) break
  }
  return selected.sort((a, b) => a - b)
}

function simplifyForPatient(s: string) {
  let out = s
  for (const [term, simple] of Object.entries(MEDICAL_GLOSSARY)) {
    const re = new RegExp(`\\b${escapeRegExp(term)}\\b`, "gi")
    out = out.replace(re, simple)
  }
  out = out.replace(/\b(\d+(\.\d+)?)\s?(mg|mmol\/L|g\/dl|mmHg|%)\b/gi, "$1")
  if (out.length > 220) {
    const parts = out.split(/[,;:–-]\s/)
    if (parts[0] && parts[0].length > 60) {
      out = parts[0] + "."
    }
  }
  out = out.replace(/\b(denies|complains of)\b/gi, (m) => (m.toLowerCase() === "denies" ? "reports no" : "reports"))
  return out
}

function preserveClinicalDetail(s: string) {
  let out = s.replace(/\s+/g, " ").trim()
  if (!/[.!?]$/.test(out)) out += "."
  return out
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n))
}
function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
