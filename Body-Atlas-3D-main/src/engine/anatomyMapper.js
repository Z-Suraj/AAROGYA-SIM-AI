import { useAtlas, index, search, partsOfConcepts } from '../store.js'
import { ORGANS } from '../organs.js'
import { MOTION, ms } from '../motion.js'

// Deterministic mapping table from anatomical/clinical phrases to exact Body Atlas IDs.
// Every organKey and structureId is validated against src/organ-models.json and src/organs.js.
const STRUCTURE_SYNONYMS = [
  // Heart structures
  { organKey: 'heart', structureId: 'left-ventricle', label: 'Left ventricular cavity', terms: ['left ventricular cavity', 'left ventricle', 'lv cavity', 'left ventricular'] },
  { organKey: 'heart', structureId: 'right-ventricle', label: 'Right ventricular cavity', terms: ['right ventricular cavity', 'right ventricle', 'rv cavity', 'right ventricular'] },
  { organKey: 'heart', structureId: 'left-atrium', label: 'Left atrium', terms: ['left atrium', 'left atrial'] },
  { organKey: 'heart', structureId: 'right-atrium', label: 'Right atrium', terms: ['right atrium', 'right atrial'] },
  { organKey: 'heart', structureId: 'ventricular-wall', label: 'Ventricular wall', terms: ['ventricular wall', 'myocardium', 'interventricular septum', 'myocardial wall', 'left ventricular wall'] },
  { organKey: 'heart', structureId: 'ascending-aorta', label: 'Ascending aorta', terms: ['ascending aorta', 'aortic root', 'aortic valve'] },
  { organKey: 'heart', structureId: 'aortic-arch', label: 'Aortic arch', terms: ['aortic arch', 'thoracic aorta'] },
  { organKey: 'heart', structureId: 'pulmonary-trunk', label: 'Pulmonary trunk', terms: ['pulmonary trunk', 'pulmonary artery', 'main pulmonary artery'] },
  { organKey: 'heart', structureId: 'superior-vena-cava', label: 'Superior vena cava', terms: ['superior vena cava', 'vena cava'] },
  { organKey: 'heart', structureId: 'left-coronary', label: 'Left coronary artery', terms: ['left coronary artery', 'left coronary', 'left anterior descending', 'lad artery'] },
  { organKey: 'heart', structureId: 'right-coronary', label: 'Right coronary artery', terms: ['right coronary artery', 'right coronary'] },

  // Lungs & Airways
  { organKey: 'lungs', structureId: 'FMA7394', label: 'Trachea', terms: ['trachea', 'windpipe', 'tracheal'] },
  { organKey: 'lungs', structureId: 'FMA26661', label: 'Right bronchial tree', terms: ['right bronchial tree', 'right bronchus', 'right main bronchus', 'bronchial tree', 'bronchi', 'bronchus', 'airway narrowing', 'bronchospasm'] },
  { organKey: 'lungs', structureId: 'FMA26662', label: 'Left bronchial tree', terms: ['left bronchial tree', 'left bronchus', 'left main bronchus'] },
  { organKey: 'lungs', structureId: 'FMA7338', label: 'Right apical segment', terms: ['right apical segment', 'right upper lobe', 'right apex'] },
  { organKey: 'lungs', structureId: 'FMA7361', label: 'Right lateral segment', terms: ['right lateral segment', 'right middle lobe'] },
  { organKey: 'lungs', structureId: 'FMA7366', label: 'Right superior segment', terms: ['right superior segment', 'right lower lobe'] },
  { organKey: 'lungs', structureId: 'FMA7362', label: 'Right posterior basal segment', terms: ['right posterior basal segment', 'right lung base', 'right basal'] },
  { organKey: 'lungs', structureId: 'FMA7372', label: 'Left apicoposterior segment', terms: ['left apicoposterior segment', 'left upper lobe'] },
  { organKey: 'lungs', structureId: 'FMA7374', label: 'Superior lingular segment', terms: ['superior lingular segment', 'lingula'] },
  { organKey: 'lungs', structureId: 'FMA7376', label: 'Left superior segment', terms: ['left superior segment', 'left lower lobe'] },
  { organKey: 'lungs', structureId: 'FMA7380', label: 'Left posterior basal segment', terms: ['left posterior basal segment', 'left lung base'] },

  // Brain & Neuro
  { organKey: 'brain', structureId: 'left-frontal', label: 'Left frontal lobe', terms: ['left frontal lobe', 'frontal lobe', 'prefrontal cortex', 'broca'] },
  { organKey: 'brain', structureId: 'right-frontal', label: 'Right frontal lobe', terms: ['right frontal lobe'] },
  { organKey: 'brain', structureId: 'left-parietal', label: 'Left parietal lobe', terms: ['left parietal lobe', 'parietal lobe'] },
  { organKey: 'brain', structureId: 'right-parietal', label: 'Right parietal lobe', terms: ['right parietal lobe'] },
  { organKey: 'brain', structureId: 'left-temporal', label: 'Left temporal lobe', terms: ['left temporal lobe', 'temporal lobe', 'wernicke'] },
  { organKey: 'brain', structureId: 'right-temporal', label: 'Right temporal lobe', terms: ['right temporal lobe'] },
  { organKey: 'brain', structureId: 'left-occipital', label: 'Left occipital lobe', terms: ['left occipital lobe', 'occipital lobe', 'visual cortex'] },
  { organKey: 'brain', structureId: 'right-occipital', label: 'Right occipital lobe', terms: ['right occipital lobe'] },
  { organKey: 'brain', structureId: 'left-hippocampus', label: 'Left hippocampus', terms: ['left hippocampus', 'hippocampus', 'hippocampal'] },
  { organKey: 'brain', structureId: 'right-hippocampus', label: 'Right hippocampus', terms: ['right hippocampus'] },
  { organKey: 'brain', structureId: 'midbrain', label: 'Midbrain', terms: ['midbrain', 'mesencephalon'] },
  { organKey: 'brain', structureId: 'pons', label: 'Pons', terms: ['pons', 'pontine'] },
  { organKey: 'brain', structureId: 'medulla', label: 'Medulla oblongata', terms: ['medulla oblongata', 'medulla', 'brainstem'] },
  { organKey: 'brain', structureId: 'cerebellum', label: 'Cerebellum', terms: ['cerebellum', 'cerebellar'] },
  { organKey: 'brain', structureId: 'left-lateral-ventricle', label: 'Left lateral ventricle', terms: ['left lateral ventricle', 'lateral ventricle', 'cerebral ventricle'] },
  { organKey: 'brain', structureId: 'right-lateral-ventricle', label: 'Right lateral ventricle', terms: ['right lateral ventricle'] },
  { organKey: 'brain', structureId: 'third-ventricle', label: 'Third ventricle', terms: ['third ventricle'] },
  { organKey: 'brain', structureId: 'fourth-ventricle', label: 'Fourth ventricle', terms: ['fourth ventricle'] },
]

