import { CORE_TOPICS } from '../simStore.js'
import { SYSTEMS } from '../data.js'

export const PROGRESS_LEVELS = {
  NOT_STARTED: 'Not Started',
  DEVELOPING: 'Developing',
  PRACTICING: 'Practicing',
  DEMONSTRATED: 'Demonstrated Understanding',
}

// Restrained mastery map colors derived from original Body Atlas design tokens.
export const PROGRESS_COLORS = {
  [PROGRESS_LEVELS.NOT_STARTED]: '#7a7366',
  [PROGRESS_LEVELS.DEVELOPING]: '#9a3b2e',
  [PROGRESS_LEVELS.PRACTICING]: '#d9b45f',
  [PROGRESS_LEVELS.DEMONSTRATED]: '#56653f',
}

export const SYSTEM_TO_TOPIC = {
  cardiac: 'Cardiovascular',
  arterial: 'Cardiovascular',
  venous: 'Cardiovascular',
  respiratory: 'Respiratory',
  nervous: 'Neurology',
  sensory: 'Neurology',
  skeletal: 'Skeletal',
  muscular: 'Skeletal',
  digestive: 'Digestive',
  urinary: 'Urinary',
  endocrine: 'General Anatomy',
  lymphatic: 'General Anatomy',
  reproductive: 'General Anatomy',
  connective: 'General Anatomy',
  integumentary: 'General Anatomy',
}

const TOPIC_MODULES = {
  Cardiovascular: { organKey: 'heart', diseaseTab: 'cardio', caseId: 'case-cardio-01', systemId: 'cardiac' },
  Respiratory: { organKey: 'lungs', diseaseTab: 'respiratory', caseId: 'case-resp-01', systemId: 'respiratory' },
  Neurology: { organKey: 'brain', diseaseTab: 'neurology', caseId: 'case-neuro-01', systemId: 'nervous' },
  Skeletal: { organKey: null, diseaseTab: null, caseId: null, systemId: 'skeletal' },
  Digestive: { organKey: 'liver', diseaseTab: 'hepatic', caseId: null, systemId: 'digestive' },
  Urinary: { organKey: 'kidneys', diseaseTab: 'renal', caseId: null, systemId: 'urinary' },
  'General Anatomy': { organKey: null, diseaseTab: null, caseId: null, systemId: 'skeletal' },
}

/**
 * Deterministic progress classification.
 * Never classifies a topic as Demonstrated Understanding without >= 3 assessment attempts.
 */
export function classifyTopicProgress(correct = 0, incorrect = 0) {
  const attempts = correct + incorrect
  if (attempts === 0) return { level: PROGRESS_LEVELS.NOT_STARTED, accuracy: 0, attempts: 0 }
  const accuracy = Math.round((correct / attempts) * 100)
  if (attempts >= 3 && accuracy >= 80) return { level: PROGRESS_LEVELS.DEMONSTRATED, accuracy, attempts }
  if (attempts >= 2 && accuracy >= 55) return { level: PROGRESS_LEVELS.PRACTICING, accuracy, attempts }
  return { level: PROGRESS_LEVELS.DEVELOPING, accuracy, attempts }
}

/** Compute topic performance rows for all core topics. */
export function evaluateTopics(topicStats = {}) {
  return CORE_TOPICS.map((topic) => {
    const st = topicStats[topic] ?? { correct: 0, incorrect: 0 }
    const cls = classifyTopicProgress(st.correct, st.incorrect)
    return {
      topic,
      correct: st.correct,
      incorrect: st.incorrect,
      ...cls,
      color: PROGRESS_COLORS[cls.level],
      module: TOPIC_MODULES[topic],
    }
  })
}

/** Compute per-system 3D mastery colors for Learning Progress mode. */
export function computeSystemMasteryColors(topicStats = {}) {
  const rows = Object.fromEntries(evaluateTopics(topicStats).map((r) => [r.topic, r]))
  const map = {}
  for (const s of SYSTEMS) {
    const topic = SYSTEM_TO_TOPIC[s.id] ?? 'General Anatomy'
    map[s.id] = rows[topic]?.color ?? PROGRESS_COLORS[PROGRESS_LEVELS.NOT_STARTED]
  }
  return map
}

