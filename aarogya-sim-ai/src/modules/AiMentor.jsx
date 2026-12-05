import { useEffect, useMemo, useRef, useState } from 'react'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { useAutopilot } from '../autopilot/autopilotStore.js'
import { ORGANS } from '../organs.js'
import { SYSTEM_BY_ID } from '../data.js'
import { GUIDED_TOURS } from '../data/guidedTours.js'
import { validateAndExecuteActions, parseDeterministicIntent } from '../engine/aiActionEngine.js'
import { mapAnatomicalEntity, focusEntityIn3D } from '../engine/anatomyMapper.js'
import {
  ENGLISH_LOCALE,
  DEFAULT_SPEECH_RATE,
  DEFAULT_SPEECH_PITCH,
  subscribeVoices,
  compatibleMaleEnglishVoices,
  speakEnglish,
  pauseSpeech,
  resumeSpeech,
  stopSpeech,
} from '../engine/voiceEngine.js'

const VOICE_PREFS_KEY = 'aarogya-mentor-voice-v1'
function loadVoicePrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}')
    return {
      voiceURI: typeof raw.voiceURI === 'string' ? raw.voiceURI : '',
      rate: Number.isFinite(Number(raw.rate)) ? Number(raw.rate) : DEFAULT_SPEECH_RATE,
    }
  } catch {
    return { voiceURI: '', rate: DEFAULT_SPEECH_RATE }
  }
}
function saveVoicePrefs(voiceURI, rate) {
  try { localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({ voiceURI, rate })) } catch {}
}
import Icon from '../ui/Icon.jsx'

const SUGGESTED_QUESTIONS = [
  'Show me the human heart',
  'Highlight the left ventricle',
  'Open the lungs simulation',
  'Reset the anatomical view',
]

const CLINICAL_ADVICE_RE = /\b(diagnose me|my symptoms|prescribe|medication|dosage|should i take|am i having a heart attack|cancer|treatment plan)\b/i

function buildOfflineResponse(question, ctx) {
  if (CLINICAL_ADVICE_RE.test(question)) {
    return {
      text: 'I am an educational anatomy mentor, not a clinician, and cannot provide personal diagnoses or treatment advice. Please consult a qualified healthcare professional for medical concerns.',
      actions: [],
    }
  }

  const actions = parseDeterministicIntent(question)
  const firstTarget = actions[0]?.target
  const mapped = firstTarget ? mapAnatomicalEntity(firstTarget) : mapAnatomicalEntity(question)
  const organKey = mapped.organKey || ctx.organKey
  const organ = organKey ? ORGANS[organKey] : null
  const structId = mapped.structureId || ctx.structureId
  const struct = organ?.model?.structures?.find((s) => s.id === structId)

  if (struct) {
    return { text: `${struct.label} (${organ.title} — ${organ.latin}): ${struct.description} (Source: BodyParts3D 4.0 / OrganUI)`, actions }
  }
  if (organ) {
    const facts = organ.facts.map(([, k, v]) => `${k}: ${v}`).join(' · ')
    return { text: `${organ.title} (${organ.latin}): ${organ.text}${facts ? ` (${facts})` : ''}`, actions }
  }
  if (ctx.system) {
    const sys = SYSTEM_BY_ID[ctx.system]
    return { text: `${sys?.name} (${sys?.latin}): ${sys?.blurb ?? ''}`, actions }
  }
  return {
    text: 'Try asking about a structure (e.g., "Show me the human heart", "Highlight the left ventricle", or "Reset the anatomical view").',
    actions,
  }
}

