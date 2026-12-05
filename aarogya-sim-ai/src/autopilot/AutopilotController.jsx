import { useEffect, useRef, useState } from 'react'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { focusEntityIn3D } from '../engine/anatomyMapper.js'
import { loadOrgan } from '../scene/organLoader.js'
import { AUTOPILOT_SCENES } from './scenes.js'
import { useAutopilot } from './autopilotStore.js'
import { autopilotNarrator } from './autopilotNarrator.js'
import KineticOverlay from './KineticOverlay.jsx'
import './autopilot.css'

function runAction(action) {
  const atlas = useAtlas.getState()
  const sim = useSimStore.getState()

  switch (action.type) {
    case 'resetOverview':
      if (atlas.mentorOpen) atlas.toggleMentor()
      atlas.setWorkspace('explorer')
      atlas.showAll()
      atlas.view('front')
      useAtlas.setState({ autoRotate: false })
      break
    case 'setWorkspace':
      if (atlas.mentorOpen) atlas.toggleMentor()
      atlas.setWorkspace(action.value)
      break
    case 'showSystem':
      atlas.showSystem(action.value)
      break
    case 'openOrgan':
      atlas.openOrgan(action.value)
      break
    case 'selectStructure':
      atlas.selectStructure(action.value)
      break
    case 'setAutoRotate':
      useAtlas.setState({ autoRotate: Boolean(action.value) })
      break
    case 'cameraCommand':
      atlas.cameraCommand(action.value)
      break
    case 'setDiseaseTab':
      sim.setDiseaseTab(action.value)
      break
    case 'setSimConfig':
      atlas.setSimConfig(action.value)
      break
    case 'setCaseStep':
      sim.setActiveCaseStep(action.value)
      break
    case 'focusReportFirstMatch': {
      const matched = sim.reportEntities.find((e) => e.status === 'matched')
      if (matched && atlas.ready) {
        const idx = sim.reportEntities.indexOf(matched)
        sim.setReportState({ selectedReportIdx: idx })
        focusEntityIn3D(matched, { simulation: false })
      }
      break
    }
    case 'openMentor': {
      const shouldOpen = Boolean(action.value)
      if (atlas.mentorOpen !== shouldOpen) atlas.toggleMentor()
      break
    }
    case 'triggerMentorDemo':
      window.dispatchEvent(
        new CustomEvent('aarogya:autopilot-mentor-demo', {
          detail: { question: action.value },
        }),
      )
      break
    case 'clickInstitutionalDemo': {
      const btn = Array.from(document.querySelectorAll('.panel button')).find((b) =>
        /institutional/i.test(b.textContent || ''),
      )
      btn?.click()
      break
    }
    default:
      break
  }
}

/** Wait for a number of ms, pausing cleanly if Autopilot is paused, or resolving early if cancelled. */
function pauseableDelay(ms, isCancelled) {
  if (ms <= 0) return Promise.resolve()
  return new Promise((resolve) => {
    let remaining = ms
    let last = performance.now()
    const tick = () => {
      if (isCancelled()) {
        resolve()
        return
      }
      const now = performance.now()
      if (!useAutopilot.getState().paused) {
        remaining -= now - last
      }
      last = now
      if (remaining <= 0) {
        resolve()
        return
      }
      setTimeout(tick, Math.min(80, Math.max(20, remaining)))
    }
    setTimeout(tick, Math.min(80, ms))
  })
}

/** Block while paused until resumed or cancelled. */
function waitWhilePaused(isCancelled) {
  if (!useAutopilot.getState().paused || isCancelled()) return Promise.resolve()
  return new Promise((resolve) => {
    const unsub = useAutopilot.subscribe((s) => {
      if (!s.paused || isCancelled()) {
        unsub()
        resolve()
      }
    })
  })
}

/** Wait until the target workspace panel / DOM element is mounted (up to 1200ms). */
function waitForComponentReady(isCancelled) {
  return new Promise((resolve) => {
    const start = performance.now()
    const check = () => {
      if (isCancelled() || performance.now() - start > 1200) {
        resolve()
        return
      }
      const panel = document.querySelector('.right .panel, .stage')
      if (panel) {
        requestAnimationFrame(() => resolve())
        return
      }
      setTimeout(check, 50)
    }
    requestAnimationFrame(check)
  })
}

