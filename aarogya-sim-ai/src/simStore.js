import { create } from 'zustand'

const STORAGE_KEY = 'aarogya-sim-learning-v2'
const LEGACY_KEY = 'aarogya-sim-learning-v1'
export const SCHEMA_VERSION = 2

export const CORE_TOPICS = [
  'Cardiovascular',
  'Respiratory',
  'Neurology',
  'Skeletal',
  'Digestive',
  'Urinary',
  'General Anatomy',
]

function emptyTopics() {
  return Object.fromEntries(CORE_TOPICS.map((t) => [t, { correct: 0, incorrect: 0 }]))
}

function defaultPersisted() {
  return {
    schemaVersion: SCHEMA_VERSION,
    completedCases: {},
    topicStats: emptyTopics(),
    identificationStats: { correct: 0, incorrect: 0 },
    exploredStructures: [],
    studiedSystems: [],
    completedSimulations: [],
    completedTours: [],
    learningEvents: [],
    prePostAssessments: { pre: null, post: null },
    learningSeconds: 0,
    assessmentHistory: [],
    recentActivity: [],
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY)
    if (!raw) return defaultPersisted()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return defaultPersisted()

    // Safe migration from v1 -> v2
    const base = defaultPersisted()
    return {
      ...base,
      schemaVersion: SCHEMA_VERSION,
      completedCases: parsed.completedCases && typeof parsed.completedCases === 'object' ? parsed.completedCases : {},
      topicStats: { ...base.topicStats, ...(parsed.topicStats ?? {}) },
      identificationStats: parsed.identificationStats ?? base.identificationStats,
      exploredStructures: Array.isArray(parsed.exploredStructures) ? parsed.exploredStructures : [],
      studiedSystems: Array.isArray(parsed.studiedSystems) ? parsed.studiedSystems : [],
      completedSimulations: Array.isArray(parsed.completedSimulations) ? parsed.completedSimulations : [],
      completedTours: Array.isArray(parsed.completedTours) ? parsed.completedTours : [],
      learningEvents: Array.isArray(parsed.learningEvents) ? parsed.learningEvents : [],
      prePostAssessments: parsed.prePostAssessments ?? base.prePostAssessments,
      learningSeconds: Number.isFinite(Number(parsed.learningSeconds)) ? Number(parsed.learningSeconds) : 0,
      assessmentHistory: Array.isArray(parsed.assessmentHistory) ? parsed.assessmentHistory : [],
      recentActivity: Array.isArray(parsed.recentActivity) ? parsed.recentActivity : [],
    }
  } catch {
    return defaultPersisted()
  }
}

function saveState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        completedCases: state.completedCases,
        topicStats: state.topicStats,
        identificationStats: state.identificationStats,
        exploredStructures: state.exploredStructures.slice(-200),
        studiedSystems: state.studiedSystems,
        completedSimulations: state.completedSimulations,
        completedTours: state.completedTours,
        learningEvents: state.learningEvents.slice(0, 150),
        prePostAssessments: state.prePostAssessments,
        learningSeconds: state.learningSeconds,
        assessmentHistory: state.assessmentHistory.slice(0, 100),
        recentActivity: state.recentActivity.slice(0, 40),
      })
    )
  } catch {}
}

// Clearly labelled synthetic demonstration dataset for institutional analytics.
// Kept strictly separate from individual learner progress.
export const DEMO_INSTITUTIONAL_DATA = {
  notice: 'Synthetic Institutional Demonstration Data',
  cohortLabel: 'Undergraduate Medical & Nursing Cohort (Simulated)',
  cohortSize: 148,
  activeParticipationRate: 84,
  avgAccuracy: 78,
  moduleCompletionRate: 71,
  performanceDistribution: [
    { band: '80–100% (Demonstrated)', count: 52, pct: 35 },
    { band: '60–79% (Practicing)', count: 67, pct: 45 },
    { band: 'Below 60% (Developing)', count: 29, pct: 20 },
  ],
  topicSkillGaps: [
    { topic: 'Neurology', accuracy: 68, attempts: 390, gap: 'High' },
    { topic: 'Respiratory', accuracy: 75, attempts: 445, gap: 'Moderate' },
    { topic: 'Cardiovascular', accuracy: 83, attempts: 520, gap: 'Low' },
    { topic: 'Skeletal', accuracy: 88, attempts: 410, gap: 'Low' },
  ],
  frequentlyMissedQuestions: [
    { question: 'Distinguish pulmonary trunk vs. ascending aorta outflow', missRate: '34%', topic: 'Cardiovascular' },
    { question: 'Locate left hippocampus vs. temporal lobe on 3D brain', missRate: '41%', topic: 'Neurology' },
    { question: 'Identify superior lingular segment of left upper lobe', missRate: '37%', topic: 'Respiratory' },
  ],
  simulationUtilization: [
    { module: 'Cardiovascular Flow Lab', sessions: 312 },
    { module: 'Respiratory Airway Lab', sessions: 248 },
    { module: 'Neurology Region Overlay', sessions: 196 },
  ],
  prePostCohort: {
    preAvg: 58,
    postAvg: 81,
    delta: '+23%',
  },
}

