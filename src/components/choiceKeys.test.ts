import { describe, expect, it } from 'vitest'
import type { Question } from '../lib/types'
import { arrowLeavesInput, keyToChoice, toggleChoice } from './useChoiceKeys'

const q = (answer: string[], kind?: 'input') =>
  ({
    id: 'x',
    kind,
    choices: kind ? [] : ['A', 'B', 'C', 'D'].map((key) => ({ key, text: key })),
    answer,
  }) as unknown as Question

describe('keyToChoice', () => {
  it('数字は上から何番目か、文字は記号そのもの', () => {
    expect(keyToChoice(q(['A']), '2')).toBe('B')
    expect(keyToChoice(q(['A']), 'c')).toBe('C')
    expect(keyToChoice(q(['A']), 'D')).toBe('D')
  })
  it('ない選択肢と入力問題は null', () => {
    expect(keyToChoice(q(['A']), '5')).toBeNull()
    expect(keyToChoice(q(['A']), 'e')).toBeNull()
    expect(keyToChoice(q(['A']), 'x')).toBeNull()
    expect(keyToChoice(q(['ls'], 'input'), '1')).toBeNull()
  })
})

describe('toggleChoice', () => {
  it('単一選択は置き換える', () => {
    expect(toggleChoice(q(['A']), ['B'], 'C')).toEqual(['C'])
  })
  it('複数選択は付け外しして並べる', () => {
    expect(toggleChoice(q(['A', 'C']), ['C'], 'A')).toEqual(['A', 'C'])
    expect(toggleChoice(q(['A', 'C']), ['A', 'C'], 'A')).toEqual(['C'])
  })
})

describe('arrowLeavesInput', () => {
  const el = (value: string, s: number, e = s) => ({ value, selectionStart: s, selectionEnd: e })
  it('空の入力欄では、左右どちらも問題を移る', () => {
    expect(arrowLeavesInput('ArrowLeft', el('', 0))).toBe(true)
    expect(arrowLeavesInput('ArrowRight', el('', 0))).toBe(true)
  })
  it('文字の先頭で ←、末尾で → だけ移る。文字の中ではカーソルを動かす', () => {
    expect(arrowLeavesInput('ArrowLeft', el('ls', 0))).toBe(true)
    expect(arrowLeavesInput('ArrowRight', el('ls', 2))).toBe(true)
    expect(arrowLeavesInput('ArrowLeft', el('ls', 1))).toBe(false)
    expect(arrowLeavesInput('ArrowRight', el('ls', 1))).toBe(false)
    expect(arrowLeavesInput('ArrowRight', el('ls', 0))).toBe(false)
  })
  it('文字を選んでいるときと、ほかのキーでは移らない', () => {
    expect(arrowLeavesInput('ArrowRight', el('ls', 0, 2))).toBe(false)
    expect(arrowLeavesInput('Enter', el('', 0))).toBe(false)
  })
})
