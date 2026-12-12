import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportSettings, importSettings, loadDrillKinds, saveDrillKinds } from './settings'

function fakeStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  }
}

describe('settings', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()))

  it('sre-drill: の設定だけを書き出し、途中の演習と模擬試験は入れない', () => {
    localStorage.setItem('sre-drill:theme', 'dark')
    localStorage.setItem('sre-drill:scope:*', '["a"]')
    localStorage.setItem('sre-drill:resume', '{}')
    localStorage.setItem('sre-drill:exam', '{}')
    localStorage.setItem('other', 'x')
    expect(exportSettings()).toEqual({ 'sre-drill:theme': 'dark', 'sre-drill:scope:*': '["a"]' })
  })

  it('戻すときも、知らないキーと文字列でない値は無視する', () => {
    const n = importSettings({ 'sre-drill:theme': 'light', 'sre-drill:exam': '{}', other: 'x', 'sre-drill:shuffle': 1 })
    expect(n).toBe(1)
    expect(localStorage.getItem('sre-drill:theme')).toBe('light')
    expect(localStorage.getItem('sre-drill:exam')).toBeNull()
    expect(localStorage.getItem('other')).toBeNull()
    expect(importSettings(null)).toBe(0)
    expect(importSettings(['x'])).toBe(0)
  })

  it('上書きしない指定では、この端末にない設定だけを戻す', () => {
    localStorage.setItem('sre-drill:theme', 'dark')
    const n = importSettings({ 'sre-drill:theme': 'light', 'sre-drill:shuffle': '1' }, localStorage, { overwrite: false })
    expect(n).toBe(1)
    expect(localStorage.getItem('sre-drill:theme')).toBe('dark')
    expect(localStorage.getItem('sre-drill:shuffle')).toBe('1')
  })

  it('計算ドリルの種類を試験ごとに覚え、今ない種類は外す', () => {
    expect(loadDrillKinds('FE', ['a', 'b'])).toEqual(['a', 'b'])
    saveDrillKinds('FE', ['b', 'gone'])
    expect(loadDrillKinds('FE', ['a', 'b'])).toEqual(['b'])
    expect(loadDrillKinds(null, ['a', 'b'])).toEqual(['a', 'b'])
  })
})
