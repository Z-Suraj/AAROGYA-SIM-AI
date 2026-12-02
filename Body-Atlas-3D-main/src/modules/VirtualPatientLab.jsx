import { useEffect, useMemo, useState } from 'react'
import casesData from '../data/virtualPatients.json'
import {
  mapAnatomicalEntity,
  focusEntityIn3D,
  directorOverview,
  directorSystem,
  prevCameraView,
  nextCameraView,
  canPrevView,
  canNextView,
} from '../engine/anatomyMapper.js'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { ORGANS } from '../organs.js'
import Icon from '../ui/Icon.jsx'

export default function VirtualPatientLab() {
  const ready = useAtlas((s) => s.ready)
  const structureId = useAtlas((s) => s.structureId)
  const organKey = useAtlas((s) => (s.selection?.kind === 'organ' ? s.selection.organKey : null))
  const setWorkspace = useAtlas((s) => s.setWorkspace)
  const setOrganMode = useAtlas((s) => s.setOrganMode)
  const setSimConfig = useAtlas((s) => s.setSimConfig)
  const openOrgan = useAtlas((s) => s.openOrgan)

  const activeCaseId = useSimStore((s) => s.activeCaseId)
  const setActiveCaseId = useSimStore((s) => s.setActiveCaseId)
  const stageIdx = useSimStore((s) => s.activeCaseStep)
  const setStageIdx = useSimStore((s) => s.setActiveCaseStep)
  const completedCases = useSimStore((s) => s.completedCases)
  const recordAnswer = useSimStore((s) => s.recordAnswer)
  const recordIdentification = useSimStore((s) => s.recordIdentification)
  const completeCase = useSimStore((s) => s.completeCase)
  const addLearningTime = useSimStore((s) => s.addLearningTime)

  const [answersByCase, setAnswersByCase] = useState({})
  const [idResultsByCase, setIdResultsByCase] = useState({})
  const [armedTaskIdx, setArmedTaskIdx] = useState(null)
  const [activeFinding, setActiveFinding] = useState(null)
  const [lastMapped, setLastMapped] = useState(null)

  const activeCase = casesData.find((c) => c.id === activeCaseId) ?? casesData[0]
  const currentStage = activeCase.stages[stageIdx] ?? activeCase.stages[0]
  const caseAnswers = answersByCase[activeCase.id] ?? {}
  const caseIdResults = idResultsByCase[activeCase.id] ?? {}

  // Track real learning time while inside Virtual Patient Lab
  useEffect(() => {
    const id = setInterval(() => addLearningTime(10), 10000)
    return () => clearInterval(id)
  }, [addLearningTime])

  // Pre-compute validated mappings for all case findings
  const mappedFindings = useMemo(() => {
    return activeCase.findings.map((f) => ({
      ...f,
      mapped: mapAnatomicalEntity(f.entity, f.context),
    }))
  }, [activeCase])

  // Synchronize 3D scene & Intelligent Camera Director with stage progression
  useEffect(() => {
    if (!ready || !currentStage) return
    setArmedTaskIdx(null)

    if (currentStage.cameraMode === 'overview') {
      setLastMapped(null)
      directorOverview()
      return
    }
    if (currentStage.cameraMode === 'system') {
      setLastMapped(null)
      directorSystem(activeCase.systemId)
      return
    }
    if (currentStage.focusEntity) {
      const m = mapAnatomicalEntity(currentStage.focusEntity, activeCase.topic)
      setLastMapped(m)
      if (currentStage.activateSimulation) {
        setSimConfig({ mode: activeCase.simulationRef?.mode ?? 'abnormal', playing: true })
        focusEntityIn3D(m, { simulation: true })
      } else {
        focusEntityIn3D(m, { simulation: false })
      }
    }
  }, [activeCaseId, stageIdx, ready])

  // Listen for 3D structure clicks when a Type B Identification Task is armed
  useEffect(() => {
    if (armedTaskIdx === null || !structureId) return
    const task = activeCase.identificationTasks[armedTaskIdx]
    if (!task || organKey !== task.organKey) return

    const isCorrect = structureId === task.expectedStructureId
    const pickedMeta = ORGANS[organKey]?.model?.structures?.find((s) => s.id === structureId)
    const pickedLabel = pickedMeta?.label ?? structureId

    setIdResultsByCase((prev) => ({
      ...prev,
      [activeCase.id]: {
        ...(prev[activeCase.id] ?? {}),
        [task.id]: { isCorrect, pickedLabel },
      },
    }))
    recordIdentification({
      topic: activeCase.topic,
      expectedLabel: task.expectedLabel,
      pickedLabel,
      isCorrect,
      caseTitle: activeCase.title,
    })
    setArmedTaskIdx(null)

    // Highlight expected structure after an incorrect attempt
    if (!isCorrect) {
      setTimeout(() => {
        useAtlas.setState({ structureId: task.expectedStructureId })
      }, 650)
    }
  }, [structureId, organKey, armedTaskIdx])

  // Clicking a highlighted 3D structure reveals its associated case finding
  const matchingFinding = mappedFindings.find(
    (f) => f.mapped?.structureId && f.mapped.structureId === structureId
  )

  const handleMcqAnswer = (qIdx, optIdx) => {
    if (caseAnswers[qIdx] !== undefined) return
    const q = activeCase.questions[qIdx]
    const isCorrect = optIdx === q.answer
    const nextCaseAnswers = { ...caseAnswers, [qIdx]: optIdx }

    setAnswersByCase((prev) => ({ ...prev, [activeCase.id]: nextCaseAnswers }))

    if (q.focusEntity && ready) {
      const m = mapAnatomicalEntity(q.focusEntity, activeCase.topic)
      setLastMapped(m)
      focusEntityIn3D(m)
    }

    recordAnswer({
      topic: activeCase.topic,
      question: q.q,
      chosen: q.options[optIdx],
      correctAnswer: q.options[q.answer],
      isCorrect,
      source: `Virtual Patient: ${activeCase.title}`,
    })

    const answeredCount = activeCase.questions.filter((_, i) => nextCaseAnswers[i] !== undefined).length
    if (answeredCount === activeCase.questions.length) {
      const score = activeCase.questions.reduce(
        (acc, item, i) => acc + (nextCaseAnswers[i] === item.answer ? 1 : 0),
        0
      )
      completeCase({
        caseId: activeCase.id,
        title: activeCase.title,
        score,
        total: activeCase.questions.length,
        topic: activeCase.topic,
      })
    }
  }

  const retryAssessment = () => {
    setAnswersByCase((prev) => ({ ...prev, [activeCase.id]: {} }))
    setIdResultsByCase((prev) => ({ ...prev, [activeCase.id]: {} }))
    setArmedTaskIdx(null)
    setStageIdx(4)
  }

  const startAnotherCase = () => {
    const idx = casesData.findIndex((c) => c.id === activeCase.id)
    const nextCase = casesData[(idx + 1) % casesData.length]
    setActiveCaseId(nextCase.id)
  }

  const mcqAnswered = activeCase.questions.filter((_, i) => caseAnswers[i] !== undefined).length
  const mcqCorrect = activeCase.questions.reduce(
    (acc, item, i) => acc + (caseAnswers[i] === item.answer ? 1 : 0),
    0
  )
  const idTasks = activeCase.identificationTasks ?? []
  const idAnswered = idTasks.filter((t) => caseIdResults[t.id] !== undefined).length
  const idCorrect = idTasks.filter((t) => caseIdResults[t.id]?.isCorrect).length
  const savedCompletion = completedCases[activeCase.id]

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow">{activeCase.topic} · {activeCase.difficulty} · {activeCase.badge}</div>
      <h1 className="title">{activeCase.title}</h1>
      <div className="tags">
        <span>{currentStage.title}</span>
        <span>{savedCompletion ? `Completed ${savedCompletion.score}/${savedCompletion.total}` : `${stageIdx + 1} / ${activeCase.stages.length}`}</span>
      </div>

      {/* Intelligent Camera Director Bar */}
      <div className="sim-director-bar">
        <button className="chip" disabled={!ready} onClick={directorOverview} title="Whole-body overview">
          Overview
        </button>
        <button className="chip" disabled={!ready || !canPrevView()} onClick={prevCameraView} title="Previous camera view">
          Prev view
        </button>
        <button className="chip" disabled={!ready || !canNextView()} onClick={nextCameraView} title="Next camera view">
          Next view
        </button>
      </div>

      <p className="lede">{currentStage.summary}</p>

      {/* Stage 1: Case Introduction */}
      {stageIdx === 0 && (
        <>
          <section className="block">
            <h2>Fictional patient</h2>
            <p className="note">
              <b>{activeCase.patient.name}</b> ({activeCase.patient.age} yrs, {activeCase.patient.sex}): {activeCase.patient.presentation}
            </p>
          </section>
          <section className="block">
            <h2>Learning objectives</h2>
            <ul className="howto">
              {activeCase.learningObjectives.map((obj, i) => <li key={i}>{obj}</li>)}
            </ul>
          </section>
        </>
      )}

      {/* Stage 2 & 3: Educational History + Anatomical Evidence Mapping */}
      {(stageIdx === 1 || stageIdx === 2) && (
        <>
          <section className="block">
            <h2>Educational history</h2>
            <p className="note">{activeCase.history}</p>
          </section>
          <section className="block">
            <h2>Anatomical evidence mapping</h2>
            <p className="hint">Click a finding to map and focus it on the 3D model.</p>
            <div className="sim-mcq-stack">
              {mappedFindings.map((f) => {
                const isSelected = activeFinding?.id === f.id || matchingFinding?.id === f.id
                return (
                  <button
                    key={f.id}
                    className={`sim-opt ${isSelected ? 'is-ok' : ''}`}
                    disabled={!ready}
                    onClick={() => {
                      setActiveFinding(f)
                      setLastMapped(f.mapped)
                      focusEntityIn3D(f.mapped, { simulation: false })
                    }}
                  >
                    {f.text}
                  </button>
                )
              })}
            </div>
            {(activeFinding || matchingFinding || lastMapped) && (() => {
              const target = activeFinding?.mapped ?? matchingFinding?.mapped ?? lastMapped
              const findingText = (activeFinding ?? matchingFinding)?.text
              if (!target || target.status !== 'matched') return null
              return (
                <div className="structure-card">
                  <div className="eyebrow">Validated Manifest Mapping</div>
                  <h3>{target.label}</h3>
                  {findingText && <p><b>Educational finding:</b> {findingText}</p>}
                  <p><b>Mapping source:</b> {target.mappingSource}</p>
                  <p><b>Manifest ID:</b> <code>{target.structureId ?? target.organKey}</code> ({target.validated ? 'Validated' : 'Unverified'})</p>
                </div>
              )
            })()}
          </section>
        </>
      )}

      {/* Stage 4: Interactive Simulation */}
      {stageIdx === 3 && (
        <section className="block">
          <h2>Synchronized 3D simulation</h2>
          <p className="note">
            The 3D viewer is now in Simulation Mode for <b>{ORGANS[activeCase.simulationRef.organKey]?.title}</b>.
            Use the Simulation controls or switch to Disease Simulation for deeper comparison.
          </p>
          <div className="sim-step-actions">
            <button
              className="chip"
              onClick={() => {
                setOrganMode('simulation')
                openOrgan(activeCase.simulationRef.organKey)
              }}
            >
              Re-center simulation
            </button>
            <button className="chip" onClick={() => setWorkspace('disease')}>
              Open full Simulation Lab
            </button>
          </div>
        </section>
      )}

      {/* Stage 5: Type A (MCQ) + Type B (Interactive 3D Identification) */}
      {stageIdx === 4 && (
        <>
          <section className="block">
            <h2>Type B · Interactive 3D identification ({idCorrect}/{idTasks.length})</h2>
            <p className="hint">Select a prompt below, then click the matching structure directly on the 3D model.</p>
            <div className="sim-mcq-stack">
              {idTasks.map((task, idx) => {
                const res = caseIdResults[task.id]
                const armed = armedTaskIdx === idx
                return (
                  <div key={task.id} className="sim-mcq">
                    <p className="sim-mcq-q">{task.prompt}</p>
                    <div className="sim-step-actions">
                      <button
                        className={`chip ${armed ? 'is-active' : ''}`}
                        disabled={!ready || Boolean(res)}
                        onClick={() => {
                          setOrganMode('anatomy')
                          openOrgan(task.organKey)
                          setArmedTaskIdx(idx)
                        }}
                      >
                        {armed ? 'Listening for 3D click…' : res ? (res.isCorrect ? 'Identified ✓' : 'Reviewed') : 'Locate on 3D model'}
                      </button>
                    </div>
                    {armed && <p className="note">Hint: {task.hint}</p>}
                    {res && (
                      <p className="note">
                        <b>{res.isCorrect ? 'Correct.' : `Not quite (clicked ${res.pickedLabel}).`}</b> {task.explanation}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="block">
            <h2>Type A · Knowledge questions ({mcqAnswered}/{activeCase.questions.length})</h2>
            <div className="sim-mcq-stack">
              {activeCase.questions.map((item, qIdx) => {
                const chosen = caseAnswers[qIdx]
                const answered = chosen !== undefined
                return (
                  <div key={qIdx} className="sim-mcq">
                    <p className="sim-mcq-q">{qIdx + 1}. {item.q}</p>
                    <div className="sim-mcq-opts">
                      {item.options.map((opt, optIdx) => {
                        let cls = 'sim-opt'
                        if (answered) {
                          if (optIdx === item.answer) cls += ' is-ok'
                          else if (optIdx === chosen) cls += ' is-err'
                        }
                        return (
                          <button key={optIdx} className={cls} disabled={answered} onClick={() => handleMcqAnswer(qIdx, optIdx)}>
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                    {answered && (
                      <p className="note">
                        <b>{chosen === item.answer ? 'Correct.' : 'Review:'}</b> {item.explanation}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}

      {/* Stage 6: Case Completion Report */}
      {stageIdx === 5 && (
        <>
          <section className="block">
            <h2>Case completion report</h2>
            <dl className="facts">
              <div className="fact">
                <Icon name="check" size={19} />
                <dt>Completion status</dt>
                <dd>{savedCompletion ? 'Completed' : 'In progress'}</dd>
              </div>
              <div className="fact">
                <Icon name="target" size={19} />
                <dt>Knowledge score</dt>
                <dd>{mcqAnswered > 0 ? `${mcqCorrect} / ${activeCase.questions.length}` : (savedCompletion ? `${savedCompletion.score} / ${savedCompletion.total}` : 'Not attempted')}</dd>
              </div>
              <div className="fact">
                <Icon name="cube" size={19} />
                <dt>3D identification</dt>
                <dd>{idAnswered > 0 ? `${idCorrect} / ${idTasks.length}` : 'Not attempted'}</dd>
              </div>
            </dl>
          </section>

          <section className="block">
            <h2>Next steps</h2>
            <div className="chips">
              <button className="chip" onClick={() => setStageIdx(0)}>Review Case</button>
              <button className="chip" onClick={retryAssessment}>Retry Assessment</button>
              <button className="chip" onClick={() => { setWorkspace('explorer'); openOrgan(activeCase.simulationRef.organKey) }}>
                Explore Relevant Anatomy
              </button>
              <button className="chip" onClick={startAnotherCase}>Start Another Case</button>
            </div>
          </section>
        </>
      )}

      {/* Stage Navigation Footer */}
      <div className="sim-step-actions">
        <button className="chip" disabled={stageIdx === 0} onClick={() => setStageIdx(stageIdx - 1)}>
          Previous stage
        </button>
        {stageIdx < activeCase.stages.length - 1 && (
          <button className="cta sim-cta-sm" onClick={() => setStageIdx(stageIdx + 1)}>
            Next stage <Icon name="arrow" size={14} />
          </button>
        )}
      </div>

      <p className="note">References: {activeCase.references.join(' · ')}. Fictional training simulation only.</p>
    </aside>
  )
}
