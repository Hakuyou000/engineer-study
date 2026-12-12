import { describe, expect, it } from 'vitest'
import { mergeHistory } from './merge'
import type { Attempt, Card, DrillAttempt } from './types'

const at = (questionId: string, ts: number, id?: number): Attempt => ({
  id,
  questionId,
  ts,
  chosen: ['A'],
  correct: true,
  ms: 1000,
  mode: 'study',
})
const card = (questionId: string, last: number): Card => ({
  questionId,
  ease: 2.5,
  intervalDays: 1,
  reps: 1,
  lapses: 0,
  due: last + 86_400_000,
  last,
})
const dr = (type: string, ts: number, id?: number): DrillAttempt => ({ id, type, ts, correct: true, ms: 500 })

describe('mergeHistory', () => {
  it('今の履歴にない記録だけを足し、id は外す', () => {
    const r = mergeHistory(
      { attempts: [at('q1', 1, 1)], cards: [], drills: [dr('bin', 1, 1)] },
      { attempts: [at('q1', 1, 9), at('q1', 2, 10), at('q2', 1, 11)], cards: [], drills: [dr('bin', 1, 5), dr('bin', 2, 6)] },
    )
    expect(r.attempts.map((a) => [a.questionId, a.ts])).toEqual([
      ['q1', 2],
      ['q2', 1],
    ])
    expect(r.attempts.every((a) => !('id' in a))).toBe(true)
    expect(r.drills.map((d) => d.ts)).toEqual([2])
    expect(r.drills.every((d) => !('id' in d))).toBe(true)
  })

  it('同じファイルを 2 回入れても増えない(ファイルの中の重複も 1 つにする)', () => {
    const r = mergeHistory(
      { attempts: [], cards: [], drills: [] },
      { attempts: [at('q1', 1), at('q1', 1)], cards: [], drills: [dr('bin', 1), dr('bin', 1)] },
    )
    expect(r.attempts).toHaveLength(1)
    expect(r.drills).toHaveLength(1)
  })

  it('カードは最後に解いた時刻が新しいほうを使う', () => {
    const r = mergeHistory(
      { attempts: [], cards: [card('q1', 100), card('q2', 100), card('q3', 100)], drills: [] },
      { attempts: [], cards: [card('q1', 50), card('q2', 200), card('q3', 100), card('q4', 10)], drills: [] },
    )
    expect(r.cards.map((c) => [c.questionId, c.last])).toEqual([
      ['q2', 200],
      ['q4', 10],
    ])
  })

  it('形の違う記録は飛ばす', () => {
    const r = mergeHistory(
      { attempts: [], cards: [], drills: [] },
      { attempts: [null, { questionId: 1 }, at('q1', 1)], cards: [{}, card('q1', 1)], drills: ['x', dr('bin', 1)] },
    )
    expect(r.attempts).toHaveLength(1)
    expect(r.cards).toHaveLength(1)
    expect(r.drills).toHaveLength(1)
  })
})
