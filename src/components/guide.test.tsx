import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EXAM_SECONDS_CHOICES, EXAM_SECONDS_PER_QUESTION } from '../lib/exam'
import { GUIDE_STEPS } from '../lib/guide'
import { review } from '../lib/srs'
import { GuideView } from './GuideView'

const html = renderToStaticMarkup(<GuideView onOpen={() => {}} />)
// renderToStaticMarkup は文の間に印を入れないので、HTML のまま探す
const text = html

describe('使い方の画面', () => {
  it('5 つの手順を番号付きで出す', () => {
    expect(GUIDE_STEPS).toHaveLength(5)
    expect(text).toContain('1. 毎日の最初に、復習待ちだけを片付ける')
    expect(text).toContain('5. ときどき、履歴をエクスポートする')
  })

  it('読む順番は、README と各試験の 0 章と同じく、初めての範囲を読んでから解く', () => {
    expect(text).toContain('初めての範囲は読んでから解き、知っている範囲は問題から解く')
    expect(text).not.toContain('読む前に')
  })

  it('日付の切り替わりと、自信なしの再出題の時間は、実装と一致する', () => {
    expect(text).toContain('日付は午前 4 時に切り替わります')
    expect(text).toContain('10 分後にもう一度出ます')
    // 初めて解いた問題の「自信なし」は、文のとおり 10 分後に出る
    const now = Date.UTC(2026, 11, 4, 3)
    expect(review(undefined, 'q', 'hard', now).due - now).toBe(10 * 60_000)
  })

  it('模擬試験の制限時間の既定は、実装と同じ 1 問 90 秒', () => {
    expect(text).toContain('1 問 90 秒が既定')
    expect(EXAM_SECONDS_PER_QUESTION).toBe(90)
    expect(EXAM_SECONDS_CHOICES).toContain(EXAM_SECONDS_PER_QUESTION)
  })

  it('画面の名前は、実際のボタンの名前と一致する', () => {
    expect(text).toContain('「学習を始める」')
    expect(text).toContain('「自信なし(早めに再出題)」')
    expect(text).toContain('「エクスポート(JSON)」')
  })
})
