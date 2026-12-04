import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answeredEntries, loadExamSave, remainingSeconds, saveExamSave, type ExamSave } from './exam'
import { applyKeyMap, shuffleChoices } from './shuffle'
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

describe('ExamSave', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    })
  })
  const save: ExamSave = {
    items: [{ id: 'a', keyMap: { A: 'B', B: 'A' } }, { id: 'b' }],
    answers: { a: ['A'] },
    startedAt: 1000,
    seconds: 180,
    idx: 1,
    group: 'X',
  }
  it('保存したものを読み戻せる。消せば null', () => {
    saveExamSave(save)
    expect(loadExamSave()).toEqual(save)
    saveExamSave(null)
    expect(loadExamSave()).toBeNull()
  })
  it('壊れた記録は null', () => {
    localStorage.setItem('sre-drill:exam', '{')
    expect(loadExamSave()).toBeNull()
    localStorage.setItem('sre-drill:exam', JSON.stringify({ ...save, items: [] }))
    expect(loadExamSave()).toBeNull()
  })
})

describe('applyKeyMap', () => {
  it('shuffleChoices と同じ並びを作り直す', () => {
    const base: Question = {
      ...q('a'),
      choices: [
        { key: 'A', text: 'a' },
        { key: 'B', text: 'b' },
        { key: 'C', text: 'c' },
      ],
      answer: ['B'],
      explanation: '理由です。\n\n- A. a の説明\n- C. c の説明',
    }
    const shuffled = shuffleChoices(base, () => 0.1)
    const rebuilt = applyKeyMap(base, shuffled.keyMap)
    expect(rebuilt.choices).toEqual(shuffled.choices)
    expect(rebuilt.answer).toEqual(shuffled.answer)
    expect(rebuilt.explanation).toBe(shuffled.explanation)
  })
  it('合わない keyMap では並べ替えない', () => {
    expect(applyKeyMap(q('a'), { A: 'Z', B: 'A' })).toEqual(q('a'))
  })
})
