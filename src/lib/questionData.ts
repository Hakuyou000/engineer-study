// アプリが使う問題のデータ。索引は最初に読み、問題の本文は試験ごとに、要るときに読む。
import meta from '../data/meta.json'
import { fromMetaFile, type MetaFile, type QuestionMeta } from './questionMeta'
import type { Question } from './types'

export const META: QuestionMeta[] = fromMetaFile(meta as unknown as MetaFile)
export const META_BY_ID = new Map(META.map((m) => [m.id, m]))

// 試験ごとの問題のファイル。ビルドでは試験ごとに別のファイルになり、読むときに取りに行く
const LOADERS = import.meta.glob<Question[]>('../data/q/*.json', { import: 'default' })
const cache = new Map<string, Promise<Map<string, Question>>>()

/** 1 つの試験の問題を読む。1 度読んだら取っておく */
export function loadExam(exam: string): Promise<Map<string, Question>> {
  let p = cache.get(exam)
  if (!p) {
    const load = LOADERS[`../data/q/${exam}.json`]
    if (!load) return Promise.reject(new Error(`問題のデータが見つかりません: ${exam}`))
    p = load().then((qs) => new Map(qs.map((q) => [q.id, q])))
    // 読めなかったら、次はもう一度取りに行く
    p.catch(() => cache.delete(exam))
    cache.set(exam, p)
  }
  return p
}

/** 問題 ID の並びのとおりに、問題の本文を読む。見つからない ID は undefined */
export async function loadQuestions(ids: readonly string[]): Promise<(Question | undefined)[]> {
  const exams = [...new Set(ids.flatMap((id) => META_BY_ID.get(id)?.exam ?? []))]
  const maps = await Promise.all(exams.map(loadExam))
  return ids.map((id) => {
    for (const m of maps) {
      const q = m.get(id)
      if (q) return q
    }
    return undefined
  })
}
