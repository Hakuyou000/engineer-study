import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasPickedGroup, loadGroup, saveGroup } from './groups'

describe('選んでいる試験の保存', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    })
  })

  it('何も選んでいないときと、「すべての試験」を選んだときを区別する', () => {
    expect(hasPickedGroup()).toBe(false)
    expect(loadGroup(['CCNA'])).toBeNull()
    saveGroup(null)
    expect(hasPickedGroup()).toBe(true)
    expect(loadGroup(['CCNA'])).toBeNull()
  })

  it('選んだ試験を読み戻し、今ない試験は「すべての試験」にする', () => {
    saveGroup('CCNA')
    expect(loadGroup(['CCNA'])).toBe('CCNA')
    expect(loadGroup(['FE'])).toBeNull()
  })
})
