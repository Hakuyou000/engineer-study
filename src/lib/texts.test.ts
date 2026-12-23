import { describe, expect, it } from 'vitest'
import questions from '../data/questions.json'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { lintNotation, lintSvg, lintTextDiagrams, lintTextImages } from './contentLint'
import { PAGE_MAX, PAGE_MIN, TEXTS, findSubsection, loadText, parseTextPath, sectionNumbers, splitPages, splitSections, textFor } from './texts'

describe('parseTextPath', () => {
  it('試験名、番号、題名を取り出す', () => {
    expect(parseTextPath('../../texts/ccna/CCNA_1.0_ネットワーク_接続.md')).toEqual({
      id: 'ccna/CCNA_1.0_ネットワーク_接続',
      exam: 'CCNA',
      number: '1.0',
      title: 'ネットワーク_接続',
    })
    expect(parseTextPath('../../texts/linuc102/LinuC102_1.06_シェル.md')).toMatchObject({ exam: 'LinuC102', number: '1.06' })
    expect(parseTextPath('../../texts/ccna/README.md')).toBeNull()
  })
})

describe('splitSections', () => {
  const md = ['# 題名', '前書き', '## 1.1 節A', '本文A', '```', '## コード内', '```', '### 小見出し', '## 補足', '本文B', ''].join('\n')
  const s = splitSections(md)

  it('## で分割し、コードブロック内は無視する', () => {
    expect(s.map((x) => [x.number, x.heading])).toEqual([
      ['1.1', '1.1 節A'],
      ['', '補足'],
    ])
    expect(s[0].body).toContain('## コード内')
    expect(s[0].body).toContain('### 小見出し')
    expect(s[1].body).toBe('## 補足\n本文B')
  })
})

describe('splitPages', () => {
  const long = (n: number) => 'あ'.repeat(n)

  it('短い ## の節は 1 ページにし、前書きを最初のページに付ける', () => {
    const p = splitPages(['# 題名', '前書き', '## 1.1 節A', '本文A', '### 小見出し', '本文', '## 補足', '本文B'].join('\n'))
    expect(p.map((x) => [x.heading, x.parent])).toEqual([
      ['1.1 節A', undefined],
      ['補足', undefined],
    ])
    expect(p[0].body.startsWith('# 題名\n前書き\n\n## 1.1 節A')).toBe(true)
    expect(p[0].body).toContain('### 小見出し')
  })

  it('長い ## の節は ### ごとに分け、短い部分は前とまとめる', () => {
    const md = [
      '## 2.1 長い節',
      '前置き',
      '### 2.1.1 一つ目',
      long(PAGE_MIN),
      '### 2.1.2 短い',
      '短い本文',
      '### 2.1.3 三つ目',
      long(PAGE_MAX),
      '```',
      '### コード内',
      '```',
      '## 2.2 次の節',
      '本文',
    ].join('\n')
    const p = splitPages(md)
    expect(p.map((x) => [x.heading, x.parent])).toEqual([
      ['2.1 長い節', '2.1 長い節'],
      ['2.1.3 三つ目', '2.1 長い節'],
      ['2.2 次の節', undefined],
    ])
    // 前置きは最初の ### と、短い ### は前のページとまとまる
    expect(p[0].body).toContain('### 2.1.1 一つ目')
    expect(p[0].body).toContain('### 2.1.2 短い')
    expect(p[1].body).toContain('### コード内')
  })

  it('最後の短い部分は前のページにまとめる', () => {
    const md = ['## 3.1 節', long(PAGE_MIN), '### 3.1.1 一つ目', long(PAGE_MAX), '### 3.1.2 最後', '短い'].join('\n')
    const p = splitPages(md)
    expect(p.map((x) => x.heading)).toEqual(['3.1 節', '3.1.1 一つ目'])
    expect(p[1].body.endsWith('### 3.1.2 最後\n短い')).toBe(true)
  })

  it('## がなければ全体を 1 ページにする', () => {
    expect(splitPages('# 題名\n本文\n')).toEqual([{ heading: '', body: '# 題名\n本文' }])
    expect(splitPages('')).toEqual([])
  })

  it('同梱のテキストは、本文を落とさずにページに分かれる', async () => {
    for (const t of TEXTS) {
      const md = (await loadText(t.id)).replace(/\r\n/g, '\n')
      const pages = splitPages(md)
      const squash = (x: string) => x.replace(/\s+/g, '')
      expect(squash(pages.map((x) => x.body).join('')), t.id).toBe(squash(md))
    }
  })
})

describe('findSubsection', () => {
  const sections = splitSections(['## 1.1 節', '前置き', '### 1. 一つ目', '本文1', '### 2. 二つ目', '本文2', '```', '### コード内', '```', '## 1.2 次', '### 1. 一つ目', '別'].join('\n'))

  it('節の中の ### の範囲を、次の ### の前まで返す', () => {
    const found = findSubsection(sections, '2. 二つ目')
    expect(found?.section.number).toBe('1.1')
    expect(found?.body).toBe('### 2. 二つ目\n本文2\n```\n### コード内\n```')
    expect(findSubsection(sections, 'コード内')).toBeUndefined()
    expect(findSubsection(sections, 'ない')).toBeUndefined()
    // 同じ見出しが複数の節にあれば、先の節のもの
    expect(findSubsection(sections, '1. 一つ目')?.body).toBe('### 1. 一つ目\n本文1')
  })
})

