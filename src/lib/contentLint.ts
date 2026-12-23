import type { Question } from './types'

/**
 * 問題の内容の検査。過去に見つかった欠陥を、同じ形で二度と入れないための規則。
 * error は npm run gen を失敗させる。warn は数だけを npm run metrics で記録する。
 * 規則を足したら docs/改善ログ.md の「検査に変えたもの」にも書く。
 */
export interface Finding {
  level: 'error' | 'warn'
  rule: string
  code: string
  message: string
}

/** 試験ごとの禁止パターン。版をそろえたなど、内容の取り決めを破る書き方を見つける */
export interface ForbiddenRule {
  exam?: string
  pattern: RegExp
  message: string
}

export const FORBIDDEN: ForbiddenRule[] = [
  // 2026-11-19: Terraform の AWS プロバイダーは 6 系にそろえた。解説に 5 系が残っていた
  // 一般の制約の例(`~> 1.2.0` など)は対象にしない。hashicorp/aws の version と、解説の「メジャーの 5 は」だけを見る
  {
    exam: 'Terraform',
    pattern: /hashicorp\/aws"\s*\n\s*version\s*=\s*"[~>=<\s]*[1-5]\.|メジャーの\s*[1-5]\s*は/,
    message: 'AWS プロバイダーの版は 6 系にそろえる',
  },
]

// 出題の順番は入れ替わるので、ほかの問題を前提にした書き方は使えない(2026-11-18、2026-11-24 に見つかった)
// 「セキュリティ上の問題」のように、語の一部としての「上の問題」は除く
const XREF = /前の問題|次の問題|(?<![ァ-ヶー一-龠])上の問題|前問|先の問題|問\s*\d+\s*(?:の|で|と|を|に|は|より)/

// 選択肢を並べ替えると、解説の「- A. …」の記号は付け替えられる。「- A と D. …」のように 1 行に記号を複数書くと付け替えられない
const MULTI_BULLET = /^- [A-H]\s*(?:と|、|,|\/)\s*[A-H]/

function normalize(s: string): string {
  return s.replace(/\s+/g, '')
}

/** コードブロックの外の行だけを返す */
function proseLines(text: string): string[] {
  const out: string[] = []
  let fence = false
  for (const l of text.split('\n')) {
    if (l.startsWith('```')) {
      fence = !fence
      continue
    }
    if (!fence) out.push(l)
  }
  return out
}

// 正解だけが長いと、内容を知らなくても「一番長いもの」を選んで当たる(2026-12-23)。
// 1 問ずつの検査は warn、試験ごとの割合の検査は error にする。割合は、偏りがなければ 25% になる
const LONG_RATIO = 1.3
const LONG_DIFF = 6
const LONGEST_LIMIT = 0.4
const LONGEST_MIN_QUESTIONS = 40