const initial = loadState()

export const useSimStore = create((set, get) => ({
  ...initial,
  showDemoBenchmark: false,
  diseaseTab: 'cardio',
  activeCaseId: 'case-cardio-01',
  activeCaseStep: 0,
  patientSystemFilter: 'All',

  // Ephemeral report state (never persisted to localStorage for privacy)
  reportTitle: '',
  reportText: '',
  reportPages: null,
  reportEntities: [],
  selectedReportIdx: 0,
  reportProgress: 0,
  reportProcessing: false,
  reportError: null,

  setReportState: (patch) => set((s) => ({ ...s, ...patch })),
  clearReport: () => set({
    reportTitle: '', reportText: '', reportPages: null, reportEntities: [],
    selectedReportIdx: 0, reportProgress: 0, reportProcessing: false, reportError: null,
  }),

  setDiseaseTab: (diseaseTab) => set({ diseaseTab }),
  setActiveCaseId: (activeCaseId) => set({ activeCaseId, activeCaseStep: 0 }),
  setActiveCaseStep: (activeCaseStep) => set({ activeCaseStep }),
  setPatientSystemFilter: (patientSystemFilter) => set({ patientSystemFilter }),
  toggleDemoBenchmark: () => set((s) => ({ showDemoBenchmark: !s.showDemoBenchmark })),
  mentorActivity: 'idle',
  mentorCompletedSeq: 0,
  setMentorActivity: (mentorActivity) => set({ mentorActivity }),
  triggerMentorCompleted: () => set((s) => ({ mentorCompletedSeq: s.mentorCompletedSeq + 1 })),

  addLearningTime: (sec) => set((s) => {
    const next = { ...s, learningSeconds: s.learningSeconds + sec }
    saveState(next)
    return { learningSeconds: next.learningSeconds }
  }),

  recordLearningEvent: ({ eventType, topicId = 'General Anatomy', structureId = null, moduleRef = 'explorer', result = null }) => {
    set((s) => {
      const event = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        eventType,
        topicId,
        structureId,
        moduleRef,
        result,
        timestamp: new Date().toISOString(),
      }
      const exploredStructures = structureId && !s.exploredStructures.includes(structureId)
        ? [...s.exploredStructures, structureId].slice(-200)
        : s.exploredStructures
      const studiedSystems = eventType === 'system_studied' && topicId && !s.studiedSystems.includes(topicId)
        ? [...s.studiedSystems, topicId]
        : s.studiedSystems
      const completedSimulations = eventType === 'simulation_completed' && structureId && !s.completedSimulations.includes(structureId)
        ? [...s.completedSimulations, structureId]
        : s.completedSimulations
      const completedTours = eventType === 'tour_completed' && structureId && !s.completedTours.includes(structureId)
        ? [...s.completedTours, structureId]
        : s.completedTours

      const next = {
        ...s,
        exploredStructures,
        studiedSystems,
        completedSimulations,
        completedTours,
        learningEvents: [event, ...s.learningEvents].slice(0, 150),
      }
      saveState(next)
      return {
        exploredStructures: next.exploredStructures,
        studiedSystems: next.studiedSystems,
        completedSimulations: next.completedSimulations,
        completedTours: next.completedTours,
        learningEvents: next.learningEvents,
      }
    })
  },

  logActivity: (type, title, detail = '') => {
    set((s) => {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        title,
        detail,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      const next = { ...s, recentActivity: [entry, ...s.recentActivity].slice(0, 40) }
      saveState(next)
      return { recentActivity: next.recentActivity }
    })
  },

  recordIdentification: ({ topic = 'General Anatomy', expectedLabel, pickedLabel, isCorrect, caseTitle, structureId = null }) => {
    set((s) => {
      const identificationStats = {
        correct: s.identificationStats.correct + (isCorrect ? 1 : 0),
        incorrect: s.identificationStats.incorrect + (isCorrect ? 0 : 1),
      }
      const prevTopic = s.topicStats[topic] ?? { correct: 0, incorrect: 0 }
      const topicStats = {
        ...s.topicStats,
        [topic]: {
          correct: prevTopic.correct + (isCorrect ? 1 : 0),
          incorrect: prevTopic.incorrect + (isCorrect ? 0 : 1),
        },
      }
      const event = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        eventType: '3d_identification',
        topicId: topic,
        structureId,
        moduleRef: caseTitle,
        result: isCorrect ? 'correct' : 'incorrect',
        timestamp: new Date().toISOString(),
      }
      const act = {
        id: `id3d-${Date.now()}`,
        type: 'identification',
        title: `3D ID (${topic}): ${isCorrect ? 'Matched' : 'Incorrect'}`,
        detail: `${expectedLabel}${pickedLabel && !isCorrect ? ` (clicked ${pickedLabel})` : ''} · ${caseTitle}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      const next = {
        ...s,
        identificationStats,
        topicStats,
        learningEvents: [event, ...s.learningEvents].slice(0, 150),
        recentActivity: [act, ...s.recentActivity].slice(0, 40),
      }
      saveState(next)
      return {
        identificationStats,
        topicStats,
        learningEvents: next.learningEvents,
        recentActivity: next.recentActivity,
      }
    })
  },

  recordAnswer: ({ topic = 'General Anatomy', question, chosen, correctAnswer, isCorrect, source = 'Adaptive Assessment', structureId = null }) => {
    set((s) => {
      const prevTopic = s.topicStats[topic] ?? { correct: 0, incorrect: 0 }
      const topicStats = {
        ...s.topicStats,
        [topic]: {
          correct: prevTopic.correct + (isCorrect ? 1 : 0),
          incorrect: prevTopic.incorrect + (isCorrect ? 0 : 1),
        },
      }
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topic,
        question,
        chosen,
        correctAnswer,
        isCorrect,
        source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      const event = {
        id: `evt-${entry.id}`,
        eventType: 'quiz_answer',
        topicId: topic,
        structureId,
        moduleRef: source,
        result: isCorrect ? 'correct' : 'incorrect',
        timestamp: new Date().toISOString(),
      }
      const act = {
        id: `act-${entry.id}`,
        type: 'quiz',
        title: `${topic}: ${isCorrect ? 'Correct' : 'Needs Review'}`,
        detail: `${question.slice(0, 64)}${question.length > 64 ? '…' : ''}`,
        timestamp: entry.timestamp,
      }
      const next = {
        ...s,
        topicStats,
        assessmentHistory: [entry, ...s.assessmentHistory].slice(0, 100),
        learningEvents: [event, ...s.learningEvents].slice(0, 150),
        recentActivity: [act, ...s.recentActivity].slice(0, 40),
      }
      saveState(next)
      return {
        topicStats: next.topicStats,
        assessmentHistory: next.assessmentHistory,
        learningEvents: next.learningEvents,
        recentActivity: next.recentActivity,
      }
    })
  },

  recordPrePostAssessment: (kind, { score, total, byTopic }) => {
    set((s) => {
      const prePostAssessments = {
        ...s.prePostAssessments,
        [kind]: { score, total, byTopic, timestamp: new Date().toLocaleString() },
      }
      const act = {
        id: `prepost-${Date.now()}`,
        type: 'assessment',
        title: `${kind === 'pre' ? 'Pre-Learning' : 'Post-Learning'} Assessment`,
        detail: `Score ${score}/${total} (${Math.round((score / total) * 100)}%)`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      const next = {
        ...s,
        prePostAssessments,
        recentActivity: [act, ...s.recentActivity].slice(0, 40),
      }
      saveState(next)
      return { prePostAssessments: next.prePostAssessments, recentActivity: next.recentActivity }
    })
  },

  completeCase: ({ caseId, title, score, total, topic }) => {
    set((s) => {
      const completedCases = {
        ...s.completedCases,
        [caseId]: { title, topic, score, total, completedAt: new Date().toLocaleDateString() },
      }
      const event = {
        id: `evt-case-${Date.now()}`,
        eventType: 'case_completed',
        topicId: topic,
        structureId: caseId,
        moduleRef: 'Virtual Patient Lab',
        result: `${score}/${total}`,
        timestamp: new Date().toISOString(),
      }
      const act = {
        id: `case-${Date.now()}`,
        type: 'case',
        title: `Completed Case: ${title}`,
        detail: `Score ${score}/${total} · ${topic}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      const next = {
        ...s,
        completedCases,
        learningEvents: [event, ...s.learningEvents].slice(0, 150),
        recentActivity: [act, ...s.recentActivity].slice(0, 40),
      }
      saveState(next)
      return { completedCases: next.completedCases, learningEvents: next.learningEvents, recentActivity: next.recentActivity }
    })
  },

  exportLearningData: () => {
    const s = get()
    return JSON.stringify({
      application: 'AAROGYA SIM AI',
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      completedCases: s.completedCases,
      topicStats: s.topicStats,
      identificationStats: s.identificationStats,
      exploredStructuresCount: s.exploredStructures.length,
      studiedSystems: s.studiedSystems,
      completedSimulations: s.completedSimulations,
      completedTours: s.completedTours,
      prePostAssessments: s.prePostAssessments,
      learningSeconds: s.learningSeconds,
      assessmentHistory: s.assessmentHistory,
    }, null, 2)
  },

  resetProgress: () => {
    const fresh = defaultPersisted()
    saveState(fresh)
    set(fresh)
  },
}))