/** Load an organ GLB model with 1 controlled retry on slow/transient failure. */
async function loadOrganWithRetry(organKey, isCancelled) {
  const withTimeout = (p, ms) =>
    Promise.race([
      p,
      new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout loading ${organKey}`)), ms)),
    ])
  try {
    await withTimeout(loadOrgan(organKey), 10000)
    return true
  } catch (err) {
    if (isCancelled()) return false
    await pauseableDelay(400, isCancelled)
    if (isCancelled()) return false
    try {
      await withTimeout(loadOrgan(organKey), 10000)
      return true
    } catch (retryErr) {
      throw retryErr || err
    }
  }
}

export default function AutopilotController() {
  const active = useAutopilot((s) => s.active)
  const paused = useAutopilot((s) => s.paused)
  const muted = useAutopilot((s) => s.muted)
  const subtitlesOn = useAutopilot((s) => s.subtitlesOn)
  const sceneIndex = useAutopilot((s) => s.sceneIndex)
  const totalScenes = useAutopilot((s) => s.totalScenes)
  const status = useAutopilot((s) => s.status)
  const liveSubtitle = useAutopilot((s) => s.liveSubtitle)
  const activeOrganKey = useAutopilot((s) => s.activeOrganKey)

  const {
    togglePause,
    prevScene,
    nextScene,
    restart,
    toggleMute,
    toggleSubtitles,
    exit,
    setStatus,
    setLiveSubtitle,
    setActiveOrganKey,
    markSceneCompleted,
    recordError,
  } = useAutopilot.getState()

  const atlasReady = useAtlas((s) => s.ready)
  const scene = AUTOPILOT_SCENES[sceneIndex] ?? AUTOPILOT_SCENES[0]

  const runTokenRef = useRef(0)
  const [spotlightRect, setSpotlightRect] = useState(null)

  // Restore manual controls when Autopilot exits
  useEffect(() => {
    if (active) return
    runTokenRef.current++
    autopilotNarrator.stop()
    useAtlas.setState({ autoRotate: false })
    setSpotlightRect(null)
  }, [active])

  // Escape key exits Autopilot immediately
  useEffect(() => {
    if (!active) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        exit()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [active, exit])

  // Reliable sequential 8-step scene execution lifecycle
  useEffect(() => {
    if (!active || !scene) return

    const token = ++runTokenRef.current
    const isCancelled = () => runTokenRef.current !== token || !useAutopilot.getState().active

    const executeScene = async () => {
      // 1. Wait for required Atlas 3D stage readiness
      if (scene.requiresAtlasReady && !useAtlas.getState().ready) {
        setStatus('waiting-ready')
        setLiveSubtitle('Preparing 3D anatomical stage…')
        return
      }

      try {
        // 2. Navigate to the correct module immediately (delayMs === 0 actions)
        const immediateActions = (scene.actions || []).filter((a) => (a.delayMs ?? 0) === 0)
        const delayedActions = (scene.actions || []).filter((a) => (a.delayMs ?? 0) > 0)

        for (const act of immediateActions) {
          if (isCancelled()) return
          runAction(act)
        }

        // 3. Wait for component readiness before starting narration
        await waitForComponentReady(isCancelled)
        if (isCancelled()) return

        await waitWhilePaused(isCancelled)
        if (isCancelled()) return

        setStatus('narrating')
        setLiveSubtitle(scene.narration)

        // 4 & 5. Start scene narration + synchronized demonstration actions
        autopilotNarrator.setMuted(useAutopilot.getState().muted)

        const actionsPromise = (async () => {
          let elapsed = 0
          const sorted = [...delayedActions].sort((a, b) => a.delayMs - b.delayMs)
          for (const act of sorted) {
            const wait = Math.max(0, act.delayMs - elapsed)
            if (wait > 0) {
              await pauseableDelay(wait, isCancelled)
              elapsed = act.delayMs
            }
            if (isCancelled()) return
            await waitWhilePaused(isCancelled)
            if (isCancelled()) return
            runAction(act)
          }
        })()

        const narrationPromise = autopilotNarrator.speakAsync(scene.narration, {
          estimatedMs: scene.estimatedMs,
        })

        // 6. Wait for both narration and initial actions to complete
        await Promise.all([narrationPromise, actionsPromise])
        if (isCancelled()) return

        // Multi-organ sequential showcase (Scene 03: Heart -> Brain -> Lungs -> Liver -> Kidneys)
        if (Array.isArray(scene.organShowcase) && scene.organShowcase.length > 0) {
          for (const organStep of scene.organShowcase) {
            if (isCancelled()) return
            await waitWhilePaused(isCancelled)
            if (isCancelled()) return

            // Select organ and wait until its 3D GLB model is fully loaded
            setActiveOrganKey(organStep.organKey)
            useAtlas.getState().openOrgan(organStep.organKey)
            try {
              await loadOrganWithRetry(organStep.organKey, isCancelled)
            } catch (err) {
              recordError(scene.id, err?.message || `Failed to load ${organStep.organKey}`)
            }
            if (isCancelled()) return

            // Allow organ reveal transition to settle, focus & highlight structure, rotate gently
            await pauseableDelay(650, isCancelled)
            if (isCancelled()) return
            useAtlas.getState().selectStructure(organStep.structureId)
            useAtlas.setState({ autoRotate: true })

            setLiveSubtitle(organStep.narration)
            await autopilotNarrator.speakAsync(organStep.narration, {
              estimatedMs: organStep.estimatedMs,
            })
            if (isCancelled()) return
            useAtlas.setState({ autoRotate: false })
          }
          setActiveOrganKey(null)
        }

        // 7. Mark scene completed
        markSceneCompleted(scene.id)

        // 8. Advance to the next scene (guarded by token)
        await waitWhilePaused(isCancelled)
        if (isCancelled()) return

        const st = useAutopilot.getState()
        if (st.sceneIndex >= st.totalScenes - 1) {
          st.exit()
        } else {
          st.nextScene()
        }
      } catch (err) {
        if (isCancelled()) return
        recordError(scene.id, err?.message || 'Scene execution error')
        // Controlled fallback: wait briefly so user isn't jarred, mark scene, then advance
        await pauseableDelay(1500, isCancelled)
        if (isCancelled()) return
        markSceneCompleted(scene.id)
        const st = useAutopilot.getState()
        if (st.sceneIndex >= st.totalScenes - 1) st.exit()
        else st.nextScene()
      }
    }

    executeScene()

    return () => {
      runTokenRef.current++
      autopilotNarrator.stop()
    }
  }, [active, sceneIndex, atlasReady])

  // Update visual spotlight ring cleanly on scene change
  useEffect(() => {
    if (!active || !scene?.highlightSelector) {
      setSpotlightRect(null)
      return
    }
    const updateRect = () => {
      const el = document.querySelector(scene.highlightSelector)
      if (!el) {
        setSpotlightRect(null)
        return
      }
      const r = el.getBoundingClientRect()
      if (r.width < 10 || r.height < 10) {
        setSpotlightRect(null)
        return
      }
      setSpotlightRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      })
    }
    const t = window.setTimeout(updateRect, 220)
    window.addEventListener('resize', updateRect, { passive: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', updateRect)
    }
  }, [active, sceneIndex, scene])

  if (!active || !scene) return null

  const progressPct = Math.round(((sceneIndex + 1) / totalScenes) * 100)

  return (
    <div className="autopilot-layer" role="region" aria-label="Autopilot Presentation Mode">
      {/* Subtle UI Spotlight Ring */}
      {spotlightRect && (
        <div
          className="autopilot-spotlight"
          style={{
            top: spotlightRect.top,
            left: spotlightRect.left,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
          aria-hidden="true"
        />
      )}

      {/* Kinetic Typography & Contextual Floating Labels */}
      <KineticOverlay scene={scene} paused={paused} activeOrganKey={activeOrganKey} />

      {/* Synchronized Subtitles */}
      {subtitlesOn && (
        <div className="autopilot-subtitles" aria-live="polite">
          <span>
            {status === 'waiting-ready'
              ? 'Preparing 3D anatomical stage…'
              : liveSubtitle || scene.narration}
          </span>
        </div>
      )}

      {/* Minimal Floating Control Bar */}
      <div className="autopilot-bar">
        <div className="autopilot-bar-meta">
          <span className="autopilot-badge">AUTOPILOT</span>
          <span className="autopilot-scene-title">
            {scene.number} / {String(totalScenes).padStart(2, '0')} · {scene.title}
          </span>
        </div>

        <div className="autopilot-bar-controls">
          <button type="button" onClick={prevScene} disabled={sceneIndex === 0} aria-label="Previous scene" title="Previous scene">
            ⏮
          </button>
          <button type="button" className="is-primary" onClick={togglePause} aria-label={paused ? 'Resume' : 'Pause'} title={paused ? 'Resume' : 'Pause'}>
            {paused ? '▶' : '⏸'}
          </button>
          <button type="button" onClick={nextScene} aria-label="Next scene" title="Next scene">
            ⏭
          </button>
          <button type="button" onClick={restart} aria-label="Restart presentation" title="Restart">
            ↺
          </button>
          <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Unmute narration' : 'Mute narration'} title={muted ? 'Unmute' : 'Mute'}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className={subtitlesOn ? 'is-on' : ''} onClick={toggleSubtitles} aria-pressed={subtitlesOn} aria-label="Toggle subtitles" title="Subtitles">
            CC
          </button>
          <button type="button" className="is-exit" onClick={exit} aria-label="Exit Autopilot" title="Exit Autopilot (Esc)">
            Exit
          </button>
        </div>

        <div className="autopilot-progress-track" aria-hidden="true">
          <div className="autopilot-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>
    </div>
  )
}
