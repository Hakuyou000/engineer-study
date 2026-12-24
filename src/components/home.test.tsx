import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Home } from './Home'

const noop = () => {}
const render = (unpicked: boolean) =>
  renderToStaticMarkup(
    <Home
      scopeKey="*"
      stats={[]}
      inputCount={() => 0}
      onStart={noop}
      examChoices={[{ key: 'Intro', label: 'IT入門' }]}
      unpicked={unpicked}
      onPickExam={noop}
      onResume={noop}
      examSave={null}
      onResumeExam={noop}
      onOpenCode={() => false}
    />,
  )

describe('問題演習の画面', () => {
  it('試験を選ぶまでは、試験の一覧だけを出し、学習を始められない', () => {
    const html = render(true)
    expect(html).toContain('まず、学ぶ試験を選んでください')
    expect(html).toContain('すべての試験')
    expect(html).not.toContain('学習を始める')
  })

  it('「すべての試験」を選んだ後は、学習を始められる', () => {
    expect(render(false)).toContain('学習を始める')
  })
})