const ORGAN_SYNONYMS = {
  heart: ['heart', 'cardiac', 'myocardium', 'pericardium'],
  lungs: ['lungs', 'lung', 'pulmonary', 'respiratory', 'pleura', 'bronchial'],
  brain: ['brain', 'cerebral', 'cerebrum', 'encephalon', 'intracranial', 'neuro'],
  liver: ['liver', 'hepatic', 'hepatomegaly'],
  kidneys: ['kidney', 'kidneys', 'renal'],
  stomach: ['stomach', 'gastric'],
  spleen: ['spleen', 'splenic'],
  pancreas: ['pancreas', 'pancreatic'],
  gallbladder: ['gallbladder', 'biliary'],
  bladder: ['urinary bladder', 'bladder'],
  intestines: ['intestine', 'intestines', 'bowel', 'colon', 'duodenum'],
  esophagus: ['esophagus', 'oesophagus', 'esophageal'],
  larynx: ['larynx', 'laryngeal', 'vocal fold'],
  eye: ['eye', 'eyeball', 'ocular', 'retina'],
}

const AMBIGUOUS_TERMS = {
  ventricle: [
    { organKey: 'heart', structureId: 'left-ventricle', label: 'Left ventricular cavity (Heart)' },
    { organKey: 'heart', structureId: 'right-ventricle', label: 'Right ventricular cavity (Heart)' },
    { organKey: 'brain', structureId: 'left-lateral-ventricle', label: 'Left lateral ventricle (Brain)' },
  ],
  coronary: [
    { organKey: 'heart', structureId: 'left-coronary', label: 'Left coronary artery' },
    { organKey: 'heart', structureId: 'right-coronary', label: 'Right coronary artery' },
  ],
  atrium: [
    { organKey: 'heart', structureId: 'left-atrium', label: 'Left atrium' },
    { organKey: 'heart', structureId: 'right-atrium', label: 'Right atrium' },
  ],
}