/** 見た目の長さ。コードと太字の記号は数えない */
function visibleLength(s: string): number {
  return s.replace(/[`*]/g, '').length
}

/** 単一正解の問題の、正解の長さと、いちばん長い誤りの長さ。対象でなければ null */
function answerLengths(q: Question): { right: number; wrong: number } | null {
  if (q.kind === 'input' || q.answer.length !== 1) return null
  const right = q.choices.find((c) => c.key === q.answer[0])
  const wrong = q.choices.filter((c) => c.key !== q.answer[0])
  if (!right || wrong.length === 0) return null
  return { right: visibleLength(right.text), wrong: Math.max(...wrong.map((c) => visibleLength(c.text))) }
}

/** 試験ごとに、正解が単独で最長の問題の割合を調べる */
function lintAnswerLengthBias(qs: readonly Question[]): Finding[] {
  const byExam = new Map<string, { n: number; longest: number }>()
  for (const q of qs) {
    const l = answerLengths(q)
    if (!l) continue
    const e = byExam.get(q.exam) ?? { n: 0, longest: 0 }
    e.n++
    if (l.right > l.wrong) e.longest++
    byExam.set(q.exam, e)
  }
  return [...byExam]
    .filter(([, e]) => e.n >= LONGEST_MIN_QUESTIONS && e.longest / e.n > LONGEST_LIMIT)
    .map(([exam, e]) => ({
      level: 'error' as const,
      rule: 'answer-longest-share',
      code: exam,
      message: `正解が単独で最長の問題が ${e.longest}/${e.n} 問ある(上限は ${LONGEST_LIMIT * 100}%)。長さで当たらないように、選択肢の長さをそろえる`,
    }))
}

const STEM_HEAD = /^(?:[のをはが]|[でに][、 ]|社[のはがでに])/

export function lintQuestions(qs: readonly Question[], forbidden: readonly ForbiddenRule[] = FORBIDDEN): Finding[] {
  const out: Finding[] = []
  const add = (level: Finding['level'], rule: string, q: Question, message: string) => out.push({ level, rule, code: q.code, message })

  const stems = new Map<string, string>()
  for (const q of qs) {
    const input = q.kind === 'input'

    if (q.explanation.trim() === '') add('error', 'explanation-empty', q, '解説がない')

    for (const [where, text] of [['問題文', q.stem], ['解説', q.explanation]] as const) {
      const m = proseLines(text).join('\n').match(XREF)
      if (m) add('error', 'xref', q, `${where}がほかの問題を前提にしている(「${m[0]}」)。出題の順番は入れ替わる`)
    }

    const corpus = [q.stem, ...q.choices.map((c) => c.text), q.explanation].join('\n')
    for (const f of forbidden) {
      if (f.exam && f.exam !== q.exam) continue
      const m = corpus.match(f.pattern)
      if (m) add('error', 'forbidden', q, `${f.message}(「${m[0]}」)`)
    }

    // 量産のときの残り: 問題 ID のすぐ後ろにあった主語(コマンド、社名の記号など)が抜けて、助詞や「社の」から始まる問題文
    const head = q.stem.trimStart().match(STEM_HEAD)
    if (head) add('error', 'stem-head', q, `問題文が「${head[0]}」で始まっている。頭の語が抜けていないか確かめる`)

    const key = `${q.exam}\n${normalize(q.stem)}`
    const dup = stems.get(key)
    if (dup) add('error', 'dup-stem', q, `問題文が ${dup} と同じ`)
    else stems.set(key, q.code)

    if (input) continue

    const texts = q.choices.map((c) => normalize(c.text))
    if (new Set(texts).size !== texts.length) add('error', 'dup-choice', q, '同じ選択肢がある')

    const keys = new Set(q.choices.map((c) => c.key))
    const explained = new Set<string>()
    for (const l of proseLines(q.explanation)) {
      if (MULTI_BULLET.test(l)) add('error', 'multi-bullet', q, `解説の「${l.slice(0, 12)}…」は、選択肢を並べ替えると記号が付け替えられない。1 行に 1 つの記号で書く`)
      const b = l.match(/^- ([A-Z])\. /)
      if (!b) continue
      if (!keys.has(b[1])) add('error', 'bullet-key', q, `解説の「- ${b[1]}.」に当たる選択肢がない`)
      explained.add(b[1])
    }

    const count = q.stem.match(/\*\*([2-9])つ\*\*|([2-9])つ選/)
    const n = count ? Number(count[1] ?? count[2]) : 0
    if (q.answer.length > 1 && n !== q.answer.length) add('error', 'multi-count', q, `正解は ${q.answer.length} つだが、問題文に「${q.answer.length}つ選べ」がない`)
    if (q.answer.length === 1 && n > 1) add('error', 'multi-count', q, `問題文は ${n} つ選ばせるが、正解は 1 つ`)

    const len = answerLengths(q)
    if (len && len.right >= len.wrong * LONG_RATIO && len.right - len.wrong >= LONG_DIFF) add('warn', 'answer-long', q, `正解だけが目立って長い(正解 ${len.right} 字、誤りの最長 ${len.wrong} 字)`)

    const unexplained = q.choices.filter((c) => !q.answer.includes(c.key) && !explained.has(c.key)).map((c) => c.key)
    if (unexplained.length) add('warn', 'wrong-choice-unexplained', q, `誤りの選択肢 ${unexplained.join('、')} に「- X.」の説明がない`)
  }
  return [...out, ...lintAnswerLengthBias(qs)]
}

/** 規則ごとの件数 */
export function countByRule(fs: readonly Finding[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const f of fs) out[f.rule] = (out[f.rule] ?? 0) + 1
  return out
}

// テキストの図(2026-11-25)。アプリ、Obsidian、claude.ai の Project で同じに見えるように、文字の図の書き方を決めた。
// 罫線(─│┌ など)と三角の矢印(▲▼▶◀)は、フォントによって幅が 1 文字にも 2 文字にもなり、桁がずれる
const WIDE_DRAWING = /[─-╿▲-◅]/
// 日本語などの全角の文字の幅は、フォントによって半角 2 文字ぶんにならない。その後ろで空白を 2 つ以上並べて桁をそろえると、ずれる
const NON_ASCII = /[^\t\x20-\x7e]/
const ALIGN_AFTER = /\S {2,}\S/

/** テキストのコードブロックの中の図の書き方を検査する。見つかった行の番号(1 から)と理由を返す */
export function lintTextDiagrams(md: string): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = []
  let fence: string | null = null
  md.split('\n').forEach((l, i) => {
    if (l.startsWith('```')) {
      fence = fence === null ? l.slice(3).trim() : null
      return
    }
    if (fence === null) return
    if (WIDE_DRAWING.test(l)) out.push({ line: i + 1, message: '罫線や三角の矢印は使わず、ASCII(| + - ` v ^ > <)で描く' })
    if (fence === 'text') {
      const m = NON_ASCII.exec(l)
      if (m && ALIGN_AFTER.test(l.slice(m.index))) out.push({ line: i + 1, message: '日本語の後ろで、空白を並べて桁をそろえない(日本語は行の最後に置く)' })
    }
  })
  return out
}

