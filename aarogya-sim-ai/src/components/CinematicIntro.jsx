import { useCallback, useEffect, useRef, useState } from 'react'
import { useAtlas } from '../store.js'
import './CinematicIntro.css'

const SESSION_KEY = 'aarogya-intro-seen'
const CROSSFADE_START_SEC = 8.0
const PRELOAD_APP_AT_SEC = 4.5
const NATURAL_FADE_MS = 1850
const SKIP_FADE_MS = 600

function markSeenIntro() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {}
}

function releaseVideoResources(video) {
  if (!video) return
  try {
    video.pause()
    video.muted = true
    video.removeAttribute('src')
    video.load()
  } catch {}
}

export default function CinematicIntro({ onBuffered, onPreloadApp, onDone }) {
  const [exiting, setExiting] = useState(false)
  const [skipping, setSkipping] = useState(false)
  const [needsSoundTap, setNeedsSoundTap] = useState(false)

  const videoRef = useRef(null)
  const exitingRef = useRef(false)
  const preloadStartedRef = useRef(false)
  const initializedRef = useRef(false)
  const doneTimerRef = useRef(0)
  const audioFadeRaf = useRef(0)

  const completeAndCleanup = useCallback(() => {
    clearTimeout(doneTimerRef.current)
    if (audioFadeRaf.current) cancelAnimationFrame(audioFadeRaf.current)
    releaseVideoResources(videoRef.current)
    onDone?.()
  }, [onDone])

  const beginCrossfade = useCallback(
    ({ fadeMs = NATURAL_FADE_MS, isSkip = false } = {}) => {
      if (exitingRef.current) return
      exitingRef.current = true
      markSeenIntro()

      if (!preloadStartedRef.current) {
        preloadStartedRef.current = true
        onPreloadApp?.()
      }

      if (isSkip) setSkipping(true)
      setExiting(true)

      const video = videoRef.current
      if (video) {
        const startVol = video.muted ? 0 : video.volume
        const startTime = performance.now()

        const fadeStep = (now) => {
          const t = Math.min(1, (now - startTime) / fadeMs)
          if (videoRef.current) {
            videoRef.current.volume = Math.max(0, startVol * (1 - t))
          }
          if (t < 1) {
            audioFadeRaf.current = requestAnimationFrame(fadeStep)
          } else if (videoRef.current) {
            videoRef.current.muted = true
          }
        }

        if (startVol > 0) {
          audioFadeRaf.current = requestAnimationFrame(fadeStep)
        } else {
          video.muted = true
        }
      }

      doneTimerRef.current = window.setTimeout(() => {
        // On natural completion, wait briefly if 3D stage is still finalizing, up to 1.5s
        if (!isSkip && !useAtlas.getState().ready) {
          let waited = 0
          const unsub = useAtlas.subscribe((s) => {
            if (s.ready) {
              unsub()
              completeAndCleanup()
            }
          })
          const cap = window.setInterval(() => {
            waited += 150
            if (useAtlas.getState().ready || waited >= 1500) {
              clearInterval(cap)
              unsub()
              completeAndCleanup()
            }
          }, 150)
          return
        }
        completeAndCleanup()
      }, fadeMs)
    },
    [onPreloadApp, completeAndCleanup],
  )

  // Wait until sufficient video data is buffered before starting playback once
  useEffect(() => {
    const video = videoRef.current
    if (!video || initializedRef.current) return

    let cancelled = false
    let fallbackTimer = 0

    const startPlayback = async () => {
      if (initializedRef.current || cancelled) return
      initializedRef.current = true
      clearTimeout(fallbackTimer)
      onBuffered?.()

      try {
        video.muted = false
        video.volume = 1
        await video.play()
        if (!cancelled) setNeedsSoundTap(false)
      } catch {
        try {
          video.muted = true
          await video.play()
          if (!cancelled) setNeedsSoundTap(true)
        } catch {
          if (!cancelled) beginCrossfade({ fadeMs: SKIP_FADE_MS, isSkip: true })
        }
      }
    }

    if (video.readyState >= 3) {
      startPlayback()
    } else {
      video.addEventListener('canplaythrough', startPlayback, { once: true })
      video.addEventListener('canplay', startPlayback, { once: true })
      fallbackTimer = window.setTimeout(startPlayback, 1500)
    }

    return () => {
      cancelled = true
      clearTimeout(fallbackTimer)
      clearTimeout(doneTimerRef.current)
      video.removeEventListener('canplaythrough', startPlayback)
      video.removeEventListener('canplay', startPlayback)
      if (audioFadeRaf.current) cancelAnimationFrame(audioFadeRaf.current)
    }
  }, [onBuffered, beginCrossfade])

  // Synchronize 3D preload (4.5s) and 8-10s crossfade with actual video playback time
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current
    if (!video || exitingRef.current) return
    const t = video.currentTime

    if (t >= PRELOAD_APP_AT_SEC && !preloadStartedRef.current) {
      preloadStartedRef.current = true
      onPreloadApp?.()
    }

    if (t >= CROSSFADE_START_SEC) {
      const remainingMs = Number.isFinite(video.duration) && video.duration > t
        ? Math.max(800, Math.round((video.duration - t) * 1000))
        : NATURAL_FADE_MS
      beginCrossfade({ fadeMs: remainingMs, isSkip: false })
    }
  }, [onPreloadApp, beginCrossfade])

  const handleInteraction = useCallback(() => {
    if (exitingRef.current) return
    const video = videoRef.current

    if (needsSoundTap && video) {
      video.muted = false
      video.volume = 1
      if (video.paused) video.play().catch(() => {})
      setNeedsSoundTap(false)
      return
    }

    beginCrossfade({ fadeMs: SKIP_FADE_MS, isSkip: true })
  }, [needsSoundTap, beginCrossfade])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        handleInteraction()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleInteraction])

  return (
    <div
      className={`cinematic-intro ${exiting ? 'is-exiting' : ''} ${skipping ? 'is-skipping' : ''}`}
      onClick={handleInteraction}
      role="dialog"
      aria-modal="true"
      aria-label="AAROGYA SIM AI Opening Video"
    >
      <video
        ref={videoRef}
        className="cinematic-intro-video"
        src="/media/aarogya-launch.mp4"
        poster="/media/aarogya-launch-poster.jpg"
        playsInline
        preload="auto"
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => beginCrossfade({ fadeMs: SKIP_FADE_MS, isSkip: false })}
        onError={() => beginCrossfade({ fadeMs: SKIP_FADE_MS, isSkip: true })}
      />

      {needsSoundTap && !exiting && (
        <div className="cinematic-intro-sound-hint" aria-live="polite">
          Tap to enable sound
        </div>
      )}
    </div>
  )
}
