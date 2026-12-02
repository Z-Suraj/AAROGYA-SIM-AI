import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})

try {
  const { GUIDED_TOURS } = await vite.ssrLoadModule('/src/data/guidedTours.js')
  const { SYNTHETIC_REPORTS } = await vite.ssrLoadModule('/src/data/syntheticReports.js')
  const { validateReportFile } = await vite.ssrLoadModule('/src/engine/reportProcessor.js')
  const { classifyTopicProgress, generateRecommendations, buildPersonalizedPathway } = await vite.ssrLoadModule('/src/engine/adaptiveEngine.js')
  const {
    mapAnatomicalEntity,
    validateManifestStructure,
    classifyFindingContext,
    extractAndMapEntitiesFromText,
  } = await vite.ssrLoadModule('/src/engine/anatomyMapper.js')
  const { SIMULATIONS } = await vite.ssrLoadModule('/src/engine/simulations.js')
  const { ALLOWED_ACTION_TYPES, parseDeterministicIntent } = await vite.ssrLoadModule('/src/engine/aiActionEngine.js')

  const models = JSON.parse(fs.readFileSync('src/organ-models.json', 'utf8'))
  const cases = JSON.parse(fs.readFileSync('src/data/virtualPatients.json', 'utf8'))

  // 1. Validate Guided Tours against organ-models.json
  for (const tour of GUIDED_TOURS) {
    const valid = new Set(models[tour.organKey]?.structures?.map((s) => s.id) ?? [])
    const missing = tour.steps.filter((s) => !valid.has(s.structureId))
    if (missing.length) throw new Error(`Tour ${tour.id} has invalid structure IDs`)
  }

  // 2. Validate Virtual Patient Cases against organ-models.json
  if (cases.length < 3) throw new Error('Expected at least 3 virtual patient cases')
  for (const c of cases) {
    if (c.stages?.length !== 6) throw new Error(`Case ${c.id} must have 6 stages`)
    for (const t of c.identificationTasks ?? []) {
      const ok = models[t.organKey]?.structures?.some((s) => s.id === t.expectedStructureId)
      if (!ok) throw new Error(`Case ${c.id} has invalid 3D identification target: ${t.expectedStructureId}`)
    }
  }

  // 3. Validate Simulations against organ-models.json
  for (const [key, sim] of Object.entries(SIMULATIONS)) {
    if (!sim.validated || sim.structures.length === 0) throw new Error(`Simulation ${key} failed manifest validation`)
  }

  // 4. Anatomical Entity Mapping, Invalid IDs & Ambiguous References
  const exactLeft = mapAnatomicalEntity('left ventricle')
  if (exactLeft.status !== 'matched' || exactLeft.structureId !== 'left-ventricle') throw new Error('Left ventricle mapping failed')

  const rightBronch = mapAnatomicalEntity('right bronchial tree')
  if (rightBronch.status !== 'matched' || rightBronch.structureId !== 'FMA26661') throw new Error('Right bronchial tree mapping failed')

  const ambig = mapAnatomicalEntity('ventricle')
  if (ambig.status !== 'ambiguous' || !ambig.candidates?.length) throw new Error('Ambiguous ventricle check failed')

  const disambig = mapAnatomicalEntity('ventricle', 'brain csf')
  if (disambig.status !== 'matched' || disambig.organKey !== 'brain') throw new Error('Contextual ventricle disambiguation failed')

  const invalid = mapAnatomicalEntity('nonexistent-xyz-organ')
  if (invalid.status !== 'unmatched' || invalid.validated) throw new Error('Invalid entity was not rejected')
  if (validateManifestStructure('heart', 'fake-id-999')) throw new Error('Fake structure ID passed manifest validation')

  // 5. Report Negation & Entity Recognition
  if (classifyFindingContext('No abnormality in the left lung.').code !== 'negative') throw new Error('Negation detection failed')
  if (classifyFindingContext('Prior history of clavicle remodeling.').code !== 'historical') throw new Error('Historical context failed')
  const reportEntities = extractAndMapEntitiesFromText(SYNTHETIC_REPORTS[0].text)
  if (!reportEntities.some((e) => e.structureId === 'ascending-aorta')) throw new Error('Report extraction failed for ascending aorta')
  if (!reportEntities.some((e) => e.status === 'ambiguous')) throw new Error('Report ambiguous detection failed')
  if (!reportEntities.some((e) => e.status === 'unmatched')) throw new Error('Report unmatched lab term detection failed')

  // 6. Synthetic Reports & File Validation
  if (SYNTHETIC_REPORTS.length !== 5) throw new Error('Expected 5 synthetic demonstration reports')
  if (!validateReportFile({ name: 'demo.pdf', size: 1024 }).ok) throw new Error('Valid PDF rejected')
  if (validateReportFile({ name: 'bad.exe', size: 1024 }).ok) throw new Error('Invalid extension accepted')
  if (validateReportFile({ name: 'big.pdf', size: 20 * 1024 * 1024 }).ok) throw new Error('Oversize PDF accepted')

  // 7. AI Action Allowlist & Intent Parser
  const intents = [
    ['Show me the human heart.', 'SELECT_ORGAN'],
    ['Highlight the left ventricle.', 'FOCUS_STRUCTURE'],
    ['Show the respiratory system.', 'ISOLATE_SYSTEM'],
    ['Open the heart simulation.', 'OPEN_SIMULATION'],
    ['Reset the anatomy view.', 'RESET_VIEW'],
  ]
  for (const [cmd, expectedType] of intents) {
    const parsed = parseDeterministicIntent(cmd)
    if (!parsed.length || parsed[0].type !== expectedType || !ALLOWED_ACTION_TYPES.has(parsed[0].type)) {
      throw new Error(`Intent parse failed for "${cmd}"`)
    }
  }

  // 8. Adaptive Assessment Scoring, Recommendations & Pathway
  if (classifyTopicProgress(0, 0).level !== 'Not Started') throw new Error('Expected Not Started')
  if (classifyTopicProgress(2, 0).level !== 'Practicing') throw new Error('Expected Practicing for <3 attempts')
  if (classifyTopicProgress(4, 0).level !== 'Demonstrated Understanding') throw new Error('Expected Demonstrated Understanding')
  const recs = generateRecommendations({ topicStats: { Cardiovascular: { correct: 0, incorrect: 3 } } })
  if (recs.length === 0 || !recs[0].reason) throw new Error('Recommendations failed')
  const pathway = buildPersonalizedPathway({ topicStats: { Cardiovascular: { correct: 0, incorrect: 3 } } })
  if (pathway.steps.length !== 6) throw new Error('Pathway failed')

  // 9. Security & Icon Audit across src/
  const iconSrc = fs.readFileSync('src/ui/Icon.jsx', 'utf8')
  const iconNames = new Set([...iconSrc.matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]))
  const walk = (dir) => fs.readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f)
    return fs.statSync(p).isDirectory() ? walk(p) : /\.(js|jsx)$/.test(f) ? [p] : []
  })
  for (const file of walk('src')) {
    const txt = fs.readFileSync(file, 'utf8')
    if (/AIza[0-9A-Za-z_-]{20,}/.test(txt) || /VITE_GEMINI_API_KEY/.test(txt)) {
      throw new Error(`Potential exposed API credential in ${file}`)
    }
    for (const m of txt.matchAll(/<Icon\s+name=["']([a-zA-Z0-9_]+)["']/g)) {
      if (!iconNames.has(m[1])) throw new Error(`Missing icon "${m[1]}" in ${file}`)
    }
  }

  console.log('ALL VALIDATION CHECKS PASSED:', {
    guidedTours: GUIDED_TOURS.length,
    virtualPatientCases: cases.length,
    simulations: Object.keys(SIMULATIONS).length,
    syntheticReports: SYNTHETIC_REPORTS.length,
    intentCommandsTested: intents.length,
  })
} finally {
  await vite.close()
}
