import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { ORGANS } from '../organs.js'
import { SYSTEM_BY_ID } from '../data.js'
import { SIMULATIONS } from './simulations.js'
import casesData from '../data/virtualPatients.json'
import { mapAnatomicalEntity, focusEntityIn3D, directorOverview, directorSystem } from './anatomyMapper.js'

export const ALLOWED_ACTION_TYPES = new Set([
  'SELECT_ORGAN',
  'SELECT_STRUCTURE',
  'FOCUS_STRUCTURE',
  'ISOLATE_SYSTEM',
  'HIGHLIGHT_STRUCTURE',
  'RESET_VIEW',
  'OPEN_SIMULATION',
  'START_EDUCATIONAL_CASE',
  'OPEN_LESSON',
  'START_ASSESSMENT',
])

const ORGAN_TO_SIM_TAB = {
  heart: 'cardio',
  lungs: 'respiratory',
  brain: 'neurology',
  kidneys: 'renal',
  liver: 'hepatic',
}

const SYSTEM_ALIASES = {
  skeletal: ['skeletal', 'skeleton', 'bone', 'bones'],
  muscular: ['muscular', 'muscle', 'muscles'],
  cardiac: ['cardiac', 'cardiovascular'],
  arterial: ['arterial', 'artery', 'arteries'],
  venous: ['venous', 'vein', 'veins'],
  nervous: ['nervous', 'neurology', 'neuro'],
  respiratory: ['respiratory', 'breathing'],
  digestive: ['digestive', 'digestion', 'gut'],
  urinary: ['urinary', 'renal'],
  sensory: ['sensory', 'sense'],
  endocrine: ['endocrine', 'gland', 'hormone'],
  lymphatic: ['lymphatic', 'immune'],
}

const ORGAN_HINTS = [
  { key: 'heart', terms: ['heart', 'cardiac'] },
  { key: 'lungs', terms: ['lungs', 'lung', 'respiratory'] },
  { key: 'brain', terms: ['brain', 'neuro'] },
  { key: 'kidneys', terms: ['kidneys', 'kidney', 'renal'] },
  { key: 'liver', terms: ['liver', 'hepatic'] },
  { key: 'stomach', terms: ['stomach', 'gastric'] },
]

function resolveSystemId(target) {
  const t = String(target || '').trim().toLowerCase()
  if (SYSTEM_BY_ID[t]) return t
  for (const [id, aliases] of Object.entries(SYSTEM_ALIASES)) {
    if (aliases.some((a) => t.includes(a))) return id
  }
  return null
}

function resolveOrganKey(target) {
  const t = String(target || '').trim().toLowerCase()
  if (ORGANS[t]) return t
  for (const item of ORGAN_HINTS) {
    if (item.terms.some((term) => t.includes(term))) return item.key
  }
  const mapped = mapAnatomicalEntity(t)
  return mapped.organKey ?? null
}

/**
 * Validates and executes structured AI-to-3D actions against the existing manifest and Zustand store.
 * Never invents IDs or executes arbitrary code.
 */
