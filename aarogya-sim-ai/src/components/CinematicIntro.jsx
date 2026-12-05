import { useCallback, useEffect, useRef, useState } from 'react'
import './CinematicIntro.css'

const SESSION_KEY = 'aarogya-intro-seen'
const TRANSITION_MS = 600

function markSeenIntro() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {}
}

export default function CinematicIntro({ onBuffered, onExitStart, onDone }) {
  const [exiting, setExiting] = useState(false)
  const [needsSoundTap, setNeedsSoundTap] = useState(false)

  const videoRef = useRef(null)
  const exitingRef = useRef(false)
  const initializedRef = useRef(false)
  const audioFadeRaf = useRef(0)

  const finishIntro = useCallback(() => {
    if (exitingRef.current) return
    exitingRef.current = true
    markSeenIntro()
    onExitStart?.()
    setExiting(true)

    const video = videoRef.current
    if (video) {
      const startVol = video.muted ? 0 : video.volume
      const fadeMs = 450
      const startTime = performance.now()

      const fadeStep = (now) => {
        const t = Math.min(1, (now - startTime) / fadeMs)
        if (videoRef.current) {
          videoRef.current.volume = Math.max(0, startVol * (1 - t))
        }
        if (t < 1) {
          audioFadeRaf.current = requestAnimationFrame(fadeStep)
        } else if (videoRef.current) {
          videoRef.current.pause()
          videoRef.current.muted = true
        }
      }

      if (startVol > 0) {
        audioFadeRaf.current = requestAnimationFrame(fadeStep)
      } else {
        video.pause()
        video.muted = true
      }
    }

    setTimeout(() => {
      if (audioFadeRaf.current) cancelAnimationFrame(audioFadeRaf.current)
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.muted = true
      }
      onDone?.()
    }, TRANSITION_MS)
  }, [onExitStart, onDone])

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
          if (!cancelled) finishIntro()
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
      video.removeEventListener('canplaythrough', startPlayback)
      video.removeEventListener('canplay', startPlayback)
      if (audioFadeRaf.current) cancelAnimationFrame(audioFadeRaf.current)
    }
  }, [onBuffered, finishIntro])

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

    finishIntro()
  }, [needsSoundTap, finishIntro])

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
      className={`cinematic-intro ${exiting ? 'is-exiting' : ''}`}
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
        onEnded={finishIntro}
        onError={finishIntro}
      />

      {needsSoundTap && !exiting && (
        <div className="cinematic-intro-sound-hint" aria-live="polite">
          Tap to enable sound
        </div>
      )}
    </div>
  )
}
