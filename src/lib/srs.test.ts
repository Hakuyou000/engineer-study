import { describe, expect, it } from 'vitest'
import { buildStudySession, dayStartAfter, isCorrect, review } from './srs'
import type { Card, Question } from './types'

const q = (id: string, answer = ['A']): Question => ({
  id,
  code: id,
  exam: 'X',
  domain: '1.0',
  domainTitle: '',
  section: 's',
  number: 1,
  stem: '',
  choices: [],
  answer,
  explanation: '',
})

describe('review', () => {
  it('正答が続くと 1 日 → 3 日 → 間隔×ease に伸びる。期限は学習日の始まり(午前 4 時)にそろえる', () => {
    const t0 = new Date(2026, 0, 10, 12, 0).getTime()
    let c = review(undefined, 'q', 'good', t0)
    expect(c.intervalDays).toBe(1)
    expect(c.due).toBe(new Date(2026, 0, 11, 4, 0).getTime())
    c = review(c, 'q', 'good', c.due)
    expect(c.intervalDays).toBe(3)
    c = review(c, 'q', 'good', c.due)
    expect(c.intervalDays).toBe(8) // round(3 × 2.5)
    expect(c.due).toBe(new Date(2026, 0, 11 + 3 + 8, 4, 0).getTime())
  })

  it('夜遅くに解いた問題も、翌朝には復習待ちになる', () => {
    const night = new Date(2026, 0, 10, 22, 30).getTime()
    const c = review(undefined, 'q', 'good', night)
    expect(c.due).toBe(new Date(2026, 0, 11, 4, 0).getTime())
    expect(c.due).toBeLessThan(new Date(2026, 0, 11, 7, 0).getTime())
  })

  it('午前 4 時より前は、前の日の続きとして扱う', () => {
    const lateNight = new Date(2026, 0, 11, 2, 0).getTime()
    expect(dayStartAfter(lateNight, 1)).toBe(new Date(2026, 0, 11, 4, 0).getTime())
    expect(dayStartAfter(new Date(2026, 0, 11, 5, 0).getTime(), 1)).toBe(new Date(2026, 0, 12, 4, 0).getTime())
  })

  it('初めて解いた問題の「自信なし」は、10 分後にもう一度出す', () => {
    const c = review(undefined, 'q', 'hard', 1000)
    expect(c).toMatchObject({ reps: 0, lapses: 0, intervalDays: 0, due: 1000 + 600_000 })
    expect(c.due).toBeLessThan(review(undefined, 'q', 'good', 1000).due)
    // その後に正答すれば、通常どおり 1 日後
    expect(review(c, 'q', 'good', c.due).intervalDays).toBe(1)
  })

  it('期限より前の正答では、間隔を伸ばさない', () => {
    const t0 = new Date(2026, 0, 10, 12, 0).getTime()
    const c = review(review(undefined, 'q', 'good', t0), 'q', 'good', new Date(2026, 0, 11, 12, 0).getTime())
    expect(c.intervalDays).toBe(3)
    const early = review(c, 'q', 'good', new Date(2026, 0, 12, 12, 0).getTime())
    expect(early).toMatchObject({ intervalDays: 3, reps: c.reps, due: c.due })
    const earlyHard = review(c, 'q', 'hard', new Date(2026, 0, 12, 12, 0).getTime())
    expect(earlyHard.due).toBe(c.due)
    expect(earlyHard.ease).toBeLessThan(c.ease)
    // 期限前でも、誤答はやり直しにする
    expect(review(c, 'q', 'again', new Date(2026, 0, 12, 12, 0).getTime()).reps).toBe(0)
  })

  it('誤答で 10 分後に戻し、ease を下げる(下限 1.3)', () => {
    let c = review(undefined, 'q', 'good', 0)
    c = review(c, 'q', 'again', 1000)
    expect(c).toMatchObject({ reps: 0, lapses: 1, intervalDays: 0, due: 1000 + 600_000 })
    expect(c.ease).toBeCloseTo(2.3)
    for (let i = 0; i < 20; i++) c = review(c, 'q', 'again', 0)
    expect(c.ease).toBe(1.3)
  })

  it('hard は good より間隔が短い', () => {
    const first = review(undefined, 'q', 'good', 0)
    const base = review(first, 'q', 'good', first.due)
    expect(review(base, 'q', 'hard', base.due).intervalDays).toBeLessThan(review(base, 'q', 'good', base.due).intervalDays)
  })

  it('元のカードを書き換えない', () => {
    const c = review(undefined, 'q', 'good', 0)
    const copy = { ...c }
    review(c, 'q', 'again', 5)
    expect(c).toEqual(copy)
  })
})

describe('buildStudySession', () => {
  const pool = ['a', 'b', 'c', 'd'].map((id) => q(id))
  const card = (questionId: string, due: number): Card => ({
    questionId,
    ease: 2.5,
    intervalDays: 1,
    reps: 1,
    lapses: 0,
    due,
    last: 0,
  })

  it('期限切れを古い順に先頭へ、次に未出題。期限前は出さない', () => {
    const cards = new Map([
      ['a', card('a', 50)],
      ['b', card('b', 10)],
      ['c', card('c', 999)],
    ])
    expect(buildStudySession(pool, cards, 100, 10).map((x) => x.id)).toEqual(['b', 'a', 'd'])
  })

  it('size で打ち切る', () => {
    expect(buildStudySession(pool, new Map(), 0, 2)).toHaveLength(2)
  })
})

describe('isCorrect', () => {
  it('複数選択は過不足なく一致したときだけ正解', () => {
    const multi = q('m', ['A', 'C'])
    expect(isCorrect(multi, ['C', 'A'])).toBe(true)
    expect(isCorrect(multi, ['A'])).toBe(false)
    expect(isCorrect(multi, ['A', 'B', 'C'])).toBe(false)
  })
})
