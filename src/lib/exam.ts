import type { Question } from './types'

/** 模擬試験の残り時間(秒)。締切の時刻と今の時刻の差で数える(タイマーが止まっていても正しく出す) */
export function remainingSeconds(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

/**
 * 模擬試験の結果のうち、記録するもの。答えなかった問題は記録しない
 * (時間切れで手を付けなかった問題を、間違えた問題や復習の予定に入れない)。
 */
export function answeredEntries(
  questions: readonly Question[],
  answers: ReadonlyMap<string, string[]>,
  elapsedMs: number,
): { q: Question; chosen: string[]; ms: number }[] {
  const ms = questions.length === 0 ? 0 : Math.round(elapsedMs / questions.length)
  return questions.flatMap((q) => {
    const chosen = answers.get(q.id) ?? []
    return chosen.length > 0 ? [{ q, chosen, ms }] : []
  })
}