let pendingSelectTimer = null

/** Validate that an organKey + optional structureId actually exists in the loaded manifest. */
export function validateManifestStructure(organKey, structureId = null) {
  const organ = ORGANS[organKey]
  if (!organ) return false
  if (!structureId) return true
  return Boolean(organ.model?.structures?.some((s) => s.id === structureId))
}

/**
 * Deterministically maps a single anatomical phrase or entity string to a validated 3D target.
 */
export function mapAnatomicalEntity(rawQuery, contextHint = '') {
  const q = String(rawQuery || '').trim().toLowerCase()
  const ctx = String(contextHint || '').trim().toLowerCase()
  if (!q) return { query: rawQuery, status: 'unmatched', validated: false, reason: 'Empty entity' }

  // 1. Ambiguous terms unless disambiguated by context
  for (const [ambig, candidates] of Object.entries(AMBIGUOUS_TERMS)) {
    if (q === ambig) {
      if (ambig === 'ventricle' && (ctx.includes('brain') || ctx.includes('neuro') || ctx.includes('csf'))) {
        const c = candidates[2]
        return {
          query: rawQuery, status: 'matched', matchType: 'exact-structure',
          mappingSource: 'Contextual disambiguation + manifest lookup',
          validated: validateManifestStructure(c.organKey, c.structureId),
          confidence: 0.9, ...c,
        }
      }
      return {
        query: rawQuery, status: 'ambiguous', matchType: 'ambiguous',
        mappingSource: 'Multiple manifest candidates', validated: false,
        confidence: 0.5, candidates,
        reason: `"${rawQuery}" matches multiple anatomical structures.`,
      }
    }
  }

  // 2. Exact / alias match against detailed OrganUI structures
  for (const entry of STRUCTURE_SYNONYMS) {
    for (let i = 0; i < entry.terms.length; i++) {
      const term = entry.terms[i]
      if (q === term || q.includes(term) || (term.includes(q) && q.length >= 5)) {
        const valid = validateManifestStructure(entry.organKey, entry.structureId)
        if (!valid) continue
        return {
          query: rawQuery,
          status: 'matched',
          matchType: 'exact-structure',
          mappingSource: i === 0 && q === term ? 'Exact anatomical terminology match' : 'Anatomical alias match',
          validated: true,
          confidence: q === term ? 1.0 : 0.92,
          organKey: entry.organKey,
          structureId: entry.structureId,
          label: entry.label,
          system: ORGANS[entry.organKey]?.system,
        }
      }
    }
  }

  // 3. Organ-level match
  for (const [organKey, terms] of Object.entries(ORGAN_SYNONYMS)) {
    if (terms.some((t) => q === t || q.includes(t)) && validateManifestStructure(organKey)) {
      const organ = ORGANS[organKey]
      return {
        query: rawQuery,
        status: 'matched',
        matchType: 'organ-model',
        mappingSource: 'Organ-level manifest match',
        validated: true,
        confidence: 0.88,
        organKey,
        structureId: null,
        label: organ.title,
        system: organ.system,
      }
    }
  }

  // 4. Whole-body BodyParts3D concept / part search
  if (index.parts.size > 0) {
    if (partsOfConcepts([q]).length > 0) {
      return {
        query: rawQuery,
        status: 'matched',
        matchType: 'whole-body-concept',
        mappingSource: 'BodyParts3D concept manifest match',
        validated: true,
        confidence: 0.85,
        concept: q,
        label: q.charAt(0).toUpperCase() + q.slice(1),
      }
    }
    const hits = search(q, 3)
    if (hits.length > 0) {
      const top = hits[0]
      return {
        query: rawQuery,
        status: 'matched',
        matchType: top.kind === 'concept' ? 'whole-body-concept' : 'whole-body-part',
        mappingSource: 'BodyParts3D partial manifest match',
        validated: true,
        confidence: 0.72,
        concept: top.kind === 'concept' ? top.label : null,
        partId: top.kind === 'part' ? top.key : null,
        label: top.label,
      }
    }
  }

  return {
    query: rawQuery,
    status: 'unmatched',
    matchType: 'unmatched',
    mappingSource: 'No manifest match',
    validated: false,
    confidence: 0,
    reason: `No 3D anatomical structure ID matched "${rawQuery}".`,
  }
}