export default function AiMentor() {
  const ready = useAtlas((s) => s.ready)
  const selection = useAtlas((s) => s.selection)
  const structureId = useAtlas((s) => s.structureId)
  const focusSystem = useAtlas((s) => s.focusSystem)
  const workspace = useAtlas((s) => s.workspace)
  const organMode = useAtlas((s) => s.organMode)
  const toggleMentor = useAtlas((s) => s.toggleMentor)
  const openOrgan = useAtlas((s) => s.openOrgan)

  const activeCaseId = useSimStore((s) => s.activeCaseId)
  const activeCaseStep = useSimStore((s) => s.activeCaseStep)
  const reportEntities = useSimStore((s) => s.reportEntities)
  const selectedReportIdx = useSimStore((s) => s.selectedReportIdx)

  const [tab, setTab] = useState('chat')
  const [input, setInput] = useState('')
  const [liveTranscript, setLiveTranscript] = useState('')
  const [loading, setLoading] = useState(false)
  const [onlineMode, setOnlineMode] = useState(false)

  // English male audio playback state (persisted)
  const initialVoicePrefs = useMemo(loadVoicePrefs, [])
  const [allVoices, setAllVoices] = useState([])
  const [autoRead, setAutoRead] = useState(true)
  const [speechRate, setSpeechRate] = useState(initialVoicePrefs.rate)
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(initialVoicePrefs.voiceURI)
  const [audioState, setAudioState] = useState('idle') // 'idle' | 'playing' | 'paused' | 'unavailable' | 'error'
  const [audioNotice, setAudioNotice] = useState(null)

  const [micState, setMicState] = useState('Idle') // 'Idle' | 'Listening' | 'Processing' | 'Responding' | 'Error'
  const [micError, setMicError] = useState(null)
  const [messages, setMessages] = useState([
    {
      id: 'init',
      role: 'assistant',
      mode: 'offline',
      text: 'Ask about any 3D organ or use voice commands like "Show me the human heart".',
    },
  ])

  // Guided Tour State
  const [activeTour, setActiveTour] = useState(null)
  const [tourStepIdx, setTourStepIdx] = useState(0)
  const [tourPaused, setTourPaused] = useState(false)
  const [tourQuizPick, setTourQuizPick] = useState(null)

  const abortRef = useRef(null)
  const recognitionRef = useRef(null)
  const manualStopRef = useRef(false)
  const prevAudioStateRef = useRef('idle')

  const SpeechRecognitionApi = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const compatibleVoices = useMemo(() => compatibleMaleEnglishVoices(allVoices), [allVoices])

  useEffect(() => {
    const unsub = subscribeVoices((voices) => setAllVoices(voices))
    return () => {
      unsub()
      abortRef.current?.abort()
      try { recognitionRef.current?.stop() } catch {}
      stopSpeech()
      useSimStore.getState().setMentorActivity('idle')
    }
  }, [])

  // Sync live AI Mentor activity state to the animated robot icon
  useEffect(() => {
    const nextActivity =
      audioState === 'playing'
        ? 'speaking'
        : loading
          ? 'thinking'
          : micState === 'Listening'
            ? 'listening'
            : 'idle'
    useSimStore.getState().setMentorActivity(nextActivity)

    if (prevAudioStateRef.current === 'playing' && audioState === 'idle') {
      useSimStore.getState().triggerMentorCompleted()
    }
    prevAudioStateRef.current = audioState
  }, [audioState, loading, micState])

  useEffect(() => {
    if (compatibleVoices.length === 0) return
    const validSaved = compatibleVoices.some((v) => v.voiceURI === selectedVoiceURI)
    if (!validSaved) {
      const preferred = compatibleVoices[0].voiceURI
      setSelectedVoiceURI(preferred)
      saveVoicePrefs(preferred, speechRate)
    }
  }, [compatibleVoices, selectedVoiceURI, speechRate])

  const organKey = selection?.kind === 'organ' ? selection.organKey : null
  const activeReportFinding = workspace === 'reports' ? reportEntities[selectedReportIdx] : null

  const contextSnapshot = {
    workspace,
    organMode,
    system: focusSystem ?? selection?.system ?? null,
    organKey,
    organName: selection?.name ?? null,
    structureId,
    caseId: workspace === 'patients' ? activeCaseId : null,
    caseStage: workspace === 'patients' ? activeCaseStep + 1 : null,
    reportFinding: activeReportFinding ? `${activeReportFinding.label} (${activeReportFinding.findingContextLabel})` : null,
  }

  const playMessageAudio = (text) => {
    if (!text) return
    setAudioNotice(null)
    const res = speakEnglish(text, {
      voiceURI: selectedVoiceURI || compatibleVoices[0]?.voiceURI,
      rate: speechRate,
      pitch: DEFAULT_SPEECH_PITCH,
      onState: (st, note) => {
        setAudioState(st)
        if (note) setAudioNotice(note)
      },
    })
    if (!res.ok && res.reason) {
      setAudioNotice(res.reason)
    }
  }

  const stopGeneration = () => {
    manualStopRef.current = true
    abortRef.current?.abort()
    setLoading(false)
    setMicState('Idle')
  }

  const resetConversation = () => {
    stopGeneration()
    stopSpeech()
    setAudioState('idle')
    setAudioNotice(null)
    setLiveTranscript('')
    setMessages([
      {
        id: `init-${Date.now()}`,
        role: 'assistant',
        mode: 'offline',
        text: 'Conversation reset. Ask about any structure or start a Guided Tour.',
      },
    ])
  }

  const sendQuestion = async (textToSend) => {
    const q = (textToSend ?? input).trim()
    if (!q || loading) return
    setInput('')
    setLiveTranscript('')
    setMicError(null)
    setAudioNotice(null)

    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', text: q }])
    setLoading(true)
    setMicState('Processing')

    const controller = new AbortController()
    abortRef.current = controller
    manualStopRef.current = false

    let replyText = null
    let rawActions = []
    let mode = 'offline'

    if (!CLINICAL_ADVICE_RE.test(q)) {
      try {
        const timer = setTimeout(() => controller.abort(), 6500)
        const res = await fetch('/api/mentor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, context: contextSnapshot }),
          signal: controller.signal,
        })
        clearTimeout(timer)
        if (res.ok) {
          const data = await res.json()
          if (data.available && data.reply) {
            replyText = data.reply
            rawActions = Array.isArray(data.actions) ? data.actions : []
            mode = 'online'
            setOnlineMode(true)
          }
        }
      } catch {}
    }

    if (manualStopRef.current) return

    const offline = buildOfflineResponse(q, contextSnapshot)
    if (!replyText) {
      replyText = offline.text
      rawActions = offline.actions
      mode = 'offline'
      setOnlineMode(false)
    }

    const { executed, rejected } = validateAndExecuteActions(rawActions)

    setMicState('Responding')
    setMessages((m) => [
      ...m,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        mode,
        text: replyText,
        executed,
        rejected,
      },
    ])

    if (autoRead && !useAutopilot.getState().active) {
      playMessageAudio(replyText)
    } else {
      useSimStore.getState().triggerMentorCompleted()
    }

    setLoading(false)
    setMicState('Idle')
  }

  const sendQuestionRef = useRef(null)
  sendQuestionRef.current = sendQuestion

  useEffect(() => {
    const onDemo = (e) => {
      const q = e.detail?.question
      if (q) sendQuestionRef.current?.(q)
    }
    window.addEventListener('aarogya:autopilot-mentor-demo', onDemo)
    return () => window.removeEventListener('aarogya:autopilot-mentor-demo', onDemo)
  }, [])

  const startMic = () => {
    if (!SpeechRecognitionApi) {
      setMicState('Error')
      setMicError('Speech recognition is not supported in this browser (try Chrome or Edge).')
      return
    }
    stopSpeech()
    setAudioState('idle')
    setMicError(null)
    setLiveTranscript('')

    try {
      const rec = new SpeechRecognitionApi()
      rec.lang = ENGLISH_LOCALE
      rec.interimResults = true
      rec.maxAlternatives = 1
      recognitionRef.current = rec

      rec.onstart = () => setMicState('Listening')
      rec.onerror = (ev) => {
        setMicState('Error')
        setMicError(ev.error === 'not-allowed' ? 'Microphone permission denied.' : `Voice error: ${ev.error}`)
      }
      rec.onend = () => {
        setMicState((cur) => (cur === 'Listening' ? 'Idle' : cur))
      }
      rec.onresult = (ev) => {
        let interim = ''
        let finalStr = ''
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript
          if (ev.results[i].isFinal) finalStr += t
          else interim += t
        }
        setLiveTranscript((finalStr || interim).trim())
        if (finalStr.trim()) {
          sendQuestion(finalStr.trim())
        }
      }
      rec.start()
    } catch {
      setMicState('Error')
      setMicError('Could not start microphone.')
    }
  }

  const stopMic = () => {
    try { recognitionRef.current?.stop() } catch {}
    setMicState('Idle')
  }

  const startTour = (tour) => {
    setActiveTour(tour)
    setTourStepIdx(0)
    setTourPaused(false)
    setTourQuizPick(null)
    if (ready) {
      focusEntityIn3D({ status: 'matched', organKey: tour.organKey, structureId: tour.steps[0].structureId, label: tour.steps[0].title }, { simulation: false })
      if (autoRead) playMessageAudio(tour.steps[0].explanation)
    }
  }

  const goTourStep = (nextIdx) => {
    if (!activeTour || nextIdx < 0 || nextIdx >= activeTour.steps.length) return
    setTourStepIdx(nextIdx)
    setTourQuizPick(null)
    const step = activeTour.steps[nextIdx]
    if (ready && !tourPaused) {
      focusEntityIn3D({ status: 'matched', organKey: activeTour.organKey, structureId: step.structureId, label: step.title }, { simulation: false })
      if (autoRead) playMessageAudio(step.explanation)
    }
    if (nextIdx === activeTour.steps.length - 1) {
      const topicMap = { heart: 'Cardiovascular', lungs: 'Respiratory', brain: 'Neurology' }
      useSimStore.getState().recordLearningEvent({
        eventType: 'tour_completed',
        topicId: topicMap[activeTour.organKey] ?? 'General Anatomy',
        structureId: activeTour.id,
        moduleRef: activeTour.title,
        result: 'completed',
      })
    }
  }

  const exitTour = () => {
    stopSpeech()
    setAudioState('idle')
    setActiveTour(null)
    setTourStepIdx(0)
    setTourQuizPick(null)
  }

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant')

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow-row">
        <div className="eyebrow">{onlineMode ? 'AI Mentor — Online' : 'Educational Assistant — Offline'}</div>
        <button className="icon-btn ghost" onClick={toggleMentor} aria-label="Close AI Medical Mentor" title="Close">
          <Icon name="close" size={17} />
        </button>
      </div>
      <h1 className="title">AI Medical Mentor</h1>

      <div className="body-switch" role="tablist" aria-label="Mentor mode">
        <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'is-on' : ''} onClick={() => setTab('chat')}>
          Assistant
        </button>
        <button role="tab" aria-selected={tab === 'tours'} className={tab === 'tours' ? 'is-on' : ''} onClick={() => setTab('tours')}>
          Guided Tours
        </button>
      </div>

      {tab === 'chat' ? (
        <>
          <p className="note" style={{ marginTop: 8 }}>
            Context: <b>{contextSnapshot.organName ?? contextSnapshot.system ?? workspace}</b>
            {structureId ? ` → ${structureId}` : ''}
            {contextSnapshot.reportFinding ? ` · ${contextSnapshot.reportFinding}` : ''}
          </p>

          <div className="sim-audio-bar">
            <div className="sim-step-actions">
              {micState === 'Listening' ? (
                <button className="chip is-active" onClick={stopMic}>
                  <span className="sim-mic-dot" /> Stop mic ({micState})
                </button>
              ) : (
                <button className="chip" onClick={startMic}>
                  Mic · {micState}
                </button>
              )}
              <button className={`chip ${autoRead ? 'is-active' : ''}`} onClick={() => setAutoRead(!autoRead)}>
                Auto-read: {autoRead ? 'On' : 'Off'}
              </button>
              <button className="chip" onClick={resetConversation}>Reset</button>
              {loading && <button className="chip" onClick={stopGeneration}>Stop AI</button>}
            </div>

            <div className="sim-step-actions" style={{ marginTop: 6 }}>
              {audioState === 'playing' ? (
                <>
                  <button className="chip is-active" onClick={() => { pauseSpeech(); setAudioState('paused') }}>
                    <Icon name="pause" size={13} /> Pause
                  </button>
                  <button className="chip" onClick={() => { stopSpeech(); setAudioState('idle') }}>
                    Stop audio
                  </button>
                </>
              ) : audioState === 'paused' ? (
                <>
                  <button className="chip is-active" onClick={() => { resumeSpeech(); setAudioState('playing') }}>
                    <Icon name="play" size={13} /> Resume
                  </button>
                  <button className="chip" onClick={() => { stopSpeech(); setAudioState('idle') }}>
                    Stop audio
                  </button>
                </>
              ) : (
                <button
                  className="chip"
                  disabled={!lastAssistantMsg}
                  onClick={() => lastAssistantMsg && playMessageAudio(lastAssistantMsg.text)}
                >
                  <Icon name="play" size={13} /> Replay
                </button>
              )}

              {[0.85, 0.95, 1, 1.15].map((spd) => (
                <button
                  key={spd}
                  className={`chip ${speechRate === spd ? 'is-active' : ''}`}
                  onClick={() => {
                    setSpeechRate(spd)
                    saveVoicePrefs(selectedVoiceURI, spd)
                  }}
                  title="Speech speed"
                >
                  {spd}×
                </button>
              ))}
            </div>

            {compatibleVoices.length > 0 ? (
              <label className="sim-voice-row">
                <span className="group-name">Male Voice</span>
                <select
                  className="sim-voice-select"
                  value={selectedVoiceURI}
                  onChange={(e) => {
                    setSelectedVoiceURI(e.target.value)
                    saveVoicePrefs(e.target.value, speechRate)
                  }}
                >
                  {compatibleVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </label>
            ) : allVoices.length > 0 && (
              <p className="note" style={{ marginTop: 4 }}>
                No compatible male English voice is available on this device. Text response preserved.
              </p>
            )}

            {audioState === 'playing' && (
              <p className="note" style={{ marginTop: 4 }}>
                <span className="sim-speak-dot" /> Speaking response…
              </p>
            )}
            {audioNotice && <p className="note" style={{ marginTop: 4 }}>{audioNotice}</p>}
          </div>

          {liveTranscript && (
            <div className="structure-card" style={{ marginTop: 8 }}>
              <div className="eyebrow">Recognized Transcript</div>
              <p>{liveTranscript}</p>
            </div>
          )}

          {micError && <p className="note sim-err-text">{micError}</p>}

          <div className="sim-chat-thread">
            {messages.map((m) => (
              <div key={m.id} className={`sim-chat-msg ${m.role === 'user' ? 'is-user' : 'is-ai'}`}>
                {m.role === 'assistant' && (
                  <div className="eyebrow-row">
                    <span className="eyebrow">
                      {m.mode === 'online' ? 'AI Mentor — Online' : 'Educational Assistant — Offline'}
                    </span>
                    <button
                      className="sim-inline-btn"
                      style={{ fontSize: 11 }}
                      onClick={() => playMessageAudio(m.text)}
                    >
                      Play
                    </button>
                  </div>
                )}
                <p>{m.text}</p>
                {m.executed?.length > 0 && (
                  <p className="note">3D Action: {m.executed.map((a) => `${a.type} → ${a.label}`).join(', ')}</p>
                )}
                {m.rejected?.length > 0 && (
                  <p className="note sim-err-text">{m.rejected.map((r) => r.reason).join(' ')}</p>
                )}
              </div>
            ))}
            {loading && <p className="note">Processing educational query…</p>}
          </div>

          <section className="block">
            <h2>Suggested commands</h2>
            <div className="chips">
              {SUGGESTED_QUESTIONS.map((sq) => (
                <button key={sq} className="chip" onClick={() => sendQuestion(sq)}>{sq}</button>
              ))}
            </div>
          </section>

          <form className="sim-chat-form" onSubmit={(e) => { e.preventDefault(); sendQuestion() }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask or say "Show me the human heart"...'
              aria-label="Ask AI Medical Mentor"
            />
            <button type="submit" className="cta sim-cta-sm" disabled={!input.trim() || loading}>Send</button>
          </form>
        </>
      ) : (
        <section className="block">
          {!activeTour ? (
            <>
              <h2>Guided anatomy tours</h2>
              <p className="note">Sequential 3D exploration with smooth camera focus, explanations, and interactive checkpoints.</p>
              <div className="sim-mcq-stack">
                {GUIDED_TOURS.map((tour) => (
                  <div key={tour.id} className="sim-mcq">
                    <p className="sim-mcq-q">{tour.title}</p>
                    <p className="note">{tour.durationLabel} · {tour.source}</p>
                    <button className="chip" disabled={!ready} onClick={() => startTour(tour)}>
                      Start tour <Icon name="arrow" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (() => {
            const step = activeTour.steps[tourStepIdx]
            return (
              <>
                <div className="eyebrow-row">
                  <div className="eyebrow">{activeTour.title}</div>
                  <button className="chip" onClick={exitTour}>Exit tour</button>
                </div>
                <h2>Stop {tourStepIdx + 1} of {activeTour.steps.length}: {step.title}</h2>
                <p className="note">{step.explanation}</p>

                {step.checkpoint && (
                  <div className="sim-mcq" style={{ marginTop: 10 }}>
                    <p className="sim-mcq-q">Checkpoint: {step.checkpoint.q}</p>
                    <div className="sim-mcq-opts">
                      {step.checkpoint.options.map((opt, idx) => {
                        let cls = 'sim-opt'
                        if (tourQuizPick !== null) {
                          if (idx === step.checkpoint.answer) cls += ' is-ok'
                          else if (idx === tourQuizPick) cls += ' is-err'
                        }
                        return (
                          <button key={idx} className={cls} disabled={tourQuizPick !== null} onClick={() => setTourQuizPick(idx)}>
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="sim-step-actions">
                  <button className="chip" disabled={tourStepIdx === 0} onClick={() => goTourStep(tourStepIdx - 1)}>Previous</button>
                  <button className="chip" onClick={() => setTourPaused(!tourPaused)}>{tourPaused ? 'Resume' : 'Pause'}</button>
                  <button className="chip" disabled={!ready} onClick={() => openOrgan(activeTour.organKey)}>Re-focus</button>
                  {tourStepIdx < activeTour.steps.length - 1 && (
                    <button className="cta sim-cta-sm" onClick={() => goTourStep(tourStepIdx + 1)}>Next stop</button>
                  )}
                </div>
              </>
            )
          })()}
        </section>
      )}
    </aside>
  )
}
