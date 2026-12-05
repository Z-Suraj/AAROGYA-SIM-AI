import {
  compatibleMaleEnglishVoices,
  DEFAULT_SPEECH_PITCH,
  DEFAULT_SPEECH_RATE,
  ENGLISH_LOCALE,
  isTtsSupported,
  pauseSpeech,
  resumeSpeech,
  splitIntoSentences,
  stopSpeech,
} from '../engine/voiceEngine.js'

/**
 * Reliable sequential narration engine for Autopilot Mode.
 * - Uses verified male English voice from voiceEngine.js
 * - Avoids Chrome/Edge cancel()+speak() race via a 60ms settle delay
 * - Pauses/resumes both SpeechSynthesis and fallback/safety timers cleanly
 * - Never fires duplicate completion callbacks
 */
class AutopilotNarrator {
  constructor() {
    this.runId = 0
    this.muted = false
    this.paused = false
    this.fallbackTimer = 0
    this.safetyTimer = 0
    this.speakDelayTimer = 0
    this.remainingMs = 0
    this.safetyRemainingMs = 0
    this.startedAt = 0
    this.onDoneCb = null
  }

  clearTimers() {
    clearTimeout(this.fallbackTimer)
    clearTimeout(this.safetyTimer)
    clearTimeout(this.speakDelayTimer)
    this.fallbackTimer = 0
    this.safetyTimer = 0
    this.speakDelayTimer = 0
  }

  setMuted(muted) {
    const next = Boolean(muted)
    if (this.muted === next) return
    this.muted = next
    if (this.muted) {
      stopSpeech()
      clearTimeout(this.safetyTimer)
      clearTimeout(this.speakDelayTimer)
      this.safetyTimer = 0
      this.speakDelayTimer = 0
      // If a scene is actively waiting on narration, transition to remaining fallback timer
      if (this.onDoneCb && !this.fallbackTimer && !this.paused) {
        const waitMs = Math.max(2500, this.remainingMs || 5000)
        const id = this.runId
        this.startedAt = performance.now()
        this.remainingMs = waitMs
        this.fallbackTimer = window.setTimeout(() => this.finishIfRun(id), waitMs)
      }
    }
  }

  finishIfRun(id) {
    if (this.runId !== id) return
    this.clearTimers()
    const cb = this.onDoneCb
    this.onDoneCb = null
    this.remainingMs = 0
    this.safetyRemainingMs = 0
    cb?.()
  }

  stop() {
    this.runId++
    this.paused = false
    this.clearTimers()
    this.onDoneCb = null
    this.remainingMs = 0
    this.safetyRemainingMs = 0
    stopSpeech()
  }

  pause() {
    if (this.paused) return
    this.paused = true
    pauseSpeech()
    const elapsed = performance.now() - this.startedAt
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer)
      this.fallbackTimer = 0
      this.remainingMs = Math.max(400, this.remainingMs - elapsed)
    }
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer)
      this.safetyTimer = 0
      this.safetyRemainingMs = Math.max(1500, this.safetyRemainingMs - elapsed)
    }
  }

  resume() {
    if (!this.paused) return
    this.paused = false
    const id = this.runId
    this.startedAt = performance.now()

    if (!this.muted && isTtsSupported() && window.speechSynthesis?.paused) {
      resumeSpeech()
    }
    if (this.fallbackRemainingNeeded() && this.onDoneCb) {
      this.fallbackTimer = window.setTimeout(() => this.finishIfRun(id), this.remainingMs)
    } else if (this.safetyRemainingMs > 0 && this.onDoneCb && !this.muted) {
      this.safetyTimer = window.setTimeout(() => this.finishIfRun(id), this.safetyRemainingMs)
    }
  }

  fallbackRemainingNeeded() {
    return (this.muted || !isTtsSupported()) && this.remainingMs > 0 && !this.fallbackTimer
  }

  speak(text, { estimatedMs = 10000, onComplete } = {}) {
    this.stop()
    const id = this.runId
    this.onDoneCb = onComplete
    this.remainingMs = estimatedMs
    this.startedAt = performance.now()

    const startFallbackTimer = (ms) => {
      if (this.runId !== id) return
      clearTimeout(this.safetyTimer)
      this.safetyTimer = 0
      this.remainingMs = ms
      this.startedAt = performance.now()
      this.fallbackTimer = window.setTimeout(() => this.finishIfRun(id), ms)
    }

    if (this.muted || !isTtsSupported()) {
      startFallbackTimer(estimatedMs)
      return
    }

    const voices = compatibleMaleEnglishVoices()
    const allVoices = window.speechSynthesis?.getVoices?.() || []
    const englishVoice =
      voices[0] ||
      allVoices.find((v) => v.lang?.toLowerCase().startsWith('en')) ||
      null

    const chunks = splitIntoSentences(text)
    if (!chunks.length) {
      startFallbackTimer(1500)
      return
    }

    this.safetyRemainingMs = Math.max(estimatedMs + 8000, 14000)
    this.safetyTimer = window.setTimeout(() => this.finishIfRun(id), this.safetyRemainingMs)

    let idx = 0
    const nextChunk = () => {
      if (this.runId !== id) return
      if (idx >= chunks.length) {
        this.finishIfRun(id)
        return
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx++])
      if (englishVoice) {
        utter.voice = englishVoice
        utter.lang = englishVoice.lang || ENGLISH_LOCALE
      } else {
        utter.lang = ENGLISH_LOCALE
      }
      utter.rate = DEFAULT_SPEECH_RATE
      utter.pitch = DEFAULT_SPEECH_PITCH
      utter.onend = () => {
        if (this.runId === id) nextChunk()
      }
      utter.onerror = (ev) => {
        if (this.runId !== id) return
        // Ignore expected interruption when stop() or pause() cancels speech
        if (ev?.error === 'interrupted' || ev?.error === 'canceled') return
        startFallbackTimer(Math.max(3000, Math.round(estimatedMs * 0.6)))
      }
      try {
        window.speechSynthesis.speak(utter)
      } catch {
        startFallbackTimer(estimatedMs)
      }
    }

    // 60ms delay after stopSpeech() prevents Chrome from canceling the new utterance
    this.speakDelayTimer = window.setTimeout(() => {
      if (this.runId === id && !this.paused && !this.muted) {
        nextChunk()
      }
    }, 60)
  }

  speakAsync(text, { estimatedMs = 10000 } = {}) {
    return new Promise((resolve) => {
      this.speak(text, {
        estimatedMs,
        onComplete: resolve,
      })
    })
  }
}

export const autopilotNarrator = new AutopilotNarrator()
