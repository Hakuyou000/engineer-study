import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Markdown from './Markdown'

describe('Markdown', () => {
  it('閉じ括弧の直後の ** に日本語が続いても太字にする', () => {
    const html = renderToStaticMarkup(<Markdown text="読み取り専用の**層(レイヤー)**を重ねる" />)
    expect(html).toMatch(/<strong>層\(.*\)<\/strong>を/)
    expect(html).not.toContain('**')
  })
})

describe('Md', () => {
  it('「- 」で始まる行の並びを箇条書きにする', async () => {
    const { Md } = await import('./Md')
    const html = renderToStaticMarkup(<Md text={'正解の理由です。\n\n- A. 一つ目です。\n- B. **二つ目**です。\n\n最後の段落です。'} />)
    expect(html).toContain('<ul><li>A. 一つ目です。</li><li>B. <strong>二つ目</strong>です。</li></ul>')
    expect(html).not.toContain('- A.')
    expect(html).toContain('<p>最後の段落です。</p>')
  })
  it('コードブロックの中の「- 」は箇条書きにしない', async () => {
    const { Md } = await import('./Md')
    const html = renderToStaticMarkup(<Md text={'```\n- name: x\n```'} />)
    expect(html).toContain('<pre>- name: x</pre>')
    expect(html).not.toContain('<ul>')
  })
})
