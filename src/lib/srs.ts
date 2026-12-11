import { inputMatches } from './input'
import type { Card, Question } from './types'

export type Grade = 'again' | 'hard' | 'good'

const HOUR = 3_600_000
const MIN_EASE = 1.3
/** 1 日の切り替わりの時刻(地方時の午前 4 時)。夜遅くに解いた問題も、翌朝からは「次の日」として扱う */
export const DAY_START_HOUR = 4
/** 誤答と、初めての「自信なし」をもう一度出すまでの分 */
export const RETRY_MINUTES = 10

/**
 * now の属する学習日から days 日後の、学習日の始まり(午前 4 時)の時刻。
 * 復習の期限を時刻ではなく日付でそろえる(夜 22 時に解いても、翌朝には「1 日後」の問題が出る)。
 */
export function dayStartAfter(now: number, days: number): number {
  const d = new Date(now - DAY_START_HOUR * HOUR)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  d.setHours(DAY_START_HOUR)
  return d.getTime()
}

/**
 * SM-2 を簡略化した間隔反復。
 * - 誤答(again)は 10 分後。
 * - 正答(good)は 1 日 → 3 日 → 間隔×ease。期限は日付の切り替わり(午前 4 時)にそろえる。
 * - 自信なし(hard)は good より短い。初めて解いた問題では 10 分後にもう一度出す。
 * - 期限より前に解いて正答しても、間隔は伸ばさない(ランダムや模擬試験で先に解いた場合)。
 */
export function review(prev: Card | undefined, questionId: string, grade: Grade, now: number): Card {
  const c: Card = prev
    ? { ...prev }
    : { questionId, ease: 2.5, intervalDays: 0, reps: 0, lapses: 0, due: now, last: now }
  c.last = now

  if (grade === 'again') {
    c.reps = 0
    c.lapses += 1
    c.intervalDays = 0
    c.ease = Math.max(MIN_EASE, c.ease - 0.2)
    c.due = now + RETRY_MINUTES * 60_000
    return c
  }

  // 期限より前の正答は、予定を変えない。自信なしなら ease だけ下げる
  if (prev && prev.reps > 0 && prev.due > now) {
    if (grade === 'hard') c.ease = Math.max(MIN_EASE, c.ease - 0.15)
    return c
  }

  if (grade === 'hard') {
    c.ease = Math.max(MIN_EASE, c.ease - 0.15)
    if (c.reps === 0) {
      // 初めて(または間違えた後に初めて)正解したが自信がない。同じ日のうちにもう一度出す
      c.intervalDays = 0
      c.due = now + RETRY_MINUTES * 60_000
      return c
    }
    c.intervalDays = Math.max(1, Math.round(c.intervalDays * 1.2))
  } else {
    c.intervalDays = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.max(1, Math.round(c.intervalDays * c.ease))
  }
  c.reps += 1
  c.due = dayStartAfter(now, c.intervalDays)
  return c
}

export function shuffle<T>(xs: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 学習セッションの出題順。期限切れ(古い順)→ 未出題(ランダム)。期限前のカードは出さない。 */
export function buildStudySession<T extends { id: string }>(
  pool: readonly T[],
  cards: ReadonlyMap<string, Card>,
  now: number,
  size: number,
  rng: () => number = Math.random,
): T[] {
  const due = pool
    .filter((q) => {
      const c = cards.get(q.id)
      return c !== undefined && c.due <= now
    })
    .sort((a, b) => cards.get(a.id)!.due - cards.get(b.id)!.due)
  const unseen = shuffle(
    pool.filter((q) => !cards.has(q.id)),
    rng,
  )
  return [...due, ...unseen].slice(0, size)
}

export function isCorrect(q: Question, chosen: readonly string[]): boolean {
  if (q.kind === 'input') return inputMatches(q.answer, chosen[0] ?? '')
  return chosen.length === q.answer.length && q.answer.every((k) => chosen.includes(k))
}