const WHOLE_BODY_CONCEPTS = [
  'femur', 'tibia', 'fibula', 'patella', 'skull', 'mandible', 'vertebral column',
  'clavicle', 'sternum', 'humerus', 'rib cage', 'aorta', 'spinal cord', 'pelvis',
]

const NON_STRUCTURAL_TERMS = [
  'troponin', 'hemoglobin', 'egfr', 'bilirubin', 'spirometry', 'fev1',
  'bone mineral density', 't-score', 'lipid panel',
]

/** Classify sentence context so negative findings never trigger disease overlays. */
export function classifyFindingContext(sentence) {
  const s = String(sentence || '').toLowerCase()
  if (/\b(no abnormality|no evidence|without|absent|unremarkable|clear|normal|symmetric)\b/.test(s)) {
    return { code: 'negative', label: 'Negative finding' }
  }
  if (/\b(history of|prior|previous|status post|remote|remodeling)\b/.test(s)) {
    return { code: 'historical', label: 'Historical finding' }
  }
  if (/\b(possible|equivocal|questionable|cannot exclude|uncertain|unclear)\b/.test(s)) {
    return { code: 'uncertain', label: 'Uncertain finding' }
  }
  return { code: 'positive', label: 'Positive finding' }
}

function pageOfIndex(pages, text, idx) {
  if (!Array.isArray(pages) || !pages.length) return null
  const snippet = text.slice(idx, Math.min(text.length, idx + 40)).trim()
  if (!snippet) return 1
  const found = pages.find((p) => p.text.includes(snippet))
  return found ? found.pageNumber : 1
}

/**
 * Extracts and maps anatomical entities from a block of medical text or structured case data.
 * Distinguishes Exact match, Alias match, Ambiguous match, and Unmatched references,
 * and classifies finding context (positive, negative, historical, uncertain).
 */