/** Generate transparent, rule-based recommendations with explicit reasons. */
export function generateRecommendations(simState) {
  const rows = evaluateTopics(simState.topicStats)
  const recs = []

  // 1. Weak or developing topics based on actual assessment mistakes
  const weak = rows
    .filter((r) => r.attempts > 0 && (r.level === PROGRESS_LEVELS.DEVELOPING || r.accuracy < 75))
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect)

  for (const w of weak.slice(0, 2)) {
    const m = w.module
    if (m?.diseaseTab) {
      recs.push({
        id: `rec-sim-${w.topic}`,
        title: `Review ${w.topic} Simulation`,
        reason: `${w.accuracy}% accuracy across ${w.attempts} attempts (${w.incorrect} incorrect).`,
        actionLabel: 'Open Simulation',
        target: { workspace: 'disease', diseaseTab: m.diseaseTab },
      })
    } else {
      recs.push({
        id: `rec-exp-${w.topic}`,
        title: `Explore ${w.topic} System`,
        reason: `${w.accuracy}% accuracy across ${w.attempts} attempts.`,
        actionLabel: 'Explore System',
        target: { workspace: 'explorer', systemId: m?.systemId ?? 'skeletal' },
      })
    }
  }

  // 2. 3D Identification accuracy check
  const idTot = (simState.identificationStats?.correct ?? 0) + (simState.identificationStats?.incorrect ?? 0)
  const idAcc = idTot > 0 ? Math.round((simState.identificationStats.correct / idTot) * 100) : null
  if (idAcc !== null && idAcc < 75) {
    recs.push({
      id: 'rec-id-3d',
      title: 'Practice 3D Structure Identification',
      reason: `3D identification accuracy is ${idAcc}% (${simState.identificationStats.correct}/${idTot}).`,
      actionLabel: 'Start 3D Exam',
      target: { workspace: 'assessment' },
    })
  }

  // 3. Unexplored core topics or incomplete virtual patient cases
  const unexplored = rows.find((r) => r.attempts === 0 && r.module?.caseId)
  if (unexplored) {
    recs.push({
      id: `rec-case-${unexplored.topic}`,
      title: `Start ${unexplored.topic} Virtual Patient Case`,
      reason: `No assessment attempts recorded in ${unexplored.topic} yet.`,
      actionLabel: 'Open Case',
      target: { workspace: 'patients', caseId: unexplored.module.caseId },
    })
  }

  if (recs.length === 0) {
    recs.push({
      id: 'rec-post-exam',
      title: 'Take Post-Learning Assessment',
      reason: 'All core topics have active attempts. Measure your overall improvement.',
      actionLabel: 'Open Assessment',
      target: { workspace: 'assessment' },
    })
  }

  return recs
}

/** Build a personalized 6-step learning pathway based on the learner's highest-priority topic. */
export function buildPersonalizedPathway(simState) {
  const rows = evaluateTopics(simState.topicStats)
  const focus =
    rows.find((r) => r.attempts > 0 && r.accuracy < 80 && r.module?.caseId) ??
    rows.find((r) => r.attempts === 0 && r.module?.caseId) ??
    rows[0]

  const m = focus.module ?? TOPIC_MODULES.Cardiovascular
  const explored = (simState.exploredStructures?.length ?? 0) > 0
  const simDone = m.organKey ? simState.completedSimulations?.includes(m.organKey) : false
  const caseDone = m.caseId ? Boolean(simState.completedCases?.[m.caseId]) : false
  const examDone = focus.attempts >= 3

  return {
    focusTopic: focus.topic,
    focusLevel: focus.level,
    steps: [
      {
        label: `${focus.topic} System Overview`,
        done: simState.studiedSystems?.includes(focus.topic) || explored,
        target: { workspace: 'explorer', systemId: m.systemId },
      },
      {
        label: `${m.organKey ? m.organKey.charAt(0).toUpperCase() + m.organKey.slice(1) : 'Structure'} 3D Exploration`,
        done: explored,
        target: { workspace: 'explorer', organKey: m.organKey ?? 'heart' },
      },
      {
        label: `${focus.topic} Simulation Lab`,
        done: simDone,
        target: { workspace: 'disease', diseaseTab: m.diseaseTab ?? 'cardio' },
      },
      {
        label: `Virtual Patient Case`,
        done: caseDone,
        target: { workspace: 'patients', caseId: m.caseId ?? 'case-cardio-01' },
      },
      {
        label: `Interactive 3D Assessment`,
        done: examDone,
        target: { workspace: 'assessment' },
      },
      {
        label: `Targeted Revision & Report`,
        done: Boolean(simState.prePostAssessments?.post),
        target: { workspace: 'analytics' },
      },
    ],
  }
}
