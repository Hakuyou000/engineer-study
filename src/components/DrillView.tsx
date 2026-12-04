import { useRef, useState } from 'react'
import { checkField, drillsFor, type Drill } from '../lib/drills'
import { loadDrillKinds, saveDrillKinds } from '../lib/settings'
import { examLabel } from '../lib/stats'
import { inline, Md } from './Md'

interface Props {
  /** 表示する試験。null ならすべて */
  exam: string | null
  onRecord: (type: string, correct: boolean, ms: number) => void
}

export function DrillView({ exam, onRecord }: Props) {
  const DRILLS = drillsFor(exam)
  // 選んだ種類は試験ごとに覚えておく
  const [enabled, setEnabledRaw] = useState<string[]>(() => loadDrillKinds(exam, DRILLS.map((d) => d.type)))
  const setEnabled = (kinds: string[]) => {
    setEnabledRaw(kinds)
    saveDrillKinds(exam, kinds)
  }
  const [drill, setDrill] = useState<Drill | null>(null)
  const [inputs, setInputs] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [tally, setTally] = useState({ n: 0, ok: 0 })
  const startedAt = useRef(0)

  const next = () => {
    const kinds = DRILLS.filter((d) => enabled.includes(d.type))
    if (kinds.length === 0) return
    const d = kinds[Math.floor(Math.random() * kinds.length)].gen(Math.random)
    startedAt.current = Date.now()
    setDrill(d)
    setInputs(d.fields.map(() => ''))
    setChecked(false)
  }

  const results = drill ? drill.fields.map((f, i) => checkField(f, inputs[i] ?? '')) : []
  const allOk = results.every(Boolean)

  const check = () => {
    if (!drill || checked) return
    setChecked(true)
    setTally((t) => ({ n: t.n + 1, ok: t.ok + (allOk ? 1 : 0) }))
    onRecord(drill.type, allOk, Date.now() - startedAt.current)
  }

  const groups = [...new Set(DRILLS.map((d) => d.group))]
  const kind = drill ? DRILLS.find((d) => d.type === drill.type) : undefined

  // 計算ドリルのない試験(ITパスポートなど)では、選ぶ欄を出さずに案内する
  if (DRILLS.length === 0) {
    return (
      <section className="page">
        <div className="page-head">
          <h2>計算ドリル</h2>
        </div>
        <div className="empty">
          <p>{exam === null ? '計算ドリルはまだありません。' : `${examLabel(exam)} には計算ドリルがありません。`}</p>
          <p className="meta">
            計算ドリルは、基数変換、稼働率、パーミッションの数値、IPv4 のアドレスのように、手で計算して身に付ける種類だけを用意しています。
            上の帯で試験を「すべての試験」か、計算ドリルのある試験(ITパスポート、基本情報、LinuC、CCNA など)に切り替えると使えます。
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="page">
      <div className="page-head">
        <h2>計算ドリル</h2>
        <p className="lede">
          {exam === null ? 'すべての試験の種類から出します。' : `${examLabel(exam)} に関係する種類だけを出します。`}
          上の「試験」で切り替えられます。
        </p>
      </div>
      {/* 解いている間は種類の選択を畳み、問題を画面の上に出す */}
      <details className="kinds-box" open={!drill} key={drill ? 'on' : 'off'}>
        <summary>
          出す種類({enabled.length} / {DRILLS.length})
        </summary>
        <div className="kinds-tools">
          <button type="button" className="quiet" onClick={() => setEnabled(DRILLS.map((d) => d.type))}>
            すべて選ぶ
          </button>
          <button type="button" className="quiet" onClick={() => setEnabled([])}>
            すべて外す
          </button>
          {drill && <span className="meta">変えた種類は、次の問題から使います。</span>}
        </div>
        <div className="kinds">
          {groups.map((g) => (
            <fieldset key={g}>
              <legend>{g}</legend>
              {DRILLS.filter((d) => d.group === g).map((d) => (
                <label key={d.type}>
                  <input
                    type="checkbox"
                    checked={enabled.includes(d.type)}
                    onChange={(e) =>
                      setEnabled(e.target.checked ? [...enabled, d.type] : enabled.filter((t) => t !== d.type))
                    }
                  />
                  {d.label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </details>

      {!drill && (
        <button className="primary" disabled={enabled.length === 0} onClick={next}>
          始める
        </button>
      )}

      {drill && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (checked) next()
            else check()
          }}>
          <div className="bar">
            <span className="count-label">
              今回 {tally.ok} / {tally.n}
            </span>
          </div>
          {kind && (
            <p className="qmeta drill-kind">
              <span className="qtag exam">{kind.group}</span>
              <span>{kind.label}</span>
            </p>
          )}
          <Md text={drill.prompt} />
          {drill.fields.map((f, i) => (
            <label key={`${drill.prompt}-${i}`} className="field">
              <span>{f.label}</span>
              <input
                type="text"
                autoFocus={i === 0}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={checked}
                value={inputs[i] ?? ''}
                onChange={(e) => setInputs(inputs.map((v, j) => (j === i ? e.target.value : v)))}
                className={checked ? (results[i] ? 'right' : 'wrong') : ''}
              />
              {checked && !results[i] && (
                <span className="correct">
                  正解: <code>{f.answer}</code>
                </span>
              )}
            </label>
          ))}
          {checked && (
            <div className={`verdict ${allOk ? 'ok' : 'ng'}`}>
              <p className="verdict-head">
                <span className="verdict-word">{allOk ? '正解' : '不正解'}</span>
              </p>
              <div className="explain">
                <p>{inline(drill.explain)}</p>
              </div>
            </div>
          )}
          <div className="actions">
            <button className="primary" type="submit" disabled={enabled.length === 0 && checked}>
              {checked ? '次の問題' : '判定する'}
            </button>
            <button type="button" onClick={() => setDrill(null)}>
              終わる
            </button>
          </div>
          <p className="key-hint meta">キーボード: Enter で{checked ? '次の問題' : '判定'}</p>
        </form>
      )}
    </section>
  )
}