export function extractAndMapEntitiesFromText(text, pages = null) {
  const src = String(text || '')
  const lower = src.toLowerCase()
  const results = []
  const seenKeys = new Set()

  const sentenceAt = (idx, len) => {
    const startDot = src.lastIndexOf('.', idx)
    const startNl = src.lastIndexOf('\n', idx)
    const start = Math.max(0, Math.max(startDot, startNl) + 1)
    const endDot = src.indexOf('.', idx + len)
    const endNl = src.indexOf('\n', idx + len)
    const endCandidates = [endDot >= 0 ? endDot + 1 : Infinity, endNl >= 0 ? endNl : Infinity]
    const end = Math.min(src.length, ...endCandidates)
    return src.slice(start, end).trim()
  }

  // 1. Structure-level matches (longest term first)
  const sortedSynonyms = [...STRUCTURE_SYNONYMS].sort((a, b) => {
    const maxA = Math.max(...a.terms.map((t) => t.length))
    const maxB = Math.max(...b.terms.map((t) => t.length))
    return maxB - maxA
  })

  for (const entry of sortedSynonyms) {
    for (let i = 0; i < entry.terms.length; i++) {
      const term = entry.terms[i]
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      const m = re.exec(src)
      if (m) {
        const idx = m.index
        const key = `${entry.organKey}:${entry.structureId}`
        if (!seenKeys.has(key) && validateManifestStructure(entry.organKey, entry.structureId)) {
          seenKeys.add(key)
          const evidence = sentenceAt(idx, term.length)
          const ctx = classifyFindingContext(evidence)
          results.push({
            query: m[0],
            evidence,
            pageNumber: pageOfIndex(pages, src, idx),
            status: 'matched',
            mappingStatus: i === 0 ? 'Exact match' : 'Alias match',
            matchType: 'exact-structure',
            mappingSource: i === 0 ? 'Exact anatomical terminology match' : 'Anatomical alias match',
            findingContext: ctx.code,
            findingContextLabel: ctx.label,
            validated: true,
            organKey: entry.organKey,
            structureId: entry.structureId,
            label: entry.label,
            system: ORGANS[entry.organKey]?.system,
          })
        }
        break
      }
    }
  }

  // 2. Organ-level matches if not already covered by a specific structure in that organ
  for (const [organKey, terms] of Object.entries(ORGAN_SYNONYMS)) {
    if (results.some((r) => r.organKey === organKey)) continue
    for (let i = 0; i < terms.length; i++) {
      const term = terms[i]
      const re = new RegExp(`\\b${term}\\b`, 'i')
      const m = re.exec(src)
      if (m && validateManifestStructure(organKey)) {
        const idx = m.index
        const evidence = sentenceAt(idx, term.length)
        const ctx = classifyFindingContext(evidence)
        results.push({
          query: m[0],
          evidence,
          pageNumber: pageOfIndex(pages, src, idx),
          status: 'matched',
          mappingStatus: i === 0 ? 'Exact match' : 'Alias match',
          matchType: 'organ-model',
          mappingSource: 'Organ-level manifest match',
          findingContext: ctx.code,
          findingContextLabel: ctx.label,
          validated: true,
          organKey,
          structureId: null,
          label: ORGANS[organKey].title,
          system: ORGANS[organKey].system,
        })
        break
      }
    }
  }

  // 3. Whole-body skeletal/vascular concepts
  for (const concept of WHOLE_BODY_CONCEPTS) {
    const re = new RegExp(`\\b${concept}\\b`, 'i')
    const m = re.exec(src)
    if (m) {
      const idx = m.index
      const evidence = sentenceAt(idx, concept.length)
      const ctx = classifyFindingContext(evidence)
      results.push({
        query: m[0],
        evidence,
        pageNumber: pageOfIndex(pages, src, idx),
        status: 'matched',
        mappingStatus: 'Exact match',
        matchType: 'whole-body-concept',
        mappingSource: 'BodyParts3D concept manifest match',
        findingContext: ctx.code,
        findingContextLabel: ctx.label,
        validated: true,
        concept,
        label: concept.charAt(0).toUpperCase() + concept.slice(1),
      })
    }
  }

  // 4. Standalone ambiguous terms (when not part of a longer left/right phrase)
  for (const [ambig, candidates] of Object.entries(AMBIGUOUS_TERMS)) {
    const re = new RegExp(`\\b${ambig}\\b`, 'gi')
    let m
    while ((m = re.exec(src)) !== null) {
      const before = lower.slice(Math.max(0, m.index - 16), m.index)
      if (/(left|right|lateral|third|fourth|ventricular)\s+$/.test(before)) continue
      const evidence = sentenceAt(m.index, ambig.length)
      const ctx = classifyFindingContext(evidence)
      results.push({
        query: m[0],
        evidence,
        pageNumber: pageOfIndex(pages, src, m.index),
        status: 'ambiguous',
        mappingStatus: 'Ambiguous match',
        matchType: 'ambiguous',
        mappingSource: 'Multiple manifest candidates',
        findingContext: ctx.code,
        findingContextLabel: ctx.label,
        validated: false,
        candidates,
        label: `${ambig.charAt(0).toUpperCase() + ambig.slice(1)} (ambiguous)`,
        reason: `"${m[0]}" matches multiple anatomical structures in the manifest.`,
      })
      break
    }
  }

  // 5. Non-structural clinical/lab terms explicitly surfaced as Unmatched
  for (const term of NON_STRUCTURAL_TERMS) {
    const re = new RegExp(`\\b${term}\\b`, 'i')
    const m = re.exec(src)
    if (m) {
      const evidence = sentenceAt(m.index, term.length)
      results.push({
        query: m[0],
        evidence,
        pageNumber: pageOfIndex(pages, src, m.index),
        status: 'unmatched',
        mappingStatus: 'Unmatched',
        matchType: 'unmatched',
        mappingSource: 'No 3D anatomical mesh ID',
        findingContext: 'unmatched',
        findingContextLabel: 'Unmatched reference',
        validated: false,
        label: m[0],
        reason: `"${m[0]}" is a clinical/laboratory parameter without a corresponding 3D anatomical structure ID.`,
      })
    }
  }

  return results
}