const IMAGE_REF = /!\[([^\]]*)\]\(([^)\s]*)\)/g

/**
 * テキストの画像の参照を検査する。参照は `![説明](images/名前.svg)` の形にし、説明を書き、
 * 同じ試験の `images/` にあるファイルを指す。existing はその試験の images/ のファイル名
 */
export function lintTextImages(md: string, existing: ReadonlySet<string>): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = []
  let fence = false
  md.split('\n').forEach((line, i) => {
    if (line.startsWith('```')) fence = !fence
    if (fence) return
    for (const m of line.matchAll(IMAGE_REF)) {
      const [, alt, src] = m
      if (!/^images\/[\w.-]+\.svg$/.test(src)) out.push({ line: i + 1, message: `画像は images/名前.svg で参照する: ${src}` })
      else if (!existing.has(src.slice('images/'.length))) out.push({ line: i + 1, message: `画像のファイルがない: ${src}` })
      if (alt.trim().length < 10) out.push({ line: i + 1, message: '画像の説明(alt)に、図の内容を文で書く(Project では画像が出ないため)' })
    }
  })
  return out
}

/** 図の SVG を検査する。外のファイルやスクリプトを読まず、viewBox と title を持つ */
export function lintSvg(svg: string): string[] {
  const out: string[] = []
  if (!/<svg[^>]*\sviewBox="/.test(svg)) out.push('svg に viewBox がない')
  if (!/<title[^>]*>[^<]+<\/title>/.test(svg)) out.push('svg に title がない')
  if (/<script|<foreignObject|\son\w+=/i.test(svg)) out.push('script、foreignObject、イベント属性は使わない')
  if (/(?:xlink:)?href="(?!#)/.test(svg)) out.push('外のファイルを参照しない(href は # で始める)')
  if (/<image\b/.test(svg)) out.push('svg の中に画像を埋め込まない')
  return out
}

// 2026-12-07、2026-12-16 の表記ゆれの点検で見つかった書き方。試験名と区分は空白なしにそろえた
const NOTATION: { pattern: RegExp; message: string }[] = [
  { pattern: /LinuC\s+レベル\s*[1-3]|LinuCレベル\s+[1-3]/, message: '「LinuCレベル1」のように空白なしで書く' },
  { pattern: /(?<![\w.-])(?:10[12]|20[12]|30[0-4])\s+試験/, message: '「101試験」のように空白なしで書く' },
  { pattern: /IT\s+パスポート|ＩＴパスポート/, message: '「ITパスポート」と書く' },
  { pattern: /情報処理安全確保支援士の試験/, message: '「情報処理安全確保支援士試験」と書く' },
  { pattern: /科目\s+[AB](?![\w])/, message: '「科目A」「科目B」と空白なしで書く' },
  // 2026-12-23 の通読で見つかった書き方
  { pattern: /アプリ\s*sre-drill/, message: 'アプリの名前は「engineer-study」と書く' },
  { pattern: /ディレクトリー/, message: '「ディレクトリ」と書く' },
]

/** 教材の Markdown の、コードブロックの外の表記を検査する。見つかった行の番号(1 から)と理由を返す */
export function lintNotation(md: string): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = []
  let fence = false
  md.split('\n').forEach((l, i) => {
    if (l.startsWith('```')) {
      fence = !fence
      return
    }
    if (fence) return
    for (const r of NOTATION) if (r.pattern.test(l)) out.push({ line: i + 1, message: r.message })
  })
  return out
}
