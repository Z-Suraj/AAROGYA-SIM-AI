import { useMemo } from 'react'
import { useAtlas, index, selectionBounds, systemBlurb, partsOfConcepts, pinOf } from '../store.js'
import { SYSTEMS, SYSTEM_BY_ID, REGION_BY_ID, pretty } from '../data.js'
import { BODIES } from '../bodies.js'
import { ORGANS } from '../organs.js'
import { MOTION, REDUCED } from '../motion.js'
import Icon from './Icon.jsx'
import { hasSimulation } from '../engine/simulations.js'
import SimulationControls from '../modules/SimulationControls.jsx'

function Facts({ rows }) {
  return (
    <section className="block">
      <h2>Key facts</h2>
      <dl className="facts">
        {rows.map(([icon, k, v]) => (
          <div className="fact" key={k}>
            <Icon name={icon} size={19} />
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function sizeLabel(partIds) {
  const [min, max] = selectionBounds(partIds)
  const d = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) * 100
  return d >= 10 ? `≈ ${Math.round(d)} cm` : `≈ ${d.toFixed(1)} cm`
}

// BodyParts3D says "Left femur"; the female set also writes "eye L" and "cerebral aqueduct (left)".
function sideOf(name) {
  if (/^left\b/i.test(name) || /\sL$|\(left\)$/.test(name)) return 'Left'
  if (/^right\b/i.test(name) || /\sR$|\(right\)$/.test(name)) return 'Right'
  return 'Midline / both'
}

const millions = (n) => `${(n / 1e6).toFixed(2)} million`

function Overview() {
  const ready = useAtlas((s) => s.ready)
  const body = BODIES[useAtlas((s) => s.body)]
  const m = ready ? index.meta : null
  const n = (v) => (m ? v.toLocaleString('en') : '…')
  return (
    <>
      <div className="eyebrow">{body.eyebrow}</div>
      <h1 className="title">The Human Body</h1>
      <div className="tags"><span>AAROGYA SIM AI</span><span>{m ? `${m.systems} systems` : body.label}</span><span>Educational</span></div>
      <p className="lede">
        A full-body anatomy explorer that runs in your browser. Turn the body, peel back layers by system
        and click any structure — a bone, a vessel, a nerve — to learn what it is and where it sits.
      </p>
      {body.note && <p className="note">{body.note}</p>}
      <Facts rows={[
        ['cube', 'Structures', n(m?.parts)],
        ['layers', 'Systems', n(m?.systems)],
        ['spark', 'Named concepts', n(m?.concepts)],
        ['ruler', 'Triangles', m ? millions(m.triangles) : '…'],
        ['link', 'Source', body.source],
      ]} />
      <section className="block">
        <h2>How to explore</h2>
        <ul className="howto">
          <li><b>Drag</b> to orbit · <b>scroll</b> to zoom · <b>right-drag</b> to pan</li>
          <li><b>Click</b> a structure to inspect it</li>
          <li>Use the <Icon name="eye" size={15} /> toggles to show or hide systems, or <b>Opacity</b> to fade them</li>
          <li>Pick a <b>region</b> to study the head, trunk or limbs on their own</li>
          <li><Icon name="explode" size={15} /> <b>Explode</b> spreads the pieces apart; <Icon name="tag" size={15} /> pins labels</li>
        </ul>
      </section>
    </>
  )
}

function SystemView({ id }) {
  const s = SYSTEM_BY_ID[id]
  const ready = useAtlas((st) => st.ready)
  const body = useAtlas((st) => st.body)
  const count = useMemo(() => [...index.parts.values()].filter((p) => p.system === id).length, [id, ready])
  const examples = useMemo(() => {
    const names = new Set()
    for (const p of index.parts.values()) {
      if (p.system !== id) continue
      names.add(p.name.replace(/^(left|right) /i, ''))
      if (names.size >= 8) break
    }
    return [...names]
  }, [id, ready])
  const selectConcept = useAtlas.getState().selectConcept
  return (
    <>
      <div className="eyebrow">{s.latin}</div>
      <h1 className="title">{s.name}</h1>
      <div className="tags"><span>Body system</span><span>{count} structures</span></div>
      <p className="lede">{systemBlurb(id, body)}</p>
      <section className="block">
        <h2>Start with</h2>
        <div className="chips">
          {examples.map((n) => (
            <button key={n} className="chip" onClick={() => {
              const c = index.concepts.get(n.toLowerCase())
              if (c) selectConcept(n)
              else {
                const p = [...index.parts.values()].find((x) => x.name.toLowerCase().endsWith(n.toLowerCase()))
                if (p) useAtlas.getState().selectPart(p.id)
              }
            }}>{pretty(n)}</button>
          ))}
        </div>
      </section>
    </>
  )
}

const REGION_STARTS = {
  head: ['skull', 'brain', 'mandible', 'left eyeball', 'hyoid bone'],
  trunk: ['heart', 'right lung', 'liver', 'stomach', 'rib cage', 'right kidney', 'uterus'],
  upper: ['humerus', 'radius', 'ulna', 'scapula', 'clavicle'],
  lower: ['femur', 'tibia', 'patella', 'fibula', 'calcaneus'],
}

function RegionView({ id }) {
  const r = REGION_BY_ID[id]
  const ready = useAtlas((s) => s.ready)
  const { selectConcept, showAll } = useAtlas.getState()
  const bySystem = useMemo(() => {
    const c = {}
    for (const pid of index.regionParts.get(id) ?? []) {
      const sys = index.parts.get(pid).system
      c[sys] = (c[sys] ?? 0) + 1
    }
    return SYSTEMS.filter((s) => c[s.id]).map((s) => [s, c[s.id]]).sort((a, b) => b[1] - a[1])
  }, [id, ready])
  const total = bySystem.reduce((n, [, k]) => n + k, 0)
  const top = bySystem[0]?.[1] ?? 1
  const starts = REGION_STARTS[id].filter((n) => partsOfConcepts([n]).length)
  return (
    <>
      <div className="eyebrow-row">
        <div className="eyebrow">{r.latin}</div>
        <button className="icon-btn ghost" onClick={showAll} aria-label="Back to the whole body" title="Whole body">
          <Icon name="close" size={17} />
        </button>
      </div>
      <h1 className="title">{r.name}</h1>
      <div className="tags"><span>Body region</span><span>{total.toLocaleString()} structures</span></div>
      <p className="lede">{r.blurb}</p>
      {starts.length > 0 && (
        <section className="block">
          <h2>Start with</h2>
          <div className="chips">
            {starts.map((n) => <button key={n} className="chip" onClick={() => selectConcept(n)}>{pretty(n)}</button>)}
          </div>
        </section>
      )}
      <section className="block">
        <h2>By system</h2>
        <ul className="bars">
          {bySystem.map(([s, k]) => (
            <li key={s.id} style={{ '--c': s.color }}>
              <span className="bar-name">{s.name}</span>
              <span className="bar-track"><span style={{ transform: `scaleX(${k / top})` }} /></span>
              <span className="bar-val">{k}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function SelectionView({ sel }) {
  const { selectConcept, clearSelection, toggleIsolate, togglePin } = useAtlas.getState()
  const isolate = useAtlas((s) => s.isolate)
  const pinKey = pinOf(sel).key
  const pinned = useAtlas((s) => s.pins.some((p) => p.key === pinKey))
  const system = SYSTEM_BY_ID[sel.system]
  const first = index.parts.get(sel.partIds[0])
  const f = sel.featured

  const partOf = useMemo(() => {
    if (sel.kind !== 'part') return []
    return (index.partConcepts.get(sel.partIds[0]) ?? [])
      .filter((c) => c.name.toLowerCase() !== sel.name.toLowerCase() && c.elements.length > 1)
      .slice(0, 6)
  }, [sel])

  const facts = f
    ? [...f.facts, ['ruler', 'Model size', sizeLabel(sel.partIds)]]
    : [
        ['layers', 'System', system?.name ?? sel.system],
        ['pin', 'Region', first ? REGION_BY_ID[index.partRegion.get(first.id)].name : '—'],
        ['side', 'Side', sideOf(sel.name)],
        ['ruler', 'Model size', sizeLabel(sel.partIds)],
        ['cube', 'Meshes', sel.partIds.length.toLocaleString()],
      ]

  return (
    <>
      <div className="eyebrow-row">
        <div className="eyebrow">{f ? f.latin : system?.name}</div>
        <span className="eyebrow-actions">
          <button className={`icon-btn ghost ${pinned ? 'is-on' : ''}`} onClick={() => togglePin(sel)} aria-pressed={pinned}
            aria-label={pinned ? 'Unpin label' : 'Pin a label on the body'} title={pinned ? 'Unpin label' : 'Pin label'}>
            <Icon name="tag" size={17} />
          </button>
          <button className="icon-btn ghost" onClick={clearSelection} aria-label="Clear selection" title="Clear">
            <Icon name="close" size={17} />
          </button>
        </span>
      </div>
      <h1 className={`title ${sel.name.length > 22 ? 'is-long' : ''}`}>{sel.name}</h1>
      <div className="tags">
        {(f?.tags ?? [system?.name, sel.kind === 'concept' ? 'Group' : 'Structure']).map((t) => <span key={t}>{t}</span>)}
      </div>
      <p className="lede">{f ? f.text : systemBlurb(sel.system)}</p>
      <Facts rows={facts} />
      {partOf.length > 0 && (
        <section className="block">
          <h2>Part of</h2>
          <div className="chips">
            {partOf.map((c) => (
              <button key={c.id} className="chip" onClick={() => selectConcept(c.name)}>{pretty(c.name)}</button>
            ))}
          </div>
        </section>
      )}
      <button className={`detail-card ${isolate ? 'is-on' : ''}`} onClick={toggleIsolate}>
        <span className="detail-swatch" style={{ '--c': system?.color ?? '#b9605a' }} />
        <span className="detail-text">
          <b>{isolate ? 'Back to full body' : 'Close-up detail'}</b>
          <small>{isolate ? 'Bring every visible layer back around this structure.' : 'Isolate this structure and study it on its own from every angle.'}</small>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    </>
  )
}

function OrganPanel({ sel }) {
  const organ = ORGANS[sel.organKey]
  const model = organ.model
  const structureId = useAtlas((s) => s.structureId)
  const phase = useAtlas((s) => s.organPhase)
  const organError = useAtlas((s) => s.organError)
  const organMode = useAtlas((s) => s.organMode)
  const { clearSelection, selectStructure, setOrganMode } = useAtlas.getState()
  const simSupported = hasSimulation(sel.organKey)

  const groups = useMemo(() => {
    const byGroup = new Map()
    for (const s of model.structures) {
      if (!byGroup.has(s.group)) byGroup.set(s.group, [])
      byGroup.get(s.group).push(s)
    }
    return [...byGroup]
  }, [model])
  const structure = model.structures.find((s) => s.id === structureId)
  const ready = phase === 'detail'

  return (
    <>
      <div className="eyebrow-row">
        <button className="back-btn" onClick={clearSelection} aria-label="Back to the whole body">
          <Icon name="arrow" size={15} className="flip" /> Body
        </button>
        <div className="eyebrow">{organ.latin}</div>
      </div>
      <h1 className="title">{organ.title}</h1>
      <div className="tags">{organ.tags.map((t) => <span key={t}>{t}</span>)}</div>
      {simSupported && (
        <div className="body-switch" role="tablist" aria-label="Organ view mode">
          <button role="tab" aria-selected={organMode === 'anatomy'} className={organMode === 'anatomy' ? 'is-on' : ''}
            onClick={() => setOrganMode('anatomy')}>
            Anatomy Mode
          </button>
          <button role="tab" aria-selected={organMode === 'simulation'} className={organMode === 'simulation' ? 'is-on' : ''}
            onClick={() => setOrganMode('simulation')}>
            Simulation Mode
          </button>
        </div>
      )}
      {simSupported && organMode === 'simulation' ? (
        <section className="block">
          <h2>Interactive simulation</h2>
          <SimulationControls organKey={sel.organKey} />
        </section>
      ) : (
        <p className="lede">{organ.text}</p>
      )}
      {structure && (
        <div className="structure-card" key={structure.id} style={{ '--c': structure.color }}>
          <div className="eyebrow">{structure.group}</div>
          <h3><span className="chip-dot" />{structure.label}</h3>
          <p>{structure.description}</p>
        </div>
      )}
      {organError && <p className="organ-error">{organError}</p>}
      <section className="block">
        <h2>Structures</h2>
        <p className="hint">{ready ? 'Click the model, or a name below.' : 'Lifting the organ out of the body…'}</p>
        {groups.map(([group, list]) => (
          <div className="group" key={group}>
            <div className="group-name">{group}</div>
            <div className="chips">
              {list.map((s) => (
                <button key={s.id} className={`chip struct ${s.id === structureId ? 'is-on' : ''}`}
                  style={{ '--c': s.color }} disabled={!ready} aria-pressed={s.id === structureId}
                  onClick={() => selectStructure(s.id)}>
                  <span className="chip-dot" />{s.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
      <Facts rows={organ.facts} />
      <p className="credit">
        3D model: <a href={model.attribution.source} target="_blank" rel="noreferrer">{model.attribution.credit}</a>
        {' '}· prepared by OrganUI
      </p>
    </>
  )
}

function QuizPanel({ quiz }) {
  const { nextQuiz, endQuiz, startQuiz } = useAtlas.getState()
  const round = quiz.rounds[quiz.i]
  const total = quiz.rounds.length
  if (quiz.state === 'done') {
    const score = quiz.score
    const verdict = score >= total - 1 ? 'Anatomist’s eye.' : score >= total / 2 ? 'Solid work.' : 'A good start.'
    return (
      <>
        <div className="eyebrow">Quiz · finished</div>
        <h1 className="title">{verdict}</h1>
        <div className="quiz-score"><b>{score % 1 ? score.toFixed(1) : score}</b><span>/ {total}</span></div>
        <p className="lede">A first-try find scores a point, a second-try find half. Every round starts from the whole body.</p>
        <div className="quiz-actions">
          <button className="btn is-primary" onClick={startQuiz}>Play again</button>
          <button className="btn" onClick={endQuiz}>Back to the atlas</button>
        </div>
      </>
    )
  }
  const found = quiz.state === 'right' || quiz.state === 'reveal'
  return (
    <>
      <div className="eyebrow-row">
        <div className="eyebrow">Quiz · {quiz.i + 1} of {total}</div>
        <button className="icon-btn ghost" onClick={endQuiz} aria-label="End quiz" title="End quiz"><Icon name="close" size={17} /></button>
      </div>
      <div className="quiz-progress" aria-hidden="true"><span style={{ transform: `scaleX(${(quiz.i + (found ? 1 : 0)) / total})` }} /></div>
      <h1 className="title">Find the {round.title.toLowerCase()}</h1>
      <div className="tags">
        <span>{SYSTEM_BY_ID[round.system]?.latin}</span>
        <span>Score {quiz.score % 1 ? quiz.score.toFixed(1) : quiz.score}</span>
      </div>
      <p className="lede">Click it on the body. Drag to turn the body, scroll to come closer.</p>
      {quiz.state === 'wrong' && (
        <div className="quiz-note is-wrong" role="status">
          <b>Not quite{quiz.picked ? ` — that’s the ${quiz.picked.toLowerCase()}` : ''}.</b>
          <span>Hint: {round.hint}</span>
        </div>
      )}
      {quiz.state === 'right' && (
        <div className="quiz-note is-right" role="status"><b>Found it.</b><span>{round.hint}</span></div>
      )}
      {quiz.state === 'reveal' && (
        <div className="quiz-note" role="status">
          <b>Here it is.</b><span>{round.hint}</span>
        </div>
      )}
      {found && (
        <div className="quiz-actions">
          <button className="btn is-primary" onClick={nextQuiz} autoFocus>
            {quiz.i + 1 < total ? 'Next structure' : 'See your score'} <Icon name="arrow" size={16} />
          </button>
        </div>
      )}
    </>
  )
}

export default function Panel() {
  const selection = useAtlas((s) => s.selection)
  const focusSystem = useAtlas((s) => s.focusSystem)
  const revealAt = useAtlas((s) => s.revealAt)
  const quiz = useAtlas((s) => s.quiz)
  const region = useAtlas((s) => s.region)
  const key = quiz ? `quiz-${quiz.i}-${quiz.state === 'done'}` : selection
    ? selection.kind === 'organ' ? `organ-${selection.organKey}` : selection.name
    : focusSystem ?? (region ? `region-${region}` : 'overview')
  // Panel lines arrive one by one after the camera has landed (see MOTION.reveal).
  const style = {
    '--reveal-at': `${REDUCED ? 0 : revealAt}s`,
    '--reveal-stagger': `${REDUCED ? 0 : MOTION.reveal.stagger}s`,
    '--reveal-dur': `${REDUCED ? 0.01 : MOTION.reveal.duration}s`,
  }
  return (
    <aside className="panel" key={key} style={style}>
      {quiz ? <QuizPanel quiz={quiz} />
        : selection?.kind === 'organ' ? <OrganPanel sel={selection} />
        : selection ? <SelectionView sel={selection} />
        : focusSystem ? <SystemView id={focusSystem} />
        : region ? <RegionView id={region} /> : <Overview />}
    </aside>
  )
}
