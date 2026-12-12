import { useEffect, useRef, useState } from 'react'
import { drillsFor } from '../lib/drills'
import { isPersisted, requestPersist } from '../lib/persist'
import { accuracy, groupByExam, type DomainStat, type SectionStat } from '../lib/stats'
import { loadTheme, saveTheme, type Theme } from '../lib/theme'
import type { ImportResult } from '../lib/db'
import type { DrillAttempt } from '../lib/types'
import { LampLegend, Lamps } from './Lamps'

interface Props {
  /** 表示中の試験。null ならすべて */
  exam: string | null
  stats: DomainStat[]
  drills: DrillAttempt[]
  onPractice: (domainKey: string, section: string) => void
  onExport: () => void
  /** 足した件数を返す。失敗したら null(知らせるのは App) */
  onImport: (file: File) => Promise<ImportResult | null>
  onReset: () => void
}

const THEME_CHOICES: [Theme, string][] = [
  ['auto', '自動'],
  ['light', 'ライト'],
  ['dark', 'ダーク'],
]

const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

function Row({
  s,
  level,
  onPractice,
  open,
  onToggle,
}: {
  s: SectionStat
  level: 'exam' | 'domain' | 'sub'
  onPractice?: () => void
  open?: boolean
  onToggle?: () => void
}) {
  const acc = accuracy(s)
  return (
    <tr className={level}>
      <th scope="row">
        {onToggle ? (
          <button className="row-toggle" aria-expanded={open} onClick={onToggle}>
            <span className="caret" aria-hidden="true" />
            {s.label}
          </button>
        ) : (
          s.label
        )}
      </th>
      <td>
        {s.seen} / {s.total}
      </td>
      <td>
        <span className="meter" aria-hidden="true">
          <span style={{ width: `${(acc ?? 0) * 100}%` }} className={acc !== null && acc < 0.7 ? 'low' : ''} />
        </span>
        {pct(acc)}
      </td>
      <td className="col-attempts">{s.attempts}</td>
      <td>{s.due}</td>
      <td>
        <span className="weak-cell">
          {s.weak}
          {onPractice && s.weak > 0 && (
            <button className="solve" onClick={onPractice} aria-label={`${s.label} の要復習 ${s.weak} 問を解く`}>
              解く
            </button>
          )}
        </span>
      </td>
    </tr>
  )
}

