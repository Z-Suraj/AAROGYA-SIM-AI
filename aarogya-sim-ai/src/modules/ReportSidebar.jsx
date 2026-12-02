import { useRef } from 'react'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { SYNTHETIC_REPORTS } from '../data/syntheticReports.js'
import { processReportFile } from '../engine/reportProcessor.js'
import { extractAndMapEntitiesFromText, focusEntityIn3D } from '../engine/anatomyMapper.js'
import Icon from '../ui/Icon.jsx'

export default function ReportSidebar() {
  const ready = useAtlas((s) => s.ready)
  const reportTitle = useSimStore((s) => s.reportTitle)
  const reportText = useSimStore((s) => s.reportText)
  const reportPages = useSimStore((s) => s.reportPages)
  const reportEntities = useSimStore((s) => s.reportEntities)
  const selectedReportIdx = useSimStore((s) => s.selectedReportIdx)
  const reportProgress = useSimStore((s) => s.reportProgress)
  const reportProcessing = useSimStore((s) => s.reportProcessing)
  const reportError = useSimStore((s) => s.reportError)
  const setReportState = useSimStore((s) => s.setReportState)
  const clearReport = useSimStore((s) => s.clearReport)
  const logActivity = useSimStore((s) => s.logActivity)

  const abortRef = useRef(null)
  const fileInputRef = useRef(null)

  const runExtraction = (text, title, pages = null) => {
    const entities = extractAndMapEntitiesFromText(text, pages)
    setReportState({
      reportTitle: title,
      reportText: text,
      reportPages: pages,
      reportEntities: entities,
      selectedReportIdx: 0,
      reportError: null,
      reportProcessing: false,
      reportProgress: 1,
    })
    const firstMatched = entities.findIndex((e) => e.status === 'matched')
    if (firstMatched >= 0) {
      setReportState({ selectedReportIdx: firstMatched })
      if (ready) focusEntityIn3D(entities[firstMatched], { simulation: false })
    }
    logActivity('report', `Analyzed: ${title || 'Manual Report'}`, `${entities.length} entities recognized`)
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setReportState({
      reportProcessing: true,
      reportProgress: 0.05,
      reportError: null,
      reportTitle: file.name,
    })

    try {
      const res = await processReportFile(file, {
        signal: controller.signal,
        onProgress: (p) => setReportState({ reportProgress: p }),
      })
      runExtraction(res.text, file.name, res.pages)
    } catch (err) {
      if (err.name === 'AbortError') {
        setReportState({ reportProcessing: false, reportProgress: 0, reportError: 'Processing cancelled.' })
      } else {
        setReportState({ reportProcessing: false, reportProgress: 0, reportError: err.message || 'Extraction failed.' })
      }
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const cancelUpload = () => {
    abortRef.current?.abort()
  }

  const handleClear = () => {
    abortRef.current?.abort()
    clearReport()
  }

  const selectEntity = (idx) => {
    setReportState({ selectedReportIdx: idx })
    const ent = reportEntities[idx]
    if (ent?.status === 'matched' && ready) {
      // Negative findings must never activate a disease overlay
      focusEntityIn3D(ent, { simulation: false })
    }
  }

  return (
    <>
      <div className="nav-label">Sample Report Library</div>
      {SYNTHETIC_REPORTS.map((r) => (
        <button
          key={r.id}
          className={`nav-row ${reportTitle === r.title ? 'is-active' : ''}`}
          onClick={() => runExtraction(r.text, r.title, [{ pageNumber: 1, text: r.text }])}
        >
          <Icon name="fileText" size={15} />
          <span className="nav-text">
            <span className="nav-title">{r.title}</span>
            <span className="nav-sub">{r.tag}</span>
          </span>
        </button>
      ))}

      <div className="nav-label">Upload Report (.pdf / .txt)</div>
      <div className="side-stage-btns">
        <label className="chip sim-upload-label">
          <Icon name="upload" size={13} /> Upload
          <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md" onChange={handleUpload} hidden />
        </label>
        {reportProcessing && (
          <button className="chip" onClick={cancelUpload}>Cancel</button>
        )}
        {(reportText || reportEntities.length > 0) && (
          <button className="chip" onClick={handleClear}>Clear</button>
        )}
      </div>

      {reportProcessing && (
        <div className="side-note">
          Extracting text… {Math.round(reportProgress * 100)}%
          <div className="region-bar"><span className="region-fill" style={{ '--w': `${Math.round(reportProgress * 100)}%` }} /></div>
        </div>
      )}

      {reportError && <p className="side-note sim-err-text">{reportError}</p>}

      <div className="nav-label">Report Text</div>
      <div className="side-chips">
        <textarea
          className="sim-textarea"
          rows={4}
          value={reportText}
          onChange={(e) => setReportState({ reportText: e.target.value })}
          placeholder="Paste educational report text or choose a sample above..."
          aria-label="Report text preview"
        />
        <button
          className="chip"
          style={{ marginTop: 6 }}
          disabled={!reportText.trim() || reportProcessing}
          onClick={() => runExtraction(reportText, reportTitle || 'Manual Report Input', reportPages)}
        >
          Extract &amp; map entities
        </button>
      </div>

      {reportEntities.length > 0 && (
        <>
          <div className="nav-label">Identified Entities ({reportEntities.length})</div>
          {reportEntities.map((ent, idx) => (
            <button
              key={`${ent.label}-${idx}`}
              className={`nav-row ${selectedReportIdx === idx ? 'is-active' : ''}`}
              onClick={() => selectEntity(idx)}
            >
              <Icon name={ent.status === 'matched' ? 'target' : 'info'} size={15} />
              <span className="nav-text">
                <span className="nav-title">{ent.label}</span>
                <span className="nav-sub">{ent.mappingStatus} · {ent.findingContextLabel}</span>
              </span>
            </button>
          ))}
        </>
      )}
    </>
  )
}
