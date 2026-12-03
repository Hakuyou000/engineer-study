import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// DESIGN.md の「2.7 直接書いてよい値」を確かめる。値はトークン(:root の変数)に置き、要素のスタイルはトークンだけを使う
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')
// トークンを定義している部分(:root とダークの 2 か所)より後ろが、要素のスタイル
const rules = css.slice(css.indexOf('* { box-sizing'))
const lineOf = (i: number) => css.slice(0, css.indexOf(rules) + i).split('\n').length

const declarations = (props: RegExp) =>
  [...rules.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g)]
    .filter(([, prop]) => props.test(prop))
    .map((m) => ({ prop: m[1], value: m[2].trim(), line: lineOf(m.index) }))

describe('styles.css のトークンの規律', () => {
  it('余白(margin、padding、gap)は --sp-* を使う。直接書くのは 2px 以下だけ', () => {
    const bad = declarations(/^(margin|padding|gap|row-gap|column-gap)(-[a-z-]+)?$/)
      .map((d) => ({ ...d, value: d.value.replace(/calc\([^)]*\)/g, '') }))
      .filter((d) => [...d.value.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].some(([, n]) => Number(n) > 2))
    expect(bad.map((d) => `${d.line}: ${d.prop}: ${d.value}`)).toEqual([])
  })

  it('色と影は、トークンを使う(#fff や rgb() を直接書かない)', () => {
    const bad = [...rules.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)].map((m) => `${lineOf(m.index)}: ${m[0]}`)
    expect(bad).toEqual([])
  })

  it('文字の大きさは --fs-* を使う(rem と px を直接書かない)', () => {
    const bad = declarations(/^(font-size|font)$/).filter((d) => /\d(rem|px)\b/.test(d.value))
    expect(bad.map((d) => `${d.line}: ${d.prop}: ${d.value}`)).toEqual([])
  })
})
