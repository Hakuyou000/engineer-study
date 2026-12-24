import { compareExam } from './order'

const KEY = 'sre-drill:group'
/** 「すべての試験」を自分で選んだことを示す保存値。まだ何も選んでいない(保存値なし)と区別する */
const ALL = '*'

/** 問題とテキストに出てくる試験を、表示順(LinuC → CCNA)に並べる。 */
export function examList(exams: Iterable<string>): string[] {
  return [...new Set(exams)].sort((a, b) => compareExam({ exam: a, number: '' }, { exam: b, number: '' }))
}

/** 保存されている選択中の試験。「すべての試験」と、まだ選んでいないときは null。 */
export function loadGroup(valid: readonly string[]): string | null {
  try {
    const g = localStorage.getItem(KEY)
    if (g && valid.includes(g)) return g
  } catch {
    // 読めなければ目次から始める
  }
  return null
}

/** 試験を選んだことがあるか。「すべての試験」を選んだときも true。 */
export function hasPickedGroup(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

export function saveGroup(g: string | null) {
  try {
    localStorage.setItem(KEY, g ?? ALL)
  } catch {
    // 保存できなくても動作に支障はない
  }
}
