import type { Question } from './types'

/** 模擬試験の、1 問あたりの制限時間(秒)の既定値 */
export const EXAM_SECONDS_PER_QUESTION = 90
/** 問題演習の設定で選べる、1 問あたりの制限時間(秒) */
export const EXAM_SECONDS_CHOICES = [60, 90, 120, 180] as const

const SECONDS_KEY = 'sre-drill:exam-seconds'

/** 選んである 1 問あたりの制限時間(秒)。保存がないか、選べない値なら既定値 */
export function loadExamSeconds(): number {
  try {
    const v = Number(localStorage.getItem(SECONDS_KEY))
    if ((EXAM_SECONDS_CHOICES as readonly number[]).includes(v)) return v
  } catch {
    // 読めなければ既定値にする
  }
  return EXAM_SECONDS_PER_QUESTION
}

export function saveExamSeconds(seconds: number) {
  try {
    localStorage.setItem(SECONDS_KEY, String(seconds))
  } catch {
    // 保存できなくても、今の画面では使える
  }
}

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

/**
 * 途中の模擬試験の記録。答えを変えるたびに保存し、提出か中止で消す。
 * タブが閉じられたり再読み込みしたりしても、続きから解ける。保存するのは問題 ID と並びと答えだけ。
 */
export interface ExamSave {
  /** 出題した問題の ID と、選択肢の並び(表示上の記号 → 元の記号) */
  items: { id: string; keyMap?: Record<string, string> }[]
  /** 問題 ID → 選んだ記号(表示上の記号) */
  answers: Record<string, string[]>
  /** 始めた時刻。残り時間は、ここからの経過で数える */
  startedAt: number
  /** 制限時間(秒) */
  seconds: number
  /** 開いていた問題の位置 */
  idx: number
  /** 出題したときに選んでいた試験。null は「すべての試験」 */
  group: string | null
}

const EXAM_KEY = 'sre-drill:exam'

export function loadExamSave(): ExamSave | null {
  try {
    const s = JSON.parse(localStorage.getItem(EXAM_KEY) ?? 'null') as ExamSave | null
    if (!s || !Array.isArray(s.items) || s.items.length === 0 || typeof s.answers !== 'object' || s.answers === null) return null
    if (typeof s.startedAt !== 'number' || typeof s.seconds !== 'number') return null
    if (s.items.some((it) => typeof it?.id !== 'string')) return null
    return { ...s, idx: typeof s.idx === 'number' ? s.idx : 0, group: s.group ?? null }
  } catch {
    return null
  }
}

export function saveExamSave(s: ExamSave | null) {
  try {
    if (s === null) localStorage.removeItem(EXAM_KEY)
    else localStorage.setItem(EXAM_KEY, JSON.stringify(s))
  } catch {
    // 保存できなくても、模擬試験は続けられる
  }
}
