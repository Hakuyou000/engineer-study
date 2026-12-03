import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyTheme, parseTheme } from './theme'

describe('画面の明るさ', () => {
  it('保存がないか、知らない値なら OS の設定に従う', () => {
    expect(parseTheme(null)).toBe('auto')
    expect(parseTheme('sepia')).toBe('auto')
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme('light')).toBe('light')
  })

  it('html の data-theme に反映し、auto なら外す', () => {
    const root = { dataset: {} as DOMStringMap }
    applyTheme('dark', root)
    expect(root.dataset.theme).toBe('dark')
    applyTheme('auto', root)
    expect(root.dataset.theme).toBeUndefined()
  })
})

describe('styles.css のダークの値', () => {
  // OS のダークと、アプリで選んだダークの 2 か所に同じ値を書いている。片方だけ直すとずれるので確かめる
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')
  const vars = (start: string) => {
    const i = css.indexOf(start)
    expect(i).toBeGreaterThanOrEqual(0)
    const block = css.slice(i + start.length, css.indexOf('}', i))
    return [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => `${k}=${v.trim()}`).sort()
  }

  it('2 か所の値が同じ', () => {
    const media = vars(":root:not([data-theme='light']) {")
    expect(media.length).toBeGreaterThan(20)
    expect(vars(":root[data-theme='dark'] {")).toEqual(media)
  })
})
