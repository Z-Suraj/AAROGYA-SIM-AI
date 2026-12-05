import { useAutopilot } from './autopilotStore.js'
import './autopilot.css'

export default function AutopilotButton() {
  const active = useAutopilot((s) => s.active)
  const start = useAutopilot((s) => s.start)
  const exit = useAutopilot((s) => s.exit)

  return (
    <button
      type="button"
      className={`autopilot-trigger ${active ? 'is-active' : ''}`}
      onClick={() => (active ? exit() : start())}
      aria-pressed={active}
      aria-label={active ? 'Exit Autopilot Mode' : 'Start Autopilot Guided Tour'}
      data-tip={active ? 'Exit Autopilot (Esc)' : 'Start automated demo'}
    >
      <span className="autopilot-play-dot" aria-hidden="true">▶</span>
      <span className="autopilot-trigger-label">AUTOPILOT</span>
    </button>
  )
}
