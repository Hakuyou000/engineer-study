// 問題の索引。起動したときは索引だけを読み、問題の本文は試験ごとに、解くときに読む(全問題を最初に読むと遅いため)。
import { canInput } from './input'
import type { Question } from './types'

/** 集計と出題の範囲を決めるのに使う、問題の索引の 1 行 */
export interface QuestionMeta {
  id: string
  code: string
  exam: string
  domain: string
  domainTitle: string
  section: string
  /** 入力で解けるか(canInput) */
  input: boolean
}

/** src/data/meta.json の形。分野の題名は分野ごとに 1 回だけ持つ */
export interface MetaFile {
  /** 「試験 分野番号」→ 分野の題名 */
  titles: Record<string, string>
  /** [id, code, exam, domain, section, 入力で解けるなら 1] */
  questions: [string, string, string, string, string, 0 | 1][]
}

export function toMetaFile(questions: readonly Question[]): MetaFile {
  const titles: Record<string, string> = {}
  for (const q of questions) titles[`${q.exam} ${q.domain}`] = q.domainTitle
  return {
    titles,
    questions: questions.map((q) => [q.id, q.code, q.exam, q.domain, q.section, canInput(q) ? 1 : 0]),
  }
}

export function fromMetaFile(f: MetaFile): QuestionMeta[] {
  return f.questions.map(([id, code, exam, domain, section, input]) => ({
    id,
    code,
    exam,
    domain,
    domainTitle: f.titles[`${exam} ${domain}`] ?? '',
    section,
    input: input === 1,
  }))
}
