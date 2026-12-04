import { describe, expect, it } from 'vitest'
import { answeredEntries, remainingSeconds } from './exam'
import type { Question } from './types'

const q = (id: string): Question => ({
  id,
  code: id,
  exam: 'X',
  domain: '1.0',
  domainTitle: 't',
  section: 's',
  number: 1,
  stem: '',
  choices: [
    { key: 'A', text: 'a' },
    { key: 'B', text: 'b' },
  ],
  answer: ['A'],
  explanation: '',
})

describe('remainingSeconds', () => {
  it('締切までの秒を切り上げで返す', () => {
    expect(remainingSeconds(10_000, 0)).toBe(10)
    expect(remainingSeconds(10_000, 500)).toBe(10)
    expect(remainingSeconds(10_000, 1_000)).toBe(9)
  })
  it('タイマーが止まっていた間の時間も減らす(画面を消して 5 分後に戻った)', () => {
    expect(remainingSeconds(600_000, 300_000)).toBe(300)
  })
  it('締切を過ぎたら 0', () => {
    expect(remainingSeconds(1_000, 5_000)).toBe(0)
  })
})

describe('answeredEntries', () => {
  it('答えなかった問題は記録しない', () => {
    const qs = [q('a'), q('b'), q('c')]
    const answers = new Map([
      ['a', ['A']],
      ['b', []],
    ])
    const out = answeredEntries(qs, answers, 30_000)
    expect(out.map((e) => e.q.id)).toEqual(['a'])
    expect(out[0]).toMatchObject({ chosen: ['A'], ms: 10_000 })
  })
})
