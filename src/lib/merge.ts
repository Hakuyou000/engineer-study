import type { Attempt, Card, DrillAttempt } from './types'

/**
 * バックアップの履歴を、今の履歴に合わせ込む(今の履歴は消さない)。
 * - 解答の記録と計算ドリルの記録: 今にないものだけ足す。同じ問題(種類)で同じ時刻のものは同じ記録とみなす。
 *   同じファイルを 2 回インポートしても、記録は増えない。
 * - 復習の予定(カード): 同じ問題が両方にあれば、最後に解いた時刻(last)が新しいほうを使う。同じなら今のものを残す。
 */
export interface MergeResult {
  /** 足す解答の記録(id は外す。DB が新しく振る) */
  attempts: Attempt[]
  /** 書き込むカード(新しいもの、または置き換えるもの) */
  cards: Card[]
  /** 足す計算ドリルの記録(id は外す。DB が新しく振る) */
  drills: DrillAttempt[]
}

const attemptKey = (a: Attempt) => `${a.questionId}\u0000${a.ts}`
const drillKey = (d: DrillAttempt) => `${d.type}\u0000${d.ts}`

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isAttempt = (v: unknown): v is Attempt =>
  isObj(v) && typeof v.questionId === 'string' && typeof v.ts === 'number' && Array.isArray(v.chosen) && typeof v.correct === 'boolean'
const isCard = (v: unknown): v is Card =>
  isObj(v) && typeof v.questionId === 'string' && typeof v.last === 'number' && typeof v.due === 'number'
const isDrill = (v: unknown): v is DrillAttempt =>
  isObj(v) && typeof v.type === 'string' && typeof v.ts === 'number' && typeof v.correct === 'boolean'

/**
 * id を外す。id: undefined を残すと、IndexedDB の自動の番号が振られず、add が失敗する
 * (「key path yielded a value that is not a valid key」)。プロパティごと消す。
 */
function withoutId<T extends { id?: number }>(x: T): T {
  const y = { ...x }
  delete y.id
  return y
}

export function mergeHistory(
  current: { attempts: Attempt[]; cards: Card[]; drills: DrillAttempt[] },
  incoming: { attempts: unknown[]; cards: unknown[]; drills: unknown[] },
): MergeResult {
  const seenA = new Set(current.attempts.map(attemptKey))
  const attempts: Attempt[] = []
  for (const a of incoming.attempts) {
    if (!isAttempt(a)) continue
    const k = attemptKey(a)
    if (seenA.has(k)) continue
    seenA.add(k)
    attempts.push(withoutId(a))
  }

  const seenD = new Set(current.drills.map(drillKey))
  const drills: DrillAttempt[] = []
  for (const d of incoming.drills) {
    if (!isDrill(d)) continue
    const k = drillKey(d)
    if (seenD.has(k)) continue
    seenD.add(k)
    drills.push(withoutId(d))
  }

  const best = new Map(current.cards.map((c) => [c.questionId, c]))
  const changed = new Map<string, Card>()
  for (const c of incoming.cards) {
    if (!isCard(c)) continue
    const now = best.get(c.questionId)
    if (now && now.last >= c.last) continue
    best.set(c.questionId, c)
    changed.set(c.questionId, c)
  }

  return { attempts, cards: [...changed.values()], drills }
}