describe('sectionNumbers', () => {
  it('先頭の節番号を取り出す', () => {
    expect(sectionNumbers('1.1 インターフェースとケーブル')).toEqual(['1.1'])
    expect(sectionNumbers('2.0 / 2.1 スイッチの基本、トランク')).toEqual(['2.0', '2.1'])
    expect(sectionNumbers('4.7 L2 セキュリティ 802.1X')).toEqual(['4.7'])
    expect(sectionNumbers('番号なし')).toEqual([])
  })
})

describe('問題の小見出し(**テキスト**:)', () => {
  it('問題の小項目の節の中に、同じ見出しの ### がある', async () => {
    const missing: string[] = []
    for (const q of questions as { code: string; exam: string; domain: string; section: string; subsection?: string }[]) {
      if (!q.subsection) continue
      const t = textFor(q.exam, q.domain)
      const numbers = sectionNumbers(q.section)
      const sections = t ? splitSections(await loadText(t.id)).filter((s) => numbers.includes(s.number)) : []
      if (!findSubsection(sections, q.subsection)) missing.push(`${q.code}: ${q.subsection}`)
    }
    expect(missing).toEqual([])
  })
})

describe('同梱のテキスト', () => {
  it('一覧は番号順に並ぶ', () => {
    expect(TEXTS.length).toBeGreaterThan(0)
    const linuc = TEXTS.filter((t) => t.exam === 'LinuC102').map((t) => t.number)
    expect(linuc).toEqual([...linuc].sort())
    const ccna = TEXTS.filter((t) => t.exam === 'CCNA').map((t) => t.number)
    expect(ccna).toEqual(['0', '1.0', '2.0', '3.0', '4.0', '5.0'])
  })

  it('IT入門 → ITパスポート → 基本情報 → 情報処理安全確保支援士 → LinuC → CCNA → AWS SAA → AWS DOP → Terraform → Docker → K8s の順に並ぶ', () => {
    const exams = [...new Set(TEXTS.map((t) => t.exam))]
    expect(exams).toEqual(['Intro', 'ITPassport', 'FE', 'SC', 'LinuC101', 'LinuC101v11', 'LinuC102', 'LinuC102v11', 'LinuC201', 'LinuC202', 'LinuC3PS', 'LinuC3SS', 'CCNA', 'SAA', 'DOP', 'Terraform', 'Docker', 'K8s'])
  })

  it('図は README の「テキストの追加」の書き方に従う', async () => {
    const found: string[] = []
    for (const t of TEXTS) for (const f of lintTextDiagrams(await loadText(t.id))) found.push(`${t.id}:${f.line} ${f.message}`)
    expect(found).toEqual([])
  })

  it('教材の試験名の表記がそろっている(texts、content、glossary)', () => {
    const found: string[] = []
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []))
    for (const f of ['texts', 'content', 'glossary'].flatMap(walk)) for (const x of lintNotation(readFileSync(f, 'utf8'))) found.push(`${f}:${x.line} ${x.message}`)
    expect(found).toEqual([])
  })

  it('図の画像は texts/<試験>/images/ にあり、本文から参照され、検査を通る', async () => {
    const found: string[] = []
    const used = new Set<string>()
    for (const t of TEXTS) {
      const dir = t.id.split('/')[0]
      const imgDir = `texts/${dir}/images`
      const files = new Set(existsSync(imgDir) ? readdirSync(imgDir) : [])
      const md = await loadText(t.id)
      for (const f of lintTextImages(md, files)) found.push(`${t.id}:${f.line} ${f.message}`)
      for (const m of md.matchAll(/!\[[^\]]*\]\(images\/([^)]+)\)/g)) used.add(`${dir}/${m[1]}`)
    }
    for (const dir of readdirSync('texts')) {
      const imgDir = `texts/${dir}/images`
      if (!existsSync(imgDir)) continue
      for (const f of readdirSync(imgDir)) {
        if (!f.endsWith('.svg')) found.push(`${imgDir}/${f}: 画像は SVG にする`)
        else for (const e of lintSvg(readFileSync(`${imgDir}/${f}`, 'utf8'))) found.push(`${imgDir}/${f}: ${e}`)
        if (!used.has(`${dir}/${f}`)) found.push(`${imgDir}/${f}: どのテキストからも参照されていない`)
      }
    }
    expect(found).toEqual([])
  })

  it('全問題の小項目に、対応するテキストの節がある', async () => {
    const cache = new Map<string, string[]>()
    for (const q of questions) {
      const t = textFor(q.exam, q.domain)
      expect(t, q.id).toBeDefined()
      if (!cache.has(t!.id)) cache.set(t!.id, splitSections(await loadText(t!.id)).map((s) => s.number))
      const nums = sectionNumbers(q.section)
      expect(nums.length, q.id).toBeGreaterThan(0)
      for (const n of nums) expect(cache.get(t!.id), `${q.id} → ${n}`).toContain(n)
    }
  })
})
