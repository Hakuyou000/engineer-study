import { useEffect, useEffectEvent } from 'react'
import type { Question } from '../lib/types'

interface Options {
  q: Question
  chosen: string[]
  onChange: (chosen: string[]) => void
  /** Enter を押したとき。なければ Enter は扱わない */
  onEnter?: () => void
  /** 左右の矢印キー。なければ扱わない */
  onPrev?: () => void
  onNext?: () => void
  /** false の間は選択を受け付けない(解答した後など) */
  selectable: boolean
}

/** 選択肢の記号(A〜H)を、押されたキーから求める。1〜8 は上から何番目か、a〜h は記号そのもの */
export function keyToChoice(q: Question, key: string): string | null {
  if (q.kind === 'input') return null
  if (/^[1-8]$/.test(key)) return q.choices[Number(key) - 1]?.key ?? null
  const upper = key.toUpperCase()
  if (/^[A-H]$/.test(upper)) return q.choices.find((c) => c.key === upper)?.key ?? null
  return null
}

/** 選んだ記号を、今の選択に反映する。複数選択の問題では付け外しする */
export function toggleChoice(q: Question, chosen: readonly string[], key: string): string[] {
  if (q.answer.length <= 1) return [key]
  return chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key].sort()
}

/**
 * 入力欄の中で、左右の矢印キーを問題の移動に使ってよいか。
 * 文字の先頭で ←、末尾で → を押したときだけ(文字の中では、カーソルを動かすのに使う)。
 */
export function arrowLeavesInput(key: string, el: { value: string; selectionStart: number | null; selectionEnd: number | null }): boolean {
  const { value, selectionStart: s, selectionEnd: e } = el
  if (s === null || e === null || s !== e) return false
  if (key === 'ArrowLeft') return s === 0
  if (key === 'ArrowRight') return s === value.length
  return false
}

/**
 * 問題をキーボードで解く。数字キーか記号のキーで選択肢を選び、Enter で解答や次へ進む。
 * 文字の入力欄にいるときは、入力の邪魔をしないように何もしない。
 * ただし、答えの入力欄の文字の先頭で ←、末尾で → を押したときは、前後の問題に移る(模擬試験)。
 */
export function useChoiceKeys({ q, chosen, onChange, onEnter, onPrev, onNext, selectable }: Options) {
  const handle = useEffectEvent((e: KeyboardEvent) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
    const t = e.target as HTMLElement | null
    if (t instanceof HTMLInputElement && t.classList.contains('answer-input') && arrowLeavesInput(e.key, t)) {
      const go = e.key === 'ArrowLeft' ? onPrev : onNext
      if (go) {
        e.preventDefault()
        go()
      }
      return
    }
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
    if (e.key === 'Enter') {
      if (!onEnter) return
      // 選択肢以外のボタン(次へ など)や、テキストの開閉にいるときは、その動作に任せる
      const isButton = t?.tagName === 'BUTTON' || t?.getAttribute('role') === 'button'
      if ((isButton && !t?.classList.contains('choice')) || t?.tagName === 'SUMMARY') return
      e.preventDefault()
      onEnter()
      return
    }
    if (e.key === 'ArrowLeft' && onPrev) return onPrev()
    if (e.key === 'ArrowRight' && onNext) return onNext()
    if (!selectable) return
    const key = keyToChoice(q, e.key)
    if (key === null) return
    e.preventDefault()
    onChange(toggleChoice(q, chosen, key))
  })
  useEffect(() => {
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [])
}
