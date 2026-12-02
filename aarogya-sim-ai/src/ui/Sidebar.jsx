import { useMemo, useState } from 'react'
import { useAtlas, index } from '../store.js'
import { useSimStore } from '../simStore.js'
import casesData from '../data/virtualPatients.json'
import { SYSTEMS, REGIONS } from '../data.js'
import { BODIES, BODY_IDS } from '../bodies.js'
import { PROGRESS_COLORS, PROGRESS_LEVELS } from '../engine/adaptiveEngine.js'
import Icon from './Icon.jsx'
import ReportSidebar from '../modules/ReportSidebar.jsx'

const WORKSPACES = [
  { id: 'explorer', label: 'Anatomy Explorer', icon: 'compass' },
  { id: 'disease', label: 'Disease Simulation', icon: 'activity' },
  { id: 'patients', label: 'Virtual Patients', icon: 'stethoscope' },
  { id: 'reports', label: 'Report Visualizer', icon: 'fileText' },
  { id: 'assessment', label: 'Adaptive Assessment', icon: 'award' },
  { id: 'analytics', label: 'Learning Analytics', icon: 'barChart' },
]

function storedFolds() {
  try {
    return JSON.parse(localStorage.getItem('atlas-folds')) ?? {}
  } catch {
    return {}
  }
}

/** A sidebar group whose header folds it away; the folded state is remembered per browser. */
function Group({ id, title, folds, setFolds, aside, children }) {
  const open = !folds[id]
  const toggle = () => {
    const next = { ...folds, [id]: open }
    setFolds(next)
    try { localStorage.setItem('atlas-folds', JSON.stringify(next)) } catch {}
  }
  return (
    <div className={`nav-group ${open ? 'is-open' : ''}`}>
      <div className="nav-label">
        <button className="fold" onClick={toggle} aria-expanded={open}>
          <Icon name="chevDown" size={14} className="fold-chev" />
          {title}
        </button>
        {open && aside}
      </div>
      {open && children}
    </div>
  )
}

function OpacityRow({ system, value }) {
  const setOpacity = useAtlas((s) => s.setOpacity)
  return (
    <label className="opacity-row" style={{ '--c': system.color }}>
      <span className="sr-only">{system.name} opacity</span>
      <input type="range" min="0" max="1" step="0.05" value={value}
        onChange={(e) => setOpacity(system.id, Number(e.target.value))}
        style={{ '--p': `${value * 100}%` }} />
      <span className="opacity-val">{Math.round(value * 100)}%</span>
    </label>
  )
}

/** Male / female reference body. Switching reloads the scene with the other atlas. */
function BodySwitch() {
  const body = useAtlas((s) => s.body)
  const setBody = useAtlas((s) => s.setBody)
  return (
    <div className="body-switch" role="radiogroup" aria-label="Reference body">
      {BODY_IDS.map((id) => (
        <button key={id} role="radio" aria-checked={body === id} className={body === id ? 'is-on' : ''}
          onClick={() => setBody(id)}>
          {BODIES[id].label}
        </button>
      ))}
    </div>
  )
}

