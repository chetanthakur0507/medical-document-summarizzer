export function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?![a-z])/i)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1)
}

export function jaccard(a: Set<string>, b: Set<string>) {
  const inter = new Set([...a].filter((x) => b.has(x))).size
  const union = new Set([...a, ...b]).size
  return union === 0 ? 0 : inter / union
}

export function tfidfScores(sentences: string[]) {
  const docs = sentences.map((s) => tokenize(s))
  const df = new Map<string, number>()
  for (const d of docs) {
    const uniq = new Set(d)
    for (const t of uniq) df.set(t, (df.get(t) || 0) + 1)
  }
  const N = sentences.length
  const tfidf = docs.map((d) => {
    const tf = new Map<string, number>()
    for (const t of d) tf.set(t, (tf.get(t) || 0) + 1)
    const weights = new Map<string, number>()
    for (const [t, count] of tf) {
      const idf = Math.log((N + 1) / ((df.get(t) || 0) + 1)) + 1
      weights.set(t, count * idf)
    }
    return weights
  })
  return tfidf
}

export function cosineSim(a: Map<string, number>, b: Map<string, number>) {
  let dot = 0
  let na = 0
  let nb = 0
  const keys = new Set([...a.keys(), ...b.keys()])
  for (const k of keys) {
    const va = a.get(k) || 0
    const vb = b.get(k) || 0
    dot += va * vb
    na += va * va
    nb += vb * vb
  }
  if (na === 0 || nb === 0) return 0
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}