export function validateAndExecuteActions(actions = []) {
  const st = useAtlas.getState()
  const simSt = useSimStore.getState()
  const executed = []
  const rejected = []

  if (!Array.isArray(actions)) return { executed, rejected }

  for (const act of actions) {
    if (!act || typeof act !== 'object' || !ALLOWED_ACTION_TYPES.has(act.type)) {
      rejected.push({ type: act?.type ?? 'UNKNOWN', target: act?.target ?? '', reason: 'Unsupported action type.' })
      continue
    }

    const target = String(act.target ?? '').trim()

    if (act.type === 'RESET_VIEW') {
      if (st.ready) {
        st.setWorkspace('explorer')
        directorOverview()
      }
      executed.push({ type: act.type, target: 'whole-body', label: 'Whole-body overview' })
      continue
    }

    if (act.type === 'START_ASSESSMENT') {
      st.setWorkspace('assessment')
      executed.push({ type: act.type, target: 'assessment', label: 'Adaptive Assessment' })
      continue
    }

    if (act.type === 'ISOLATE_SYSTEM') {
      const sysId = resolveSystemId(target)
      if (!sysId) {
        rejected.push({ type: act.type, target, reason: `System "${target}" not found in manifest.` })
        continue
      }
      st.setWorkspace('explorer')
      if (st.ready) directorSystem(sysId)
      executed.push({ type: act.type, target: sysId, label: SYSTEM_BY_ID[sysId].name })
      continue
    }

    if (act.type === 'OPEN_SIMULATION') {
      const organKey = resolveOrganKey(target)
      if (!organKey || !SIMULATIONS[organKey]) {
        rejected.push({ type: act.type, target, reason: `No simulation available for "${target}".` })
        continue
      }
      simSt.setDiseaseTab(ORGAN_TO_SIM_TAB[organKey])
      st.setWorkspace('disease')
      st.setOrganMode('simulation')
      if (st.ready) st.openOrgan(organKey)
      executed.push({ type: act.type, target: organKey, label: SIMULATIONS[organKey].title })
      continue
    }

    if (act.type === 'START_EDUCATIONAL_CASE') {
      const lower = target.toLowerCase()
      const found = casesData.find(
        (c) => c.id === lower || c.topic.toLowerCase().includes(lower) || c.title.toLowerCase().includes(lower)
      )
      if (!found) {
        rejected.push({ type: act.type, target, reason: `No educational case matched "${target}".` })
        continue
      }
      simSt.setActiveCaseId(found.id)
      st.setWorkspace('patients')
      executed.push({ type: act.type, target: found.id, label: found.title })
      continue
    }

    if (act.type === 'SELECT_ORGAN' || act.type === 'OPEN_LESSON') {
      const organKey = resolveOrganKey(target)
      if (organKey && ORGANS[organKey]) {
        st.setOrganMode('anatomy')
        if (st.ready) st.openOrgan(organKey)
        executed.push({ type: act.type, target: organKey, label: ORGANS[organKey].title })
        continue
      }
      const sysId = resolveSystemId(target)
      if (sysId) {
        if (st.ready) directorSystem(sysId)
        executed.push({ type: act.type, target: sysId, label: SYSTEM_BY_ID[sysId].name })
        continue
      }
      rejected.push({ type: act.type, target, reason: `No organ or lesson matched "${target}".` })
      continue
    }

    // SELECT_STRUCTURE, FOCUS_STRUCTURE, HIGHLIGHT_STRUCTURE
    const mapped = mapAnatomicalEntity(target)
    if (mapped.status === 'matched' && st.ready) {
      focusEntityIn3D(mapped, { simulation: false })
      executed.push({ type: act.type, target: mapped.structureId ?? mapped.organKey ?? mapped.concept, label: mapped.label })
    } else if (mapped.status === 'ambiguous') {
      rejected.push({ type: act.type, target, reason: `"${target}" is ambiguous — please specify left/right or organ.` })
    } else {
      rejected.push({ type: act.type, target, reason: `Structure "${target}" not found in anatomy manifest.` })
    }
  }

  return { executed, rejected }
}

/**
 * Deterministic English intent parser for Voice-to-3D and text commands.
 */
export function parseDeterministicIntent(rawText) {
  const text = String(rawText || '').trim()
  const lower = text.toLowerCase()
  if (!lower) return []

  if (/\b(reset|whole body|home view)\b/.test(lower)) {
    return [{ type: 'RESET_VIEW', target: 'whole-body' }]
  }

  if (/\b(quiz|assessment|test me)\b/.test(lower)) {
    return [{ type: 'START_ASSESSMENT', target: 'assessment' }]
  }

  if (/\b(simulation|simulate|blood flow|airflow|narrowing)\b/.test(lower)) {
    const organKey = resolveOrganKey(lower) ?? 'heart'
    return [{ type: 'OPEN_SIMULATION', target: organKey }]
  }

  if (/\b(case|patient)\b/.test(lower)) {
    const topic = lower.includes('lung') || lower.includes('resp') ? 'respiratory'
      : lower.includes('brain') || lower.includes('neuro') ? 'neurology'
      : 'cardiovascular'
    return [{ type: 'START_EDUCATIONAL_CASE', target: topic }]
  }

  if (/\b(system)\b/.test(lower)) {
    const sysId = resolveSystemId(lower)
    if (sysId) return [{ type: 'ISOLATE_SYSTEM', target: sysId }]
  }

  const mapped = mapAnatomicalEntity(lower)
  if (mapped.status === 'matched') {
    return [{ type: mapped.structureId ? 'FOCUS_STRUCTURE' : 'SELECT_ORGAN', target: mapped.label }]
  }

  const organKey = resolveOrganKey(lower)
  if (organKey) {
    return [{ type: 'SELECT_ORGAN', target: organKey }]
  }

  return []
}
