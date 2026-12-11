import type { Attempt } from './types'

/** 要復習の判定に使う、直近の解答の回数。この中に 1 回でも間違いがあれば要復習 */
export const WEAK_RECENT = 2

export interface QuestionRecord {
  n: number
  ok: number
  lastCorrect: boolean
  lastTs: number
  /** 直近 WEAK_RECENT 回の正誤。新しいものが後ろ */
  recent: { ts: number; correct: boolean }[]
}

export function recordsByQuestion(attempts: readonly Attempt[]): Map<string, QuestionRecord> {
  const out = new Map<string, QuestionRecord>()
  for (const a of attempts) {
    const r = out.get(a.questionId) ?? { n: 0, ok: 0, lastCorrect: false, lastTs: -Infinity, recent: [] }
    r.n += 1
    if (a.correct) r.ok += 1
    if (a.ts >= r.lastTs) {
      r.lastTs = a.ts
      r.lastCorrect = a.correct
    }
    // 直近の数回だけを、時刻の順に残す(履歴が時刻の順に並んでいなくてもよいように)
    r.recent.push({ ts: a.ts, correct: a.correct })
    r.recent.sort((x, y) => x.ts - y.ts)
    if (r.recent.length > WEAK_RECENT) r.recent.shift()
    out.set(a.questionId, r)
  }
  return out
}

/**
 * 直近 WEAK_RECENT 回(2 回)のうちに間違いがある問題。
 * 通算の正答率では判定しない(昔の間違いが残って、いつまでも要復習から抜けられないため)。
 * 間違えた後は、2 回続けて正解すると要復習から外れる。
 */
export function isWeak(r: QuestionRecord | undefined): boolean {
  if (!r) return false
  return r.recent.some((x) => !x.correct)
}

const recentAccuracy = (r: QuestionRecord) => r.recent.filter((x) => x.correct).length / r.recent.length

/** 弱点の問題を、直近で間違えたもの → 直近の正答率の低いもの → 最近解いたものの順に並べる。 */
export function weakQuestions<T extends { id: string }>(pool: readonly T[], attempts: readonly Attempt[]): T[] {
  const recs = recordsByQuestion(attempts)
  return pool
    .filter((q) => isWeak(recs.get(q.id)))
    .sort((a, b) => {
      const ra = recs.get(a.id)!
      const rb = recs.get(b.id)!
      return (
        Number(ra.lastCorrect) - Number(rb.lastCorrect) ||
        recentAccuracy(ra) - recentAccuracy(rb) ||
        rb.lastTs - ra.lastTs
      )
    })
}
