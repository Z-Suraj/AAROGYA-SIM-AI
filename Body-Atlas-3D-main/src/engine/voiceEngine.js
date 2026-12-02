// English Male Web Speech Synthesis engine for AAROGYA SIM AI.
// Prioritizes verified male English voices (preferring en-IN / neutral English)
// and never simulates a male voice by pitching down a female voice.

export const ENGLISH_LOCALE = 'en-IN'
export const DEFAULT_SPEECH_RATE = 0.95
export const DEFAULT_SPEECH_PITCH = 0.9

const MALE_VOICE_RE = /\b(ravi|prabhat|david|mark|george|daniel|alex|fred|oliver|ryan|guy|christopher|eric|andrew|brian|steffan|roger|william|liam|thomas|arthur|male)\b/i
const FEMALE_VOICE_RE = /\b(heera|neerja|zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|serena|aria|jenny|ava|emma|michelle|sonia|libby|female)\b/i

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

export function getAvailableVoices() {
  if (!isTtsSupported()) return []
  return window.speechSynthesis.getVoices() || []
}

export function subscribeVoices(callback) {
  if (!isTtsSupported()) return () => {}
  const handler = () => callback(getAvailableVoices())
  window.speechSynthesis.addEventListener('voiceschanged', handler)
  handler()
  return () => window.speechSynthesis.removeEventListener('voiceschanged', handler)
}

export function isVerifiedMaleEnglishVoice(voice) {
  if (!voice?.lang || !voice.lang.toLowerCase().startsWith('en')) return false
  if (FEMALE_VOICE_RE.test(voice.name)) return false
  return MALE_VOICE_RE.test(voice.name)
}

/**
 * Return verified male English voices sorted by Indian/neutral English preference.
 * Never relies on a fixed array index and never returns known female voices.
 */
export function compatibleMaleEnglishVoices(allVoices = getAvailableVoices()) {
  const maleVoices = allVoices.filter(isVerifiedMaleEnglishVoice)
  return maleVoices.sort((a, b) => {
    const aIn = a.lang.toLowerCase() === ENGLISH_LOCALE.toLowerCase() ? 0 : 1
    const bIn = b.lang.toLowerCase() === ENGLISH_LOCALE.toLowerCase() ? 0 : 1
    if (aIn !== bIn) return aIn - bIn
    const aNeutral = /en-(gb|us|au|ca)/i.test(a.lang) ? 0 : 1
    const bNeutral = /en-(gb|us|au|ca)/i.test(b.lang) ? 0 : 1
    return aNeutral - bNeutral || a.name.localeCompare(b.name)
  })
}

export function splitIntoSentences(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const parts = clean.split(/(?<=[.!?])\s+/).filter(Boolean)
  return parts.length > 0 ? parts : [clean]
}

let activeRunId = 0

export function stopSpeech() {
  activeRunId++
  if (isTtsSupported()) {
    try { window.speechSynthesis.cancel() } catch {}
  }
}

export function pauseSpeech() {
  if (isTtsSupported()) {
    try { window.speechSynthesis.pause() } catch {}
  }
}

export function resumeSpeech() {
  if (isTtsSupported()) {
    try { window.speechSynthesis.resume() } catch {}
  }
}

/**
 * Speak English text using a verified male English voice, 0.95x rate, and 0.9 pitch.
 */
export function speakEnglish(
  text,
  {
    voiceURI = null,
    rate = DEFAULT_SPEECH_RATE,
    pitch = DEFAULT_SPEECH_PITCH,
    onState,
  } = {}
) {
  if (!isTtsSupported()) {
    onState?.('unavailable', 'Text-to-speech is not supported in this browser.')
    return { ok: false, reason: 'Text-to-speech is not supported in this browser.' }
  }

  const voices = compatibleMaleEnglishVoices()
  if (voices.length === 0) {
    stopSpeech()
    const msg = 'No compatible male English voice is available on this device. Text response preserved.'
    onState?.('unavailable', msg)
    return { ok: false, reason: msg }
  }

  const chosenVoice = (voiceURI && voices.find((v) => v.voiceURI === voiceURI)) || voices[0]
  const chunks = splitIntoSentences(text)
  if (chunks.length === 0) return { ok: false, reason: 'Empty text' }

  stopSpeech()
  const runId = activeRunId
  let idx = 0

  const speakNext = () => {
    if (runId !== activeRunId) return
    if (idx >= chunks.length) {
      onState?.('idle')
      return
    }
    const utter = new SpeechSynthesisUtterance(chunks[idx++])
    utter.voice = chosenVoice
    utter.lang = chosenVoice.lang || ENGLISH_LOCALE
    utter.rate = rate
    utter.pitch = pitch
    utter.onstart = () => {
      if (runId === activeRunId) onState?.('playing')
    }
    utter.onend = () => {
      if (runId === activeRunId) speakNext()
    }
    utter.onerror = () => {
      if (runId === activeRunId) onState?.('error', 'Audio playback interrupted.')
    }
    window.speechSynthesis.speak(utter)
  }

  onState?.('playing')
  speakNext()
  return { ok: true, voiceName: chosenVoice.name, lang: chosenVoice.lang, rate, pitch }
}
