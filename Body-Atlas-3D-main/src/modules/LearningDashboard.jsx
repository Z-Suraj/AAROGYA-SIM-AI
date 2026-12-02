import { useState } from 'react'
import { useSimStore, DEMO_INSTITUTIONAL_DATA } from '../simStore.js'
import { useAtlas } from '../store.js'
import {
  evaluateTopics,
  generateRecommendations,
  buildPersonalizedPathway,
} from '../engine/adaptiveEngine.js'
import Icon from '../ui/Icon.jsx'

function downloadBlob(filename, content, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function LearningDashboard() {
  const setWorkspace = useAtlas((s) => s.setWorkspace)
  const showSystem = useAtlas((s) => s.showSystem)
  const openOrgan = useAtlas((s) => s.openOrgan)
  const setDiseaseTab = useSimStore((s) => s.setDiseaseTab)
  const setActiveCaseId = useSimStore((s) => s.setActiveCaseId)

  const simState = useSimStore()
  const {
    completedCases,
    topicStats,
    identificationStats,
    exploredStructures,
    completedSimulations,
    completedTours,
    prePostAssessments,
    learningSeconds,
    recentActivity,
    exportLearningData,
    resetProgress,
  } = simState

  const [view, setView] = useState('learner') // 'learner' | 'institutional'

  const topicRows = evaluateTopics(topicStats)
  const recommendations = generateRecommendations(simState)
  const pathway = buildPersonalizedPathway(simState)

  const totalAttempts = topicRows.reduce((n, r) => n + r.attempts, 0)
  const totalCorrect = topicRows.reduce((n, r) => n + r.correct, 0)
  const realAccuracy = totalAttempts > 0 ? `${Math.round((totalCorrect / totalAttempts) * 100)}%` : '—'
  const idAttempts = (identificationStats?.correct ?? 0) + (identificationStats?.incorrect ?? 0)
  const idAccuracy = idAttempts > 0 ? `${Math.round((identificationStats.correct / idAttempts) * 100)}%` : '—'
  const studyMins = learningSeconds >= 60 ? `${Math.round(learningSeconds / 60)} min` : `${learningSeconds} s`
  const completedCount = Object.keys(completedCases).length

  const launchTarget = (target) => {
    if (!target) return
    if (target.diseaseTab) setDiseaseTab(target.diseaseTab)
    if (target.caseId) setActiveCaseId(target.caseId)
    setWorkspace(target.workspace)
    if (target.workspace === 'explorer') {
      if (target.organKey) openOrgan(target.organKey)
      else if (target.systemId) showSystem(target.systemId)
    }
  }

  const exportCsv = () => {
    const lines = [
      'AAROGYA SIM AI — Educational Learning Report',
      `Generated,${new Date().toISOString()}`,
      `Completed Cases,${completedCount}/3`,
      `Overall Accuracy,${realAccuracy}`,
      `3D Identification Accuracy,${idAccuracy}`,
      `Active Study Time,${studyMins}`,
      '',
      'Topic,Attempts,Correct,Accuracy,Status',
      ...topicRows.map((r) => `${r.topic},${r.attempts},${r.correct},${r.attempts > 0 ? r.accuracy + '%' : 'N/A'},${r.level}`),
    ]
    downloadBlob('aarogya-sim-learning-report.csv', lines.join('\n'), 'text/csv;charset=utf-8')
  }

  const printReport = () => {
    const win = window.open('', '_blank', 'width=760,height=900')
    if (!win) return
    const rowsHtml = topicRows.map(
      (r) => `<tr><td>${r.topic}</td><td>${r.attempts}</td><td>${r.attempts > 0 ? `${r.accuracy}%` : '—'}</td><td>${r.level}</td></tr>`
    ).join('')
    win.document.write(`<!doctype html><html><head><title>AAROGYA SIM AI — Learning Report</title>
      <style>body{font-family:Inter,system-ui,sans-serif;padding:32px;color:#1f1c18}h1{margin:0 0 4px}
      table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #d8cfbc;padding:8px;text-align:left;font-size:13px}
      .muted{color:#7a7366;font-size:12px}</style></head><body>
      <h1>AAROGYA SIM AI — Learning Progress Report</h1>
      <p class="muted">Intelligence Meets Human Anatomy · Generated ${new Date().toLocaleString()}</p>
      <p><b>Completed Cases:</b> ${completedCount}/3 · <b>Assessment Accuracy:</b> ${realAccuracy} · <b>3D Identification Accuracy:</b> ${idAccuracy} · <b>Active Study Time:</b> ${studyMins}</p>
      <table><thead><tr><th>Topic</th><th>Attempts</th><th>Accuracy</th><th>Classification</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <p class="muted"><b>Educational Notice:</b> This report summarizes self-directed educational activity inside AAROGYA SIM AI. It is not a recognized medical qualification, official certification, or clinical evaluation.</p>
      </body></html>`)
    win.document.close()
    win.print()
  }

  const handleReset = () => {
    if (window.confirm('Reset all locally stored learning progress, cases, and assessment history?')) {
      resetProgress()
    }
  }

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow">AAROGYA SIM AI · Analytics</div>
      <h1 className="title">Learning Analytics</h1>

      <div className="body-switch" role="tablist" aria-label="Analytics view">
        <button role="tab" aria-selected={view === 'learner'} className={view === 'learner' ? 'is-on' : ''} onClick={() => setView('learner')}>
          Learner Progress
        </button>
        <button role="tab" aria-selected={view === 'institutional'} className={view === 'institutional' ? 'is-on' : ''} onClick={() => setView('institutional')}>
          Institutional Demo
        </button>
      </div>

      {view === 'learner' ? (
        <>
          <section className="block">
            <h2>Summary</h2>
            <dl className="facts">
              <div className="fact"><Icon name="check" size={18} /><dt>Completed cases</dt><dd>{completedCount} / 3</dd></div>
              <div className="fact"><Icon name="target" size={18} /><dt>Assessment accuracy</dt><dd>{realAccuracy}</dd></div>
              <div className="fact"><Icon name="cube" size={18} /><dt>3D identification</dt><dd>{idAccuracy}</dd></div>
              <div className="fact"><Icon name="pulse" size={18} /><dt>Active study time</dt><dd>{studyMins}</dd></div>
              <div className="fact"><Icon name="layers" size={18} /><dt>Structures explored</dt><dd>{exploredStructures.length}</dd></div>
            </dl>
            {(prePostAssessments?.pre || prePostAssessments?.post) && (
              <p className="note">
                Pre-Test: {prePostAssessments.pre ? `${prePostAssessments.pre.score}/${prePostAssessments.pre.total}` : '—'} ·
                Post-Test: {prePostAssessments.post ? `${prePostAssessments.post.score}/${prePostAssessments.post.total}` : '—'}
              </p>
            )}
          </section>

          <section className="block">
            <h2>Learning performance heatmap</h2>
            <p className="hint">Select any topic to open its corresponding lesson or simulation.</p>
            <div className="sim-heatmap">
              {topicRows.map((row) => (
                <button
                  key={row.topic}
                  className="sim-heat-cell"
                  style={{ '--c': row.color }}
                  onClick={() => launchTarget(
                    row.module?.diseaseTab
                      ? { workspace: 'disease', diseaseTab: row.module.diseaseTab }
                      : { workspace: 'explorer', systemId: row.module?.systemId ?? 'skeletal' }
                  )}
                  title={`${row.topic}: ${row.level}`}
                >
                  <span className="sim-heat-dot" />
                  <span className="sim-heat-main">
                    <b>{row.topic}</b>
                    <small>{row.level} · {row.attempts > 0 ? `${row.accuracy}% (${row.attempts})` : '0 attempts'}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="block">
            <h2>Personalized pathway · {pathway.focusTopic}</h2>
            <div className="sim-pathway">
              {pathway.steps.map((st, idx) => (
                <button key={st.label} className={`sim-path-step ${st.done ? 'is-done' : ''}`} onClick={() => launchTarget(st.target)}>
                  <span>{idx + 1}. {st.label}</span>
                  <small>{st.done ? 'Done' : 'Open →'}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="block">
            <h2>Adaptive recommendations</h2>
            {recommendations.map((rec) => (
              <div key={rec.id} className="sim-mcq" style={{ marginBottom: 8 }}>
                <p className="sim-mcq-q">{rec.title}</p>
                <p className="note">{rec.reason}</p>
                <button className="chip" onClick={() => launchTarget(rec.target)}>
                  {rec.actionLabel} <Icon name="arrow" size={14} />
                </button>
              </div>
            ))}
          </section>

          <section className="block">
            <h2>Recent activity</h2>
            {recentActivity.length === 0 ? (
              <p className="note">No learning activity recorded yet. Explore 3D structures, simulations, or assessments to log progress.</p>
            ) : (
              <ul className="howto">
                {recentActivity.slice(0, 5).map((act) => (
                  <li key={act.id}><b>{act.title}</b> ({act.timestamp}){act.detail ? ` — ${act.detail}` : ''}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="block">
            <h2>Export &amp; data controls</h2>
            <div className="chips">
              <button className="chip" onClick={printReport}>Print / PDF Report</button>
              <button className="chip" onClick={exportCsv}>Export CSV</button>
              <button className="chip" onClick={() => downloadBlob('aarogya-sim-data.json', exportLearningData(), 'application/json')}>Export JSON</button>
              <button className="chip" onClick={handleReset}>Reset progress</button>
            </div>
            <p className="note" style={{ marginTop: 6 }}>
              Simulations completed: {completedSimulations.length} · Tours completed: {completedTours.length}. Reports are educational summaries, not official certifications.
            </p>
          </section>
        </>
      ) : (
        <>
          <div className="quiz-note" role="note" style={{ marginTop: 10 }}>
            <b>{DEMO_INSTITUTIONAL_DATA.notice}</b>
            <span>{DEMO_INSTITUTIONAL_DATA.cohortLabel} — strictly separate from individual learner progress.</span>
          </div>

          <section className="block">
            <h2>Cohort overview</h2>
            <dl className="facts">
              <div className="fact"><Icon name="layers" size={18} /><dt>Cohort size</dt><dd>{DEMO_INSTITUTIONAL_DATA.cohortSize} learners</dd></div>
              <div className="fact"><Icon name="pulse" size={18} /><dt>Participation</dt><dd>{DEMO_INSTITUTIONAL_DATA.activeParticipationRate}%</dd></div>
              <div className="fact"><Icon name="target" size={18} /><dt>Avg accuracy</dt><dd>{DEMO_INSTITUTIONAL_DATA.avgAccuracy}%</dd></div>
              <div className="fact"><Icon name="check" size={18} /><dt>Module completion</dt><dd>{DEMO_INSTITUTIONAL_DATA.moduleCompletionRate}%</dd></div>
              <div className="fact"><Icon name="spark" size={18} /><dt>Pre → Post delta</dt><dd>{DEMO_INSTITUTIONAL_DATA.prePostCohort.preAvg}% → {DEMO_INSTITUTIONAL_DATA.prePostCohort.postAvg}% ({DEMO_INSTITUTIONAL_DATA.prePostCohort.delta})</dd></div>
            </dl>
          </section>

          <section className="block">
            <h2>Performance distribution</h2>
            <div className="region-bars">
              {DEMO_INSTITUTIONAL_DATA.performanceDistribution.map((b) => (
                <div key={b.band} className="region-row">
                  <span>{b.band}</span>
                  <span className="region-bar"><span className="region-fill" style={{ '--w': `${b.pct}%` }} /></span>
                  <b>{b.pct}%</b>
                </div>
              ))}
            </div>
          </section>

          <section className="block">
            <h2>Topic skill gaps</h2>
            <div className="region-bars">
              {DEMO_INSTITUTIONAL_DATA.topicSkillGaps.map((g) => (
                <div key={g.topic} className="region-row">
                  <span>{g.topic} ({g.gap} gap)</span>
                  <span className="region-bar"><span className="region-fill" style={{ '--w': `${g.accuracy}%` }} /></span>
                  <b>{g.accuracy}%</b>
                </div>
              ))}
            </div>
          </section>

          <section className="block">
            <h2>Frequently missed questions</h2>
            <ul className="howto">
              {DEMO_INSTITUTIONAL_DATA.frequentlyMissedQuestions.map((q) => (
                <li key={q.question}><b>{q.topic} ({q.missRate} miss rate):</b> {q.question}</li>
              ))}
            </ul>
          </section>

          <section className="block">
            <h2>Simulation utilization</h2>
            <ul className="howto">
              {DEMO_INSTITUTIONAL_DATA.simulationUtilization.map((u) => (
                <li key={u.module}><b>{u.module}:</b> {u.sessions} simulated sessions</li>
              ))}
            </ul>
          </section>
        </>
      )}
    </aside>
  )
}
