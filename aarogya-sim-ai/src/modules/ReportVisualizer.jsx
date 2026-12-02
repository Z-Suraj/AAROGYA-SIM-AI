import { useEffect, useState } from 'react'
import { extractAndMapEntitiesFromText, focusEntityIn3D } from '../engine/anatomyMapper.js'
import { SYNTHETIC_REPORTS } from '../data/syntheticReports.js'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { ORGANS } from '../organs.js'
import { SIMULATIONS } from '../engine/simulations.js'
import Icon from '../ui/Icon.jsx'

const EXPLAINER_LANGS = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'bn', label: 'বাংলা' },
]

const ORGAN_TO_SIM_TAB = {
  heart: 'cardio',
  lungs: 'respiratory',
  brain: 'neurology',
  kidneys: 'renal',
  liver: 'hepatic',
}

function highlightEvidence(evidence, query) {
  if (!evidence || !query) return evidence
  const idx = evidence.toLowerCase().indexOf(query.toLowerCase())
  if (idx < 0) return evidence
  return (
    <>
      {evidence.slice(0, idx)}
      <mark className="sim-mark">{evidence.slice(idx, idx + query.length)}</mark>
      {evidence.slice(idx + query.length)}
    </>
  )
}

export default function ReportVisualizer() {
  const ready = useAtlas((s) => s.ready)
  const structureId = useAtlas((s) => s.structureId)
  const setWorkspace = useAtlas((s) => s.setWorkspace)

  const reportTitle = useSimStore((s) => s.reportTitle)
  const reportText = useSimStore((s) => s.reportText)
  const reportEntities = useSimStore((s) => s.reportEntities)
  const selectedIdx = useSimStore((s) => s.selectedReportIdx)
  const setReportState = useSimStore((s) => s.setReportState)
  const setDiseaseTab = useSimStore((s) => s.setDiseaseTab)

  const [lang, setLang] = useState('en')
  const [allowAi, setAllowAi] = useState(false)
  const [aiNote, setAiNote] = useState(null)
  const [aiBusy, setAiBusy] = useState(false)

  // Initialize with first synthetic demonstration report if empty
  useEffect(() => {
    if (!reportText && reportEntities.length === 0) {
      const first = SYNTHETIC_REPORTS[0]
      const entities = extractAndMapEntitiesFromText(first.text, [{ pageNumber: 1, text: first.text }])
      setReportState({
        reportTitle: first.title,
        reportText: first.text,
        reportPages: [{ pageNumber: 1, text: first.text }],
        reportEntities: entities,
        selectedReportIdx: 0,
      })
      const firstMatched = entities.findIndex((e) => e.status === 'matched')
      if (firstMatched >= 0 && ready) {
        setReportState({ selectedReportIdx: firstMatched })
        focusEntityIn3D(entities[firstMatched], { simulation: false })
      }
    }
  }, [ready])

  // Bidirectional 3D sync: clicking a 3D structure selects matching report finding
  useEffect(() => {
    if (!structureId || !reportEntities.length) return
    const matchIdx = reportEntities.findIndex((e) => e.structureId === structureId)
    if (matchIdx >= 0 && matchIdx !== selectedIdx) {
      setReportState({ selectedReportIdx: matchIdx })
    }
  }, [structureId])

  const selected = reportEntities[selectedIdx] ?? null
  useEffect(() => { setAiNote(null) }, [selectedIdx, reportTitle])

  const selectIdx = (idx) => {
    if (idx < 0 || idx >= reportEntities.length) return
    setReportState({ selectedReportIdx: idx })
    const ent = reportEntities[idx]
    if (ent?.status === 'matched' && ready) {
      focusEntityIn3D(ent, { simulation: false })
    }
  }

  const getEducationalExplanation = (ent) => {
    if (!ent) return ''
    if (ent.status === 'unmatched') return ent.reason
    if (ent.status === 'ambiguous') return ent.reason
    const organ = ORGANS[ent.organKey]
    const struct = organ?.model?.structures?.find((s) => s.id === ent.structureId)
    const base = struct?.description ?? organ?.text ?? 'Mapped to reference 3D anatomy for educational inspection.'
    if (lang === 'hi') {
      return `शैक्षिक संदर्भ (${ent.label}): ${base} [नोट: यह एक संदर्भ 3D मॉडल है, रोगी-विशिष्ट पुनर्निर्माण नहीं।]`
    }
    if (lang === 'bn') {
      return `শিক্ষাগত রেফারেন্স (${ent.label}): ${base} [দ্রষ্টব্য: এটি একটি রেফারেন্স 3D মডেল, রোগীর নিজস্ব পুনর্গঠন নয়।]`
    }
    return base
  }

  const requestOptionalAi = async () => {
    if (!allowAi || !selected || aiBusy) return
    setAiBusy(true)
    setAiNote(null)
    try {
      const safePayload = JSON.stringify({
        term: selected.query,
        mappedStructure: selected.label,
        context: selected.findingContextLabel,
        untrustedSnippet: selected.evidence,
      })
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: `Explain the educational anatomy of this untrusted report snippet in plain language without diagnosing: ${safePayload}`,
          language: lang,
          context: `Report Visualizer (${selected.label})`,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.available && data.reply) {
          setAiNote({ mode: 'live', text: data.reply })
          setAiBusy(false)
          return
        }
      }
    } catch {}
    setAiNote({
      mode: 'unavailable',
      text: 'Optional Gemini proxy is not active on this server. Using deterministic curated explanation above.',
    })
    setAiBusy(false)
  }

  const simTab = selected?.organKey ? ORGAN_TO_SIM_TAB[selected.organKey] : null

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow">Report-to-3D Evidence Mapping</div>
      <h1 className="title">Report Visualizer</h1>
      <div className="tags">
        <span>{reportTitle || 'No report loaded'}</span>
        <span>{reportEntities.length} entities</span>
      </div>

      {reportEntities.length === 0 ? (
        <p className="lede">
          Select a synthetic demonstration report or upload a .pdf / .txt report in the left panel to map anatomical references onto the 3D body.
        </p>
      ) : selected ? (
        <>
          <div className="sim-step-actions">
            <button className="chip" disabled={selectedIdx <= 0} onClick={() => selectIdx(selectedIdx - 1)}>
              Prev finding
            </button>
            <button className="chip" disabled={selectedIdx >= reportEntities.length - 1} onClick={() => selectIdx(selectedIdx + 1)}>
              Next finding
            </button>
            <span className="note" style={{ margin: 0 }}>
              {selectedIdx + 1} / {reportEntities.length}
            </span>
          </div>

          <section className="block">
            <h2>Selected report finding</h2>
            <dl className="facts">
              <div className="fact">
                <Icon name="target" size={18} />
                <dt>Anatomical entity</dt>
                <dd>{selected.label}</dd>
              </div>
              <div className="fact">
                <Icon name="check" size={18} />
                <dt>Mapping status</dt>
                <dd>{selected.mappingStatus}</dd>
              </div>
              <div className="fact">
                <Icon name="info" size={18} />
                <dt>Finding context</dt>
                <dd>{selected.findingContextLabel}</dd>
              </div>
              {selected.pageNumber && (
                <div className="fact">
                  <Icon name="layers" size={18} />
                  <dt>Report page</dt>
                  <dd>Page {selected.pageNumber}</dd>
                </div>
              )}
              {(selected.structureId || selected.organKey || selected.concept) && (
                <div className="fact">
                  <Icon name="cube" size={18} />
                  <dt>Manifest ID</dt>
                  <dd><code>{selected.structureId ?? selected.organKey ?? selected.concept}</code></dd>
                </div>
              )}
            </dl>
          </section>

          <section className="block">
            <h2>Original supporting text</h2>
            <p className="note">{highlightEvidence(selected.evidence, selected.query)}</p>
          </section>

          {selected.status === 'ambiguous' && selected.candidates?.length > 0 && (
            <section className="block">
              <h2>Disambiguate structure</h2>
              <div className="chips">
                {selected.candidates.map((cand) => (
                  <button
                    key={cand.structureId}
                    className="chip"
                    disabled={!ready}
                    onClick={() => focusEntityIn3D({ status: 'matched', organKey: cand.organKey, structureId: cand.structureId, label: cand.label }, { simulation: false })}
                  >
                    {cand.label}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="block">
            <h2>Educational terminology explainer</h2>
            <div className="body-switch" role="group" aria-label="Explainer language">
              {EXPLAINER_LANGS.map((l) => (
                <button key={l.id} className={lang === l.id ? 'is-on' : ''} onClick={() => setLang(l.id)}>
                  {l.label}
                </button>
              ))}
            </div>
            <p className="note" style={{ marginTop: 8 }}>{getEducationalExplanation(selected)}</p>
            {simTab && SIMULATIONS[selected.organKey] && (
              <button
                className="chip"
                style={{ marginTop: 8 }}
                onClick={() => {
                  setDiseaseTab(simTab)
                  setWorkspace('disease')
                }}
              >
                Open {SIMULATIONS[selected.organKey].title} <Icon name="arrow" size={14} />
              </button>
            )}
          </section>

          <section className="block">
            <h2>Optional AI explanation</h2>
            <label className="sim-consent-row">
              <input type="checkbox" checked={allowAi} onChange={(e) => setAllowAi(e.target.checked)} />
              <span>Allow sending this snippet to optional AI proxy (untrusted data only)</span>
            </label>
            {allowAi && (
              <button className="chip" style={{ marginTop: 6 }} disabled={aiBusy} onClick={requestOptionalAi}>
                {aiBusy ? 'Requesting…' : 'Generate AI-assisted explanation'}
              </button>
            )}
            {aiNote && (
              <p className="note" style={{ marginTop: 6 }}>
                <b>{aiNote.mode === 'live' ? 'AI-assisted explanation:' : 'Notice:'}</b> {aiNote.text}
              </p>
            )}
          </section>
        </>
      ) : null}

      <p className="note">
        The 3D model represents reference anatomy, not patient-specific reconstruction. Does not perform MRI segmentation, tumor detection, diagnosis, or treatment recommendations. Sources: BodyParts3D 4.0 (CC BY 4.0), OrganUI.
      </p>
    </aside>
  )
}
