/**
 * ブラウザに、このサイトの保存領域(IndexedDB と localStorage)を消さないように頼む。
 * 頼まないと、空き容量が少ないときなどに、ブラウザが学習履歴を消すことがある。
 * 認めるかどうかはブラウザが決める(ブラウザによっては、許可を求める表示が出る)。
 * 対応していないブラウザでは null を返す。
 */
type StorageLike = Pick<StorageManager, 'persist' | 'persisted'>

const defaultStorage = (): StorageLike | undefined =>
  typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function'
    ? navigator.storage
    : undefined

/** 今、保護されているか。分からなければ null */
export async function isPersisted(storage: StorageLike | undefined = defaultStorage()): Promise<boolean | null> {
  if (!storage) return null
  try {
    return await storage.persisted()
  } catch {
    return null
  }
}

/** 保護を頼む。すでに保護されていれば頼まない。結果を返す(分からなければ null) */
export async function requestPersist(storage: StorageLike | undefined = defaultStorage()): Promise<boolean | null> {
  if (!storage) return null
  try {
    if (await storage.persisted()) return true
    return await storage.persist()
  } catch {
    return null
  }
}

let asked = false

/** 1 回の起動で 1 回だけ頼む。解答の後(ボタンを押した直後)に呼ぶ */
export function requestPersistOnce() {
  if (asked) return
  asked = true
  void requestPersist()
}
