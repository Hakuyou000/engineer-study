import { describe, expect, it, vi } from 'vitest'
import { isPersisted, requestPersist } from './persist'

describe('requestPersist', () => {
  it('すでに保護されていれば頼まない', async () => {
    const persist = vi.fn(async () => true)
    expect(await requestPersist({ persisted: async () => true, persist })).toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('保護されていなければ頼み、その結果を返す', async () => {
    expect(await requestPersist({ persisted: async () => false, persist: async () => true })).toBe(true)
    expect(await requestPersist({ persisted: async () => false, persist: async () => false })).toBe(false)
  })

  it('対応していないか失敗したら null', async () => {
    expect(await requestPersist(undefined)).toBeNull()
    expect(
      await requestPersist({
        persisted: async () => {
          throw new Error('x')
        },
        persist: async () => true,
      }),
    ).toBeNull()
    expect(await isPersisted(undefined)).toBeNull()
  })
})
