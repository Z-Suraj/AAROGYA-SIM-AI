import { useEffect, useState } from 'react'
import { ORGAN_KINETIC_META } from './scenes.js'
import './kinetic.css'

function AnimatedCounter({ target, paused }) {
  const [val, setVal] = useState(0)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVal(target)
      return
    }
    let current = 0
    const duration = 900
    let last = performance.now()
    let raf = 0

    const step = (now) => {
      const dt = now - last
      last = now
      if (!paused) {
        current = Math.min(target, current + (target * dt) / duration)
        setVal(Math.round(current))
      }
      if (current < target) {
        raf = requestAnimationFrame(step)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, paused])

  return <>{val.toLocaleString('en')}</>
}

/**
 * Replaces static PowerPoint-style popup cards with synchronized kinetic typography
 * and floating contextual labels. All CSS animations pause cleanly when `paused` is true.
 */
export default function KineticOverlay({ scene, paused, activeOrganKey }) {
  const [elapsedMs, setElapsedMs] = useState(0)

  // Reset cue clock when scene or active organ changes
  useEffect(() => {
    setElapsedMs(0)
  }, [scene?.id, activeOrganKey])

  // Advance cue clock only while unpaused
  useEffect(() => {
    if (!scene || paused || activeOrganKey) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      setElapsedMs((prev) => prev + (now - last))
      last = now
    }, 120)
    return () => clearInterval(id)
  }, [scene?.id, paused, activeOrganKey])

  if (!scene) return null

  // 1. Organ-specific floating cinematic typography (keeps 3D organ unobstructed)
  if (activeOrganKey && ORGAN_KINETIC_META[activeOrganKey]) {
    const meta = ORGAN_KINETIC_META[activeOrganKey]
    return (
      <div className={`kinetic-root ${paused ? 'is-paused' : ''}`} aria-hidden="true">
        <div className="kinetic-organ-float" key={activeOrganKey}>
          <span className="kinetic-organ-latin">{meta.latin}</span>
          <h2 className="kinetic-organ-title">{meta.title}</h2>
          <span className="kinetic-rule" />
          <p className="kinetic-organ-sub">{meta.subtitle}</p>
        </div>
      </div>
    )
  }

  const cues = scene.kineticCues || []
  if (!cues.length) return null

  let activeCueIdx = 0
  for (let i = 0; i < cues.length; i++) {
    if (elapsedMs >= cues[i].atMs) activeCueIdx = i
  }
  const cue = cues[activeCueIdx]

  // 2. Contextual floating badge for interactive module scenes (03-10)
  if (scene.kineticMode === 'floating-badge') {
    return (
      <div className={`kinetic-root ${paused ? 'is-paused' : ''}`} aria-hidden="true">
        <div className="kinetic-badge-float" key={`${scene.id}-${activeCueIdx}`}>
          <span className="kinetic-badge-eyebrow">{cue.eyebrow}</span>
          <span className="kinetic-badge-headline">{cue.headline}</span>
        </div>
      </div>
    )
  }

  // 3. Full-stage kinetic typography for Intro (01), Problem & Solution (02), Conclusion (11)
  return (
    <div className={`kinetic-root kinetic-stage-veil ${paused ? 'is-paused' : ''}`} aria-hidden="true">
      <div className="kinetic-stage-center" key={`${scene.id}-${activeCueIdx}`}>
        {cue.kind === 'brand' && (
          <div className="kinetic-brand-lockup">
            <img src="/icon.svg" alt="" width="64" height="64" className="kinetic-logo" />
            <h2 className="kinetic-display kinetic-mask-in">{cue.lines[0]}</h2>
            <p className="kinetic-tagline kinetic-fade-up">{cue.accent}</p>
          </div>
        )}

        {cue.kind === 'words' && (
          <div className="kinetic-words-row">
            {cue.words.map((word, idx) => (
              <span
                key={word}
                className="kinetic-word-chip"
                style={{ animationDelay: `${idx * 220}ms` }}
              >
                {word}
              </span>
            ))}
          </div>
        )}

        {cue.kind === 'masked' && (
          <div className="kinetic-masked-stack">
            <span className="kinetic-kicker kinetic-mask-in">{cue.top}</span>
            <h2 className="kinetic-display kinetic-mask-in" style={{ animationDelay: '160ms' }}>
              {cue.bottom}
            </h2>
          </div>
        )}

        {cue.kind === 'diagram' && (
          <div className="kinetic-diagram-wrap">
            <svg className="kinetic-diagram-svg" viewBox="0 0 180 88" width="180" height="88">
              <rect x="8" y="8" width="164" height="72" rx="8" fill="none" stroke="currentColor" strokeWidth="1.5" className="kinetic-draw-line" />
              <line x1="28" y1="30" x2="112" y2="30" stroke="currentColor" strokeWidth="2" className="kinetic-draw-line" />
              <line x1="28" y1="46" x2="148" y2="46" stroke="currentColor" strokeWidth="1.5" opacity="0.6" className="kinetic-draw-line" />
              <circle cx="142" cy="28" r="10" fill="none" stroke="#56653f" strokeWidth="2" className="kinetic-draw-line" />
            </svg>
            <h2 className="kinetic-display-sm kinetic-mask-in">{cue.label}</h2>
          </div>
        )}

        {cue.kind === 'fragments' && (
          <div className="kinetic-fragments">
            <span className="kinetic-frag-left">{cue.words[0]}</span>
            <span className="kinetic-frag-right">{cue.words[1]}</span>
          </div>
        )}

        {cue.kind === 'depth' && (
          <div className="kinetic-depth-wrap">
            <h2 className="kinetic-display-sm kinetic-depth-in">{cue.label}</h2>
          </div>
        )}

        {cue.kind === 'bridge' && (
          <div className="kinetic-bridge-wrap">
            <span className="kinetic-rule kinetic-rule-center" />
            <h2 className="kinetic-display kinetic-mask-in">{cue.label}</h2>
          </div>
        )}

        {cue.kind === 'solution' && (
          <div className="kinetic-solution-wrap">
            <img src="/icon.svg" alt="" width="52" height="52" className="kinetic-logo" />
            <div className="kinetic-words-row">
              {cue.keywords.map((kw, idx) => (
                <span
                  key={kw}
                  className="kinetic-word-chip is-accent"
                  style={{ animationDelay: `${idx * 180}ms` }}
                >
                  {kw}
                </span>
              ))}
            </div>
            <div className="kinetic-stat-reveal">
              <strong><AnimatedCounter target={cue.statNumber} paused={paused} /></strong>
              <span>{cue.statLabel}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
