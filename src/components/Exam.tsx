import { useEffect, useEffectEvent, useState } from 'react'
import { isCorrect } from '../lib/srs'
import { remainingSeconds } from '../lib/exam'
import { examLabel } from '../lib/stats'
import type { Question } from '../lib/types'
import { QuestionView } from './QuestionView'
import { useChoiceKeys } from './useChoiceKeys'

interface Props {
  questions: Question[]
  /** 制限時間(秒) */
  seconds: number
  onFinish: (answers: Map<string, string[]>, elapsedMs: number) => void
  onExit: () => void
  /** 結果の画面から、間違えた問題を問題演習で解き直す */
  onRetry: (questions: Question[]) => void
  /** 解いている間は true。画面を離れる前に確かめるために使う */
  onActive: (active: boolean) => void
  /** 途中から再開するとき: 始めた時刻、答え、開いていた問題の位置 */
  resumed?: { startedAt: number; answers: Map<string, string[]>; idx: number }
  /** 答えや開いている問題が変わるたびに呼ぶ(途中で離れても再開できるように保存する) */
  onSave?: (startedAt: number, answers: Map<string, string[]>, idx: number) => void
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function Exam({ questions, seconds, onFinish, onExit, onRetry, onActive, resumed, onSave }: Props) {
  const [idx, setIdx] = useState(() => Math.min(resumed?.idx ?? 0, questions.length - 1))
  const [answers, setAnswers] = useState<Map<string, string[]>>(() => resumed?.answers ?? new Map())
  // 残り時間は、締切の時刻と今の時刻の差で数える。画面を消したり別のタブに移ったりして
  // タイマーが止まっても、戻ったときに正しい残りを出す
  const [startedAt] = useState(() => resumed?.startedAt ?? Date.now())
  const deadline = startedAt + seconds * 1000
  const [remaining, setRemaining] = useState(() => remainingSeconds(deadline, Date.now()))
  const [done, setDone] = useState(false)
  const [aborting, setAborting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    onActive(!done)
    return () => onActive(false)
    // onActive は App の ref を書くだけなので、done の変化だけを見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])
  const abort = () => {
    onActive(false)
    onExit()
  }

  const finish = () => {
    if (done) return
    setDone(true)
    onFinish(answers, Math.min(seconds * 1000, Date.now() - startedAt))
  }

  // 毎秒と、画面に戻ったときに更新する。0 になったら自動で提出する
  const tick = useEffectEvent(() => {
    const r = remainingSeconds(deadline, Date.now())
    setRemaining(r)
    if (r === 0) finish()
  })
  useEffect(() => {
    if (done) return
    // 再開したときに時間が切れていれば、すぐに採点する
    const first = setTimeout(tick, 0)
    const t = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(first)
      clearInterval(t)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [done])

  // 答えや開いている問題が変わったら保存する(提出した後は保存しない)
  useEffect(() => {
    if (!done) onSave?.(startedAt, answers, idx)
    // onSave は App が保存するだけなので、答えと位置の変化だけを見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, idx, done])

  // 問題を移ったら、問題文の先頭から読めるようにする。提出したら結果の先頭を出す
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [idx, done])

  const current = questions[idx]
  useChoiceKeys({
    q: current,
    chosen: answers.get(current.id) ?? [],
    onChange: (c) => setAnswers((m) => new Map(m).set(current.id, c)),
    onPrev: done ? undefined : () => setIdx((i) => Math.max(0, i - 1)),
    onNext: done ? undefined : () => setIdx((i) => Math.min(questions.length - 1, i + 1)),
    selectable: !done,
  })

  if (done) {
    const right = questions.filter((q) => isCorrect(q, answers.get(q.id) ?? []))
    const wrong = questions.filter((q) => !right.includes(q))
    const unansweredCount = questions.filter((q) => (answers.get(q.id)?.length ?? 0) === 0).length
    const actions = (
      <div className="actions">
        {wrong.length > 0 && (
          <button className="primary" onClick={() => onRetry(wrong)}>
            間違えた {wrong.length} 問を問題演習で解き直す
          </button>
        )}
        <button className={wrong.length > 0 ? '' : 'primary'} onClick={onExit}>
          問題演習に戻る
        </button>
      </div>
    )
    // 分野は試験と分野の番号の順に並べる(出題の順ではない)。表示は試験の名前(ITパスポートなど)にする
    const keyOf = (q: Question) => `${q.exam} ${q.domain}`
    const domains = [...new Set(questions.map(keyOf))].sort((x, y) => x.localeCompare(y, 'ja', { numeric: true }))
    return (
      <section className="page">
        <div className="page-head">
          <h2>結果</h2>
        </div>
        <p className="result-score">
          <strong>{right.length}</strong> / {questions.length} 問正解({Math.round((right.length / questions.length) * 100)}%)
        </p>
        {unansweredCount > 0 && (
          <p className="note">未解答の {unansweredCount} 問は不正解として採点しますが、履歴と復習の予定には入れません。</p>
        )}
        <h3 className="section-title">分野ごとの正解</h3>
        <ul className="plain result-domains">
          {domains.map((d) => {
            const qs = questions.filter((q) => keyOf(q) === d)
            const q0 = qs[0]
            return (
              <li key={d}>
                <span>
                  {examLabel(q0.exam)} {q0.domain} {q0.domainTitle}
                </span>
                <span className="count">
                  {qs.filter((q) => right.includes(q)).length} / {qs.length}
                </span>
              </li>
            )
          })}
        </ul>
        {actions}
        <h3 className="section-title">解答と解説</h3>
        {questions.map((q) => (
          <div key={q.id} className="review question-page">
            <QuestionView q={q} chosen={answers.get(q.id) ?? []} onChange={() => {}} revealed />
          </div>
        ))}
        {actions}
      </section>
    )
  }

  const q = questions[idx]
  const answered = (x: Question) => (answers.get(x.id)?.length ?? 0) > 0
  const unanswered = questions.filter((x) => !answered(x)).length

  return (
    <section className="page question-page">
      <div className="bar">
        <span className="count-label">
          {idx + 1} / {questions.length} 問目
        </span>
        <span className={remaining < 60 ? 'timer low' : 'timer'}>残り {mmss(remaining)}</span>
        <button className="link solo" disabled={aborting} onClick={() => setAborting(true)}>
          中止(記録しない)
        </button>
      </div>
      {aborting && (
        <p className="confirm">
          答えを捨てて中止しますか。
          <button className="danger" onClick={abort}>
            中止する
          </button>
          <button onClick={() => setAborting(false)}>続ける</button>
        </p>
      )}
      <QuestionView
        key={q.id}
        q={q}
        chosen={answers.get(q.id) ?? []}
        onChange={(c) => setAnswers((m) => new Map(m).set(q.id, c))}
        revealed={false}
      />
      {submitting && (
        <p className="confirm">
          未解答が {unanswered} 問あります。提出しますか。
          <button className="primary" onClick={finish}>
            提出する
          </button>
          <button onClick={() => setSubmitting(false)}>続ける</button>
        </p>
      )}
      <div className="actions sticky-actions">
        <button disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
          前へ
        </button>
        <button disabled={idx === questions.length - 1} onClick={() => setIdx(idx + 1)}>
          次へ
        </button>
        {/* 確かめている間は、確認の「提出する」だけを塗りにする(塗りは 1 画面に 1 つ) */}
        <button
          className={submitting ? '' : 'primary'}
          disabled={submitting}
          onClick={() => (unanswered > 0 ? setSubmitting(true) : finish())}>
          提出する(未解答 {unanswered})
        </button>
      </div>
      <p className="key-hint meta">
        {q.kind === 'input'
          ? 'キーボード: ← → で前後の問題に移る(答えの入力欄では、文字の先頭で ←、末尾で →)'
          : `キーボード: 1〜${q.choices.length} か A〜${q.choices[q.choices.length - 1]?.key} で選び、← → で前後の問題に移る`}
      </p>
      <div className="grid">
        {questions.map((x, i) => (
          <button
            key={x.id}
            className={['cell', i === idx && 'cur', answered(x) && 'ans'].filter(Boolean).join(' ')}
            onClick={() => setIdx(i)}
            aria-label={`問題 ${i + 1}${answered(x) ? '(解答済み)' : ''}`}>
            {i + 1}
          </button>
        ))}
      </div>
    </section>
  )
}
