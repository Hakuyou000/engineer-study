import { GUIDE_INTRO, GUIDE_STEPS, type GuideLink } from '../lib/guide'

interface Props {
  onOpen: (to: GuideLink) => void
}

/** おすすめの使い方。参考書と並べて使うことを前提に、毎日の進め方を示す。 */
export function GuideView({ onOpen }: Props) {
  return (
    <section className="card guide">
      <h2>使い方</h2>
      {GUIDE_INTRO.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <ol className="guide-steps">
        {GUIDE_STEPS.map((s, i) => (
          <li key={s.id} id={`guide-${s.id}`} className="toc-item">
            <h3>
              {i + 1}. {s.title}
            </h3>
            {s.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {s.links.length > 0 && (
              <div className="row-actions">
                {s.links.map((l) => (
                  <button key={l.to} className="quiet" onClick={() => onOpen(l.to)}>
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
