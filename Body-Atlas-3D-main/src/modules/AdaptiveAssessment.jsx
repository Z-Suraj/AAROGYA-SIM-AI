import { useEffect, useMemo, useState } from 'react'
import { useSimStore } from '../simStore.js'
import { useAtlas } from '../store.js'
import { mapAnatomicalEntity, focusEntityIn3D } from '../engine/anatomyMapper.js'
import { ORGANS } from '../organs.js'
import Icon from '../ui/Icon.jsx'

const EXAM_BANK = [
  {
    id: 'ex-1',
    type: 'TYPE 01 · Structure Identification',
    kind: '3d-structure',
    topic: 'Cardiovascular',
    q: 'Click the Left ventricular cavity directly on the 3D Heart model.',
    organKey: 'heart',
    expectedStructureId: 'left-ventricle',
    expectedLabel: 'Left ventricular cavity',
    explanation: 'The left ventricular cavity is the thick-walled lower left chamber pumping blood into the ascending aorta.',
  },
  {
    id: 'ex-2',
    type: 'TYPE 02 · Organ System Identification',
    kind: 'mcq',
    topic: 'Respiratory',
    q: 'Which organ system includes the trachea, bronchial trees, and pulmonary lobes for gas exchange?',
    options: ['Urinary system', 'Respiratory system', 'Lymphatic system', 'Endocrine system'],
    answer: 1,
    explanation: 'The respiratory system conducts air through the trachea and bronchi into the lungs.',
    entity: 'trachea',
  },
  {
    id: 'ex-3',
    type: 'TYPE 03 · Knowledge Question',
    kind: 'mcq',
    topic: 'Cardiovascular',
    q: 'Which vessel carries oxygen-poor blood from the right ventricle toward the lungs?',
    options: ['Ascending aorta', 'Pulmonary trunk', 'Superior vena cava', 'Left coronary artery'],
    answer: 1,
    explanation: 'The pulmonary trunk carries deoxygenated blood from the right ventricle to the lungs.',
    entity: 'pulmonary trunk',
  },
  {
    id: 'ex-4',
    type: 'TYPE 04 · Anatomical Relationship',
    kind: 'mcq',
    topic: 'Neurology',
    q: 'Which structure sits directly inferior to the occipital lobes of the cerebrum?',
    options: ['Left frontal lobe', 'Cerebellum', 'Right hippocampus', 'Third ventricle'],
    answer: 1,
    explanation: 'The cerebellum lies in the posterior cranial fossa beneath the occipital lobes.',
    entity: 'cerebellum',
  },
  {
    id: 'ex-5',
    type: 'TYPE 05 · Fictional Case-Based',
    kind: 'mcq',
    topic: 'Neurology',
    q: 'In our fictional neurology case (difficulty speaking with intact comprehension), which region is primarily localized?',
    options: ['Left occipital lobe', 'Left frontal lobe', 'Medulla oblongata', 'Cerebellum'],
    answer: 1,
    explanation: 'Expressive speech planning is classically localized to the left frontal lobe.',
    entity: 'left frontal lobe',
  },
  {
    id: 'ex-6',
    type: 'TYPE 06 · Simulation Concept',
    kind: 'mcq',
    topic: 'Respiratory',
    q: 'In the illustrative airway narrowing simulation, what happens to airflow resistance when the bronchial lumen narrows?',
    options: ['Resistance decreases', 'Resistance increases', 'Resistance stays zero', 'Trachea disappears'],
    answer: 1,
    explanation: 'Narrowing the conducting bronchial lumen increases airway resistance and breathing effort.',
    entity: 'right bronchial tree',
  },
  {
    id: 'ex-7',
    type: 'TYPE 01 · Structure Identification',
    kind: '3d-structure',
    topic: 'Neurology',
    q: 'Click the Cerebellum directly on the 3D Brain model.',
    organKey: 'brain',
    expectedStructureId: 'cerebellum',
    expectedLabel: 'Cerebellum',
    explanation: 'The cerebellum coordinates balance, posture, and fine motor execution.',
  },
  {
    id: 'ex-8',
    type: 'TYPE 03 · Knowledge Question',
    kind: 'mcq',
    topic: 'Urinary',
    q: 'Which paired structures drain urine from the kidneys down to the urinary bladder?',
    options: ['Renal arteries', 'Ureters', 'Hepatic veins', 'Bronchi'],
    answer: 1,
    explanation: 'The left and right ureters transport urine from each kidney to the bladder.',
    entity: 'kidneys',
  },
]