export default function Sidebar() {
  const ready = useAtlas((s) => s.ready)
  const visible = useAtlas((s) => s.visible)
  const focusSystem = useAtlas((s) => s.focusSystem)
  const region = useAtlas((s) => s.region)
  const selection = useAtlas((s) => s.selection)
  const quiz = useAtlas((s) => s.quiz)
  const opacityOpen = useAtlas((s) => s.opacityOpen)
  const layerOpacity = useAtlas((s) => s.layerOpacity)
  const workspace = useAtlas((s) => s.workspace)
  const simConfig = useAtlas((s) => s.simConfig)
  const learningProgressMode = useAtlas((s) => s.learningProgressMode)
  const { toggleSystem, showSystem, showAll, showRegion, openOrgan, startQuiz, toggleOpacityOpen, resetOpacity, setWorkspace, setSimConfig, setHelp, toggleLearningProgressMode } = useAtlas.getState()
  const diseaseTab = useSimStore((s) => s.diseaseTab)
  const setDiseaseTab = useSimStore((s) => s.setDiseaseTab)
  const activeCaseId = useSimStore((s) => s.activeCaseId)
  const setActiveCaseId = useSimStore((s) => s.setActiveCaseId)
  const activeCaseStep = useSimStore((s) => s.activeCaseStep)
  const setActiveCaseStep = useSimStore((s) => s.setActiveCaseStep)
  const completedCases = useSimStore((s) => s.completedCases)
  const patientSystemFilter = useSimStore((s) => s.patientSystemFilter)
  const setPatientSystemFilter = useSimStore((s) => s.setPatientSystemFilter)
  const [folds, setFolds] = useState(storedFolds)

  const activeCase = casesData.find((c) => c.id === activeCaseId) ?? casesData[0]
  const filteredCases = patientSystemFilter === 'All'
    ? casesData
    : casesData.filter((c) => c.topic === patientSystemFilter)

  const counts = useMemo(() => {
    const c = {}
    for (const p of index.parts.values()) c[p.system] = (c[p.system] ?? 0) + 1
    return c
  }, [ready])

  const homeActive = !focusSystem && !region && !selection && !quiz
  const featuredActive = selection?.kind === 'organ' && selection.organKey === 'heart'
  const faded = Object.values(layerOpacity).some((v) => v < 1)

  return (
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setWorkspace('explorer'); showAll() }}>
        <span>AAROGYA SIM AI</span>
        <small className="brand-tag">Intelligence Meets Human Anatomy</small>
      </a>
      {workspace === 'explorer' && <BodySwitch />}
      <nav className="side-nav" aria-label="Workspaces and body systems">
        <Group id="workspaces" title="Workspaces" folds={folds} setFolds={setFolds}>
          {WORKSPACES.map((w) => (
            <button
              key={w.id}
              className={`nav-row ${workspace === w.id ? 'is-active' : ''}`}
              onClick={() => setWorkspace(w.id)}
            >
              <Icon name={w.icon} size={17} />
              <span className="nav-text"><span className="nav-title">{w.label}</span></span>
            </button>
          ))}
        </Group>

        {workspace === 'explorer' && (
          <>
            <button className={`nav-row ${homeActive ? 'is-active' : ''}`} onClick={showAll}>
              <Icon name="home" />
              <span className="nav-text"><span className="nav-title">Whole body</span></span>
            </button>
            <button className={`nav-row ${featuredActive ? 'is-active' : ''}`} onClick={() => openOrgan('heart')}>
              <Icon name="star" />
              <span className="nav-text"><span className="nav-title">Featured</span></span>
            </button>
            <button className={`nav-row ${quiz ? 'is-active' : ''}`} onClick={startQuiz} disabled={!ready}>
              <Icon name="target" />
              <span className="nav-text"><span className="nav-title">Quiz yourself</span></span>
            </button>
          </>
        )}

        <div className="nav-scroll">
          {workspace === 'explorer' && (
            <>
              <Group id="regions" title="Regions" folds={folds} setFolds={setFolds}>
                <div className="region-grid">
                  {REGIONS.map((r) => (
                    <button key={r.id} className={`region-btn ${region === r.id ? 'is-active' : ''}`} disabled={!ready}
                      onClick={() => showRegion(r.id)} aria-pressed={region === r.id}>
                      <Icon name={r.icon} size={18} />
                      <span>{r.name}</span>
                    </button>
                  ))}
                </div>
              </Group>
              <Group id="systems" title="Systems" folds={folds} setFolds={setFolds}
                aside={
                  <span className="nav-aside">
                    {faded && opacityOpen && (
                      <button className="mini-btn is-icon" onClick={resetOpacity} aria-label="Reset opacity" data-tip="Reset all to 100%">
                        <Icon name="rotL" size={13} />
                      </button>
                    )}
                    <button className={`mini-btn ${opacityOpen ? 'is-on' : ''}`} onClick={toggleOpacityOpen} aria-pressed={opacityOpen}
                      data-tip="Fade each layer">
                      <Icon name="sliders" size={14} /> Opacity
                    </button>
                  </span>
                }>
                {/* Only the systems this body has; while it loads, everything but the pregnancy set. */}
                {SYSTEMS.filter((s) => (ready ? counts[s.id] : s.id !== 'pregnancy')).map((s) => {
                  const on = visible.has(s.id)
                  return (
                    <div key={s.id} className={`system-wrap ${on ? '' : 'is-off'}`}>
                      <div className={`nav-row system-row ${focusSystem === s.id ? 'is-active' : ''}`}>
                        <button className="system-main" onClick={() => showSystem(s.id)}>
                          <span className="swatch" style={{ '--c': s.color, opacity: on ? Math.max(0.25, layerOpacity[s.id] ?? 1) : undefined }} />
                          <span className="nav-text">
                            <span className="nav-title">{s.name}</span>
                            <span className="nav-sub">{counts[s.id] ? `${counts[s.id]} structures` : '—'}</span>
                          </span>
                        </button>
                        <button className="eye" onClick={() => toggleSystem(s.id)}
                          aria-label={`${on ? 'Hide' : 'Show'} ${s.name}`} title={on ? 'Hide layer' : 'Show layer'}>
                          <Icon name={on ? 'eye' : 'eyeOff'} size={17} />
                        </button>
                      </div>
                      {opacityOpen && on && <OpacityRow system={s} value={layerOpacity[s.id] ?? 1} />}
                    </div>
                  )
                })}
              </Group>
            </>
          )}

          {workspace === 'disease' && (
            <>
              <div className="nav-label">Simulation Modules</div>
              {[
                { id: 'cardio', label: 'Cardiovascular', sub: 'Heart & blood flow', icon: 'heart' },
                { id: 'respiratory', label: 'Respiratory', sub: 'Lungs & airflow', icon: 'flow' },
                { id: 'neurology', label: 'Neurology', sub: 'Brain region overlay', icon: 'spark' },
                { id: 'renal', label: 'Renal', sub: 'Kidney stone concept', icon: 'layers' },
                { id: 'hepatic', label: 'Hepatic', sub: 'Fatty liver concept', icon: 'cube' },
              ].map((m) => (
                <button key={m.id} className={`nav-row ${diseaseTab === m.id ? 'is-active' : ''}`} onClick={() => setDiseaseTab(m.id)}>
                  <Icon name={m.icon} size={17} />
                  <span className="nav-text">
                    <span className="nav-title">{m.label}</span>
                    <span className="nav-sub">{m.sub}</span>
                  </span>
                </button>
              ))}
              <div className="nav-label">Comparison Mode</div>
              <div className="body-switch" role="group" aria-label="Simulation comparison">
                <button className={simConfig.mode === 'normal' ? 'is-on' : ''} onClick={() => setSimConfig({ mode: 'normal', rateMultiplier: 1 })}>Normal</button>
                <button className={simConfig.mode === 'abnormal' ? 'is-on' : ''} onClick={() => setSimConfig({ mode: 'abnormal', rateMultiplier: diseaseTab === 'neurology' ? 1 : 1.5 })}>Illustrative</button>
              </div>
              {diseaseTab !== 'neurology' && (
                <button className="nav-row" onClick={() => setSimConfig({ playing: !simConfig.playing })}>
                  <Icon name={simConfig.playing ? 'pause' : 'play'} size={17} />
                  <span className="nav-text"><span className="nav-title">{simConfig.playing ? 'Pause motion' : 'Play motion'}</span></span>
                </button>
              )}
            </>
          )}

          {workspace === 'patients' && (
            <>
              <div className="nav-label">System Filter</div>
              <div className="chips side-chips">
                {['All', 'Cardiovascular', 'Respiratory', 'Neurology'].map((sys) => (
                  <button
                    key={sys}
                    className={`chip ${patientSystemFilter === sys ? 'is-active' : ''}`}
                    onClick={() => setPatientSystemFilter(sys)}
                  >
                    {sys}
                  </button>
                ))}
              </div>

              <div className="nav-label">Educational Cases</div>
              {filteredCases.map((c) => {
                const done = completedCases[c.id]
                return (
                  <button key={c.id} className={`nav-row ${c.id === activeCase.id ? 'is-active' : ''}`} onClick={() => setActiveCaseId(c.id)}>
                    <Icon name="stethoscope" size={16} />
                    <span className="nav-text">
                      <span className="nav-title">{c.topic}</span>
                      <span className="nav-sub">
                        {c.difficulty} · {done ? `Completed (${done.score}/${done.total})` : 'Not completed'}
                      </span>
                    </span>
                  </button>
                )
              })}

              <div className="nav-label">Fictional Patient Profile</div>
              <p className="side-note">
                <b>{activeCase.patient.name}</b> · {activeCase.patient.age}y {activeCase.patient.sex}
                <br />
                <span>{activeCase.badge}</span>
              </p>

              <div className="nav-label">6-Stage Progression</div>
              {activeCase.stages.map((st, idx) => (
                <button
                  key={st.stageNumber}
                  className={`nav-row ${activeCaseStep === idx ? 'is-active' : ''}`}
                  onClick={() => setActiveCaseStep(idx)}
                >
                  <Icon name={idx < activeCaseStep ? 'check' : 'target'} size={15} />
                  <span className="nav-text">
                    <span className="nav-title">{st.title}</span>
                  </span>
                </button>
              ))}

              <div className="side-stage-btns">
                <button
                  className="chip"
                  disabled={activeCaseStep === 0}
                  onClick={() => setActiveCaseStep(Math.max(0, activeCaseStep - 1))}
                >
                  Prev
                </button>
                <button
                  className="chip"
                  disabled={activeCaseStep >= activeCase.stages.length - 1}
                  onClick={() => setActiveCaseStep(Math.min(activeCase.stages.length - 1, activeCaseStep + 1))}
                >
                  Next
                </button>
                <button className="chip" onClick={() => setActiveCaseStep(0)}>
                  Reset
                </button>
              </div>
            </>
          )}

          {workspace === 'reports' && <ReportSidebar />}

          {(workspace === 'assessment' || workspace === 'analytics') && (
            <div className="side-context">
              <div className="nav-label">Active Workspace</div>
              <p className="side-note">
                {workspace === 'assessment' && 'Topic-based clinical & anatomical questions. Weak topics are prioritized from your actual quiz results.'}
                {workspace === 'analytics' && 'Real-time progress, accuracy, and completed virtual patient cases persisted locally.'}
              </p>
              <button className="nav-row" onClick={() => setWorkspace('explorer')}>
                <Icon name="compass" size={16} />
                <span className="nav-text"><span className="nav-title">Back to Anatomy Explorer</span></span>
              </button>
              <div className="nav-label">3D Mastery Map</div>
              <button className={`nav-row ${learningProgressMode ? 'is-active' : ''}`} onClick={toggleLearningProgressMode} disabled={!ready}>
                <Icon name="layers" size={16} />
                <span className="nav-text">
                  <span className="nav-title">Learning Progress Mode</span>
                  <span className="nav-sub">{learningProgressMode ? 'On · Restorable' : 'Off · Original colors'}</span>
                </span>
              </button>
              {learningProgressMode && (
                <div className="side-legend">
                  {Object.entries(PROGRESS_LEVELS).map(([, label]) => (
                    <div key={label} className="side-legend-row">
                      <span className="swatch" style={{ '--c': PROGRESS_COLORS[label] }} />
                      <span>{label}</span>
                    </div>
                  ))}
                  <p className="side-note" style={{ margin: '6px 0 0' }}>Represents educational progress only, not physical health.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {workspace === 'explorer' && (
        <div className="feature-card">
          <div className="eyebrow">Featured structure</div>
          <div className="feature-art" aria-hidden="true">
            <svg viewBox="0 0 120 80">
              <path d="M60 70C30 50 18 36 18 24a16 16 0 0 1 30-8c4 6 8 6 12 0a16 16 0 0 1 30 8c0 12-12 26-30 46z"
                fill="#b9605a" opacity=".9" />
              <path d="M48 14c4-8 8-10 12-10M70 12c2-6 6-9 10-9" stroke="#8f3f3a" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <h3>A rhythm that never rests.</h3>
          <p>Four chambers, two circuits and around 100,000 beats every day.</p>
          <button className="link-btn" disabled={!ready} onClick={() => openOrgan('heart')}>
            Explore the heart <Icon name="arrow" size={16} />
          </button>
        </div>
      )}

      <footer className="side-foot">
        <button className="sim-inline-btn" onClick={() => setHelp(true)}>About &amp; Credits</button>
        <span>Educational use only</span>
      </footer>
    </aside>
  )
}
