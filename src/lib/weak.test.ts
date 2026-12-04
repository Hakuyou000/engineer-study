import { describe, expect, it } from 'vitest'
import type { Attempt, Question } from './types'
import { weakQuestions } from './weak'

const q = (id: string): Question => ({
  id,
  code: id,
  exam: 'X',
  domain: '1',
  domainTitle: '',
  section: 's',
  number: 1,
  stem: '',
  choices: [],
  answer: ['A'],
  explanation: '',
})
const at = (questionId: string, correct: boolean, ts: number): Attempt => ({
  questionId,
  correct,
  ts,
  chosen: [],
  ms: 0,
  mode: 'study',
})

describe('weakQuestions', () => {
  const pool = ['a', 'b', 'c', 'd', 'e'].map(q)

  it('直近 2 回のうちに間違いがある問題を選ぶ', () => {
    const attempts = [
      at('a', true, 1), // 一度正解だけ → 弱点ではない
      at('b', false, 2), // 直近不正解
      at('b', false, 1),
      at('c', false, 1),
      at('c', true, 5), // 直近は正解だが、その前が不正解
      at('d', false, 1),
      at('d', false, 2),
      at('d', true, 3),
      at('d', true, 4), // 2 回間違えても、続けて 2 回正解すれば外れる
      at('e', true, 1),
      at('e', false, 9), // 直近不正解。直近の正答率 50% なので 0% の b より後
    ]
    expect(weakQuestions(pool, attempts).map((x) => x.id)).toEqual(['b', 'e', 'c'])
  })

  it('履歴が時刻の順に並んでいなくても、直近の 2 回で判定する', () => {
    const attempts = [at('a', true, 5), at('a', true, 4), at('a', false, 1)]
    expect(weakQuestions(pool, attempts)).toEqual([])
  })

  it('未解答の問題は含めない', () => {
    expect(weakQuestions(pool, [])).toEqual([])
  })
})