export default function AdaptiveAssessment() {
  const ready = useAtlas((s) => s.ready)
  const structureId = useAtlas((s) => s.structureId)
  const organKey = useAtlas((s) => (s.selection?.kind === 'organ' ? s.selection.organKey : null))
  const setWorkspace = useAtlas((s) => s.setWorkspace)
  const openOrgan = useAtlas((s) => s.openOrgan)
  const setOrganMode = useAtlas((s) => s.setOrganMode)
  const startQuiz = useAtlas((s) => s.startQuiz)

  const prePostAssessments = useSimStore((s) => s.prePostAssessments)
  const recordAnswer = useSimStore((s) => s.recordAnswer)
  const recordIdentification = useSimStore((s) => s.recordIdentification)
  const recordPrePostAssessment = useSimStore((s) => s.recordPrePostAssessment)

  const [mode, setMode] = useState('practice') // 'practice' | 'exam' | 'pre' | 'post'
  const [qIdx, setQIdx] = useState(0)
  const [responses, setResponses] = useState({}) // qId -> { chosen, isCorrect, pickedLabel? }
  const [submitted, setSubmitted] = useState(false)
  const [armed3d, setArmed3d] = useState(false)
  const [timerOn, setTimerOn] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)

  const isExamMode = mode === 'exam' || mode === 'pre' || mode === 'post'
  const currentQ = EXAM_BANK[qIdx] ?? EXAM_BANK[0]
  const currentResp = responses[currentQ.id]

  // Optional timer
  useEffect(() => {
    if (!timerOn || submitted) return
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [timerOn, submitted])

  // Listen for 3D structure clicks when a TYPE 01 3D Identification question is armed
  useEffect(() => {
    if (!armed3d || currentQ.kind !== '3d-structure' || !structureId) return
    if (organKey !== currentQ.organKey) return

    const isCorrect = structureId === currentQ.expectedStructureId
    const pickedMeta = ORGANS[organKey]?.model?.structures?.find((s) => s.id === structureId)
    const pickedLabel = pickedMeta?.label ?? structureId

    setResponses((prev) => ({
      ...prev,
      [currentQ.id]: { chosen: structureId, pickedLabel, isCorrect },
    }))
    recordIdentification({
      topic: currentQ.topic,
      expectedLabel: currentQ.expectedLabel,
      pickedLabel,
      isCorrect,
      caseTitle: `${mode.toUpperCase()} Assessment`,
      structureId: currentQ.expectedStructureId,
    })
    setArmed3d(false)
  }, [structureId, organKey, armed3d])

  const resetSession = (nextMode = mode) => {
    setMode(nextMode)
    setQIdx(0)
    setResponses({})
    setSubmitted(false)
    setArmed3d(false)
    setElapsedSec(0)
  }

  const pickMcq = (optIdx) => {
    if (submitted) return
    if (!isExamMode && currentResp) return
    const isCorrect = optIdx === currentQ.answer
    setResponses((prev) => ({
      ...prev,
      [currentQ.id]: { chosen: optIdx, isCorrect },
    }))
    if (!isExamMode) {
      recordAnswer({
        topic: currentQ.topic,
        question: currentQ.q,
        chosen: currentQ.options[optIdx],
        correctAnswer: currentQ.options[currentQ.answer],
        isCorrect,
        source: 'Practice Assessment',
      })
      if (ready && currentQ.entity) {
        focusEntityIn3D(mapAnatomicalEntity(currentQ.entity, currentQ.topic), { simulation: false })
      }
    }
  }

  const submitExam = () => {
    const byTopic = {}
    let score = 0
    for (const q of EXAM_BANK) {
      const r = responses[q.id]
      const ok = Boolean(r?.isCorrect)
      if (ok) score++
      byTopic[q.topic] = byTopic[q.topic] ?? { correct: 0, total: 0 }
      byTopic[q.topic].total++
      if (ok) byTopic[q.topic].correct++
      if (q.kind === 'mcq' && r) {
        recordAnswer({
          topic: q.topic,
          question: q.q,
          chosen: q.options[r.chosen],
          correctAnswer: q.options[q.answer],
          isCorrect: ok,
          source: `${mode.toUpperCase()} Examination`,
        })
      }
    }
    if (mode === 'pre' || mode === 'post') {
      recordPrePostAssessment(mode, { score, total: EXAM_BANK.length, byTopic })
    }
    setSubmitted(true)
  }

  const answeredCount = Object.keys(responses).length
  const totalScore = EXAM_BANK.reduce((n, q) => n + (responses[q.id]?.isCorrect ? 1 : 0), 0)
  const showFeedback = !isExamMode ? Boolean(currentResp) : submitted

  const pre = prePostAssessments?.pre
  const post = prePostAssessments?.post
  const deltaPct = pre && post
    ? Math.round((post.score / post.total) * 100) - Math.round((pre.score / pre.total) * 100)
    : null

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow">6-Type Interactive 3D Examination</div>
      <h1 className="title">Assessment</h1>
      <div className="tags">
        <span>{answeredCount}/{EXAM_BANK.length} answered</span>
        {timerOn && <span>{Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}</span>}
      </div>

      {/* Mode Switcher */}
      <div className="chips" style={{ marginBottom: 10 }}>
        {[
          { id: 'practice', label: 'Practice' },
          { id: 'exam', label: 'Exam Mode' },
          { id: 'pre', label: 'Pre-Test' },
          { id: 'post', label: 'Post-Test' },
        ].map((m) => (
          <button key={m.id} className={`chip ${mode === m.id ? 'is-active' : ''}`} onClick={() => resetSession(m.id)}>
            {m.label}
          </button>
        ))}
        <button className={`chip ${timerOn ? 'is-active' : ''}`} onClick={() => setTimerOn(!timerOn)}>
          {timerOn ? 'Timer: On' : 'Timer: Off'}
        </button>
      </div>

      {/* Pre vs Post Outcome Summary */}
      {(pre || post) && (
        <p className="note">
          {pre && `Pre-Test: ${pre.score}/${pre.total} (${Math.round((pre.score / pre.total) * 100)}%)`}
          {pre && post && ' · '}
          {post && `Post-Test: ${post.score}/${post.total} (${Math.round((post.score / post.total) * 100)}%)`}
          {deltaPct !== null && ` · Change: ${deltaPct >= 0 ? '+' : ''}${deltaPct}%`}
        </p>
      )}

      {/* Question Navigator */}
      <div className="chips" style={{ marginBottom: 10 }}>
        {EXAM_BANK.map((q, idx) => (
          <button
            key={q.id}
            className={`chip ${idx === qIdx ? 'is-active' : ''}`}
            onClick={() => { setQIdx(idx); setArmed3d(false) }}
          >
            {idx + 1}{responses[q.id] ? (showFeedback ? (responses[q.id].isCorrect ? ' ✓' : ' ✗') : ' •') : ''}
          </button>
        ))}
      </div>

      {/* Active Question */}
      <section className="block">
        <h2>{currentQ.type} · {currentQ.topic}</h2>
        <div className="sim-mcq">
          <p className="sim-mcq-q">{qIdx + 1}. {currentQ.q}</p>

          {currentQ.kind === '3d-structure' ? (
            <div className="sim-step-actions">
              <button
                className={`chip ${armed3d ? 'is-active' : ''}`}
                disabled={!ready || submitted || (!isExamMode && Boolean(currentResp))}
                onClick={() => {
                  setOrganMode('anatomy')
                  openOrgan(currentQ.organKey)
                  setArmed3d(true)
                }}
              >
                {armed3d ? 'Listening for 3D click…' : currentResp ? `Selected: ${currentResp.pickedLabel}` : 'Open 3D model & locate'}
              </button>
            </div>
          ) : (
            <div className="sim-mcq-opts">
              {currentQ.options.map((opt, idx) => {
                let cls = 'sim-opt'
                if (showFeedback) {
                  if (idx === currentQ.answer) cls += ' is-ok'
                  else if (currentResp?.chosen === idx) cls += ' is-err'
                } else if (currentResp?.chosen === idx) {
                  cls += ' is-picked'
                }
                return (
                  <button key={idx} className={cls} disabled={submitted || (!isExamMode && Boolean(currentResp))} onClick={() => pickMcq(idx)}>
                    {opt}
                  </button>
                )
              })}
            </div>
          )}

          {showFeedback && currentResp && (
            <p className="note">
              <b>{currentResp.isCorrect ? 'Correct.' : 'Incorrect.'}</b> {currentQ.explanation}
            </p>
          )}
        </div>
      </section>

      {/* Navigation & Submit */}
      <div className="sim-step-actions">
        <button className="chip" disabled={qIdx === 0} onClick={() => { setQIdx(qIdx - 1); setArmed3d(false) }}>
          Previous
        </button>
        {qIdx < EXAM_BANK.length - 1 && (
          <button className="chip" onClick={() => { setQIdx(qIdx + 1); setArmed3d(false) }}>
            Next
          </button>
        )}
        {isExamMode && !submitted && (
          <button className="cta sim-cta-sm" disabled={answeredCount === 0} onClick={submitExam}>
            Submit {mode === 'pre' ? 'Pre-Test' : mode === 'post' ? 'Post-Test' : 'Exam'}
          </button>
        )}
        {submitted && (
          <button className="chip" onClick={() => resetSession(mode)}>Retry</button>
        )}
      </div>

      {submitted && (
        <section className="block">
          <h2>Examination summary</h2>
          <p className="note">
            Final score: <b>{totalScore} / {EXAM_BANK.length} ({Math.round((totalScore / EXAM_BANK.length) * 100)}%)</b>.
            All answers and topic metrics have been recorded to Learning Analytics.
          </p>
        </section>
      )}

      <section className="block">
        <h2>Original 3D Atlas Quiz</h2>
        <button className="chip" disabled={!ready} onClick={() => { setWorkspace('explorer'); startQuiz() }}>
          Start &ldquo;Find the …&rdquo; 3D quiz
        </button>
      </section>
    </aside>
  )
}