export function StatsView({ exam, stats, drills, onPractice, onExport, onImport, onReset }: Props) {
  const [confirming, setConfirming] = useState(false)
  // インポートは今の履歴に合わせ込む(消さない)。どのファイルを入れるかを、選んだ後に確かめる
  const [pending, setPending] = useState<File | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (k: string) =>
    setOpen((o) => {
      const n = new Set(o)
      if (n.has(k)) n.delete(k)
      else n.add(k)
      return n
    })
  const groups = groupByExam(stats)
  const [theme, setTheme] = useState(loadTheme)
  const pickTheme = (t: Theme) => {
    setTheme(t)
    saveTheme(t)
  }
  const file = useRef<HTMLInputElement>(null)
  // ブラウザが保存領域を消さないよう保護しているか。null は分からない(対応していないブラウザ)
  const [imported, setImported] = useState<ImportResult | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => {
    void isPersisted().then(setPersisted)
  }, [])

  return (
    <section className="page">
      <div className="page-head">
        <h2>成績</h2>
        <LampLegend />
      </div>
      <ul className="stat-summary">
        {groups.map((g) => (
          <li key={g.key}>
            <h3>{g.label}</h3>
            <Lamps items={g.domains} label={`${g.label} の分野ごとの状態`} />
            <dl className="figures">
              <div>
                <dt>着手</dt>
                <dd>
                  {g.seen}
                  <small> / {g.total}</small>
                </dd>
              </div>
              <div>
                <dt>正答率</dt>
                <dd>{pct(accuracy(g))}</dd>
              </div>
              <div>
                <dt>解答数</dt>
                <dd>{g.attempts}</dd>
              </div>
              <div>
                <dt>要復習</dt>
                <dd className={g.weak > 0 ? 'alert' : ''}>{g.weak}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <h3 className="section-title">分野と小項目</h3>
      <p className="note">分野の名前を押すと、小項目が開きます。要復習のある小項目は「解く」から演習できます。</p>
      <div className="scroll">
        <table className="stats">
          <thead>
            <tr>
              <th>分野</th>
              <th>着手</th>
              <th>正答率</th>
              <th className="col-attempts">解答数</th>
              <th>復習待ち</th>
              <th>要復習</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((g) => [
              <Row key={g.key} s={g} level="exam" />,
              ...g.domains.flatMap((d) => [
                <Row key={d.key} s={{ ...d, label: d.shortLabel }} level="domain" open={open.has(d.key)} onToggle={() => toggle(d.key)} />,
                ...(open.has(d.key) ? d.sections : []).map((s) => (
                  <Row key={`${d.key}/${s.key}`} s={s} level="sub" onPractice={() => onPractice(d.key, s.key)} />
                )),
              ]),
            ])}
          </tbody>
        </table>
      </div>

      {drillsFor(exam).length > 0 && (
        <>
          <h3 className="section-title">計算ドリル</h3>
          <div className="scroll">
            <table className="stats">
              <thead>
                <tr>
                  <th>種類</th>
                  <th>正答率</th>
                  <th>解答数</th>
                </tr>
              </thead>
              <tbody>
                {drillsFor(exam).map((k) => {
                  const xs = drills.filter((a) => a.type === k.type)
                  return (
                    <tr key={k.type} className="sub">
                      <th scope="row">
                        {k.group}: {k.label}
                      </th>
                      <td>{pct(accuracy({ attempts: xs.length, correct: xs.filter((a) => a.correct).length }))}</td>
                      <td>{xs.length}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h3 className="section-title">表示</h3>
      <p className="note">画面の明るさを選びます。「自動」は OS の設定(ライトかダーク)に合わせます。</p>
      <div className="segmented" role="group" aria-label="画面の明るさ">
        {THEME_CHOICES.map(([value, label]) => (
          <button key={value} className={theme === value ? 'on' : ''} aria-pressed={theme === value} onClick={() => pickTheme(value)}>
            {label}
          </button>
        ))}
      </div>

      {/* インポートや消去で履歴が変わったら読み直す */}

      <h3 className="section-title">履歴データ</h3>
      <p className="note">解答の履歴は、このブラウザの中(IndexedDB)にだけ保存されます。別の PC やブラウザに移すときは、エクスポートしたファイルをインポートしてください。インポートは今の履歴を消さずに合わせ込みます。同じファイルを何度入れても、記録は増えません。設定は、この端末にまだないものだけが移ります。</p>
      {persisted !== null && (
        <p className="note">
          {persisted
            ? '保存の保護: 有効。ブラウザは、空き容量が少なくても、この履歴を自動では消しません。'
            : '保存の保護: 無効。空き容量が少ないとき、ブラウザが履歴を消すことがあります。ときどきエクスポートして控えを取ってください。'}
          {!persisted && (
            <>
              {' '}
              <button onClick={() => void requestPersist().then((r) => setPersisted(r))}>保護を求める</button>
            </>
          )}
        </p>
      )}
      <div className="actions">
        <button onClick={onExport}>エクスポート(JSON)</button>
        <button onClick={() => file.current?.click()}>インポート(合わせ込み)</button>
        <input
          ref={file}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) setPending(f)
            e.target.value = ''
          }}
        />
        {!confirming && <button onClick={() => setConfirming(true)}>履歴を消去</button>}
        {imported && (
          <p className="note" role="status">
            インポートしました。解答の記録 {imported.attempts} 件、復習の予定 {imported.cards} 問、計算ドリル {imported.drills} 件、設定{' '}
            {imported.settings} 件を足しました。
          </p>
        )}
        {pending && (
          <p className="confirm-box">
            「{pending.name}」の履歴を、今の履歴に足します。今の履歴は消えません。同じ問題の復習の予定は、最後に解いた日が新しいほうを使います。
            <span className="actions">
              <button
                onClick={() => {
                  setImported(null)
                  void onImport(pending).then(setImported)
                  setPending(null)
                }}
              >
                合わせ込む
              </button>
              <button onClick={() => setPending(null)}>やめる</button>
            </span>
          </p>
        )}
        {confirming && (
          <>
            <button
              className="danger"
              onClick={() => {
                onReset()
                setConfirming(false)
              }}
            >
              すべて消去する
            </button>
            <button onClick={() => setConfirming(false)}>やめる</button>
          </>
        )}
      </div>
    </section>
  )
}