// ─── Intelligent Camera Director (reuses existing CameraControls & useAtlas) ───
const viewHistory = []
let viewCursor = -1

function recordView(action) {
  viewHistory.splice(viewCursor + 1)
  viewHistory.push(action)
  viewCursor = viewHistory.length - 1
}

export const canPrevView = () => viewCursor > 0
export const canNextView = () => viewCursor >= 0 && viewCursor < viewHistory.length - 1

function applyDirectorAction(action) {
  const st = useAtlas.getState()
  if (!st.ready || !action) return false
  if (action.type === 'overview') {
    st.setOrganMode('anatomy')
    st.showAll()
    return true
  }
  if (action.type === 'system') {
    st.setOrganMode('anatomy')
    st.showSystem(action.systemId)
    return true
  }
  if (action.type === 'entity') {
    return focusEntityIn3D(action.mapped, { skipHistory: true, simulation: action.simulation })
  }
  return false
}

export function prevCameraView() {
  if (!canPrevView()) return false
  viewCursor--
  return applyDirectorAction(viewHistory[viewCursor])
}

export function nextCameraView() {
  if (!canNextView()) return false
  viewCursor++
  return applyDirectorAction(viewHistory[viewCursor])
}

export function directorOverview() {
  recordView({ type: 'overview' })
  return applyDirectorAction({ type: 'overview' })
}

export function directorSystem(systemId) {
  recordView({ type: 'system', systemId })
  return applyDirectorAction({ type: 'system', systemId })
}

/**
 * Synchronizes the 3D scene with a validated mapped entity: opens the organ, triggers smooth
 * camera flight, and highlights the exact structure once the detail model lifts.
 */
export function focusEntityIn3D(mapped, opts = {}) {
  if (!mapped || mapped.status !== 'matched') return false
  const st = useAtlas.getState()
  if (!st.ready) return false

  if (!opts.skipHistory) {
    recordView({ type: 'entity', mapped, simulation: Boolean(opts.simulation) })
  }

  if (pendingSelectTimer) {
    clearTimeout(pendingSelectTimer)
    pendingSelectTimer = null
  }

  if (mapped.organKey && ORGANS[mapped.organKey]) {
    if (opts.simulation !== undefined) {
      st.setOrganMode(opts.simulation ? 'simulation' : 'anatomy')
    }
    const alreadyOpen = st.selection?.kind === 'organ' && st.selection.organKey === mapped.organKey && st.organPhase === 'detail'
    if (alreadyOpen) {
      if (mapped.structureId) {
        if (st.structureId !== mapped.structureId) st.selectStructure(mapped.structureId)
      } else if (st.structureId) {
        st.selectStructure(st.structureId)
      }
      return true
    }

    st.openOrgan(mapped.organKey)
    if (mapped.structureId) {
      pendingSelectTimer = setTimeout(() => {
        const cur = useAtlas.getState()
        if (cur.selection?.organKey === mapped.organKey) {
          useAtlas.setState({ structureId: mapped.structureId })
        }
      }, ms(MOTION.lift.at + 0.12))
    }
    return true
  }

  if (mapped.concept) {
    st.selectConcept(mapped.concept)
    return true
  }
  if (mapped.partId) {
    st.selectPart(mapped.partId)
    return true
  }
  return false
}
