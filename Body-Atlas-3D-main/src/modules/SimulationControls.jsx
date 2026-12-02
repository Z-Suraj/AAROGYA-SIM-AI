import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { SIMULATIONS } from '../engine/simulations.js'
import { SYSTEM_TO_TOPIC } from '../engine/adaptiveEngine.js'
import { ORGANS } from '../organs.js'
import Icon from '../ui/Icon.jsx'

export default function SimulationControls({ organKey, showReturn = true }) {
  const sim = SIMULATIONS[organKey]
  const simConfig = useAtlas((s) => s.simConfig)
  const structureId = useAtlas((s) => s.structureId)
  const ready = useAtlas((s) => s.organPhase === 'detail')
  const { setSimConfig, resetSimulation, setOrganMode, selectStructure } = useAtlas.getState()

  if (!sim) return null
  const isAbnormal = simConfig.mode === 'abnormal'

  return (
    <div className="sim-panel-controls">
      <div className="body-switch" role="group" aria-label="Condition comparison">
        <button
          className={!isAbnormal ? 'is-on' : ''}
          onClick={() => setSimConfig({ mode: 'normal' })}
        >
          {sim.comparison.normalLabel}
        </button>
        <button
          className={isAbnormal ? 'is-on' : ''}
          onClick={() => {
            setSimConfig({ mode: 'abnormal' })
            const topicId = SYSTEM_TO_TOPIC[ORGANS[organKey]?.system] ?? 'General Anatomy'
            useSimStore.getState().recordLearningEvent({
              eventType: 'simulation_completed',
              topicId,
              structureId: organKey,
              moduleRef: sim.title,
              result: 'abnormal-comparison',
            })
          }}
        >
          {sim.comparison.abnormalLabel}
        </button>
      </div>

      <p className="note">
        {isAbnormal ? sim.comparison.abnormalSummary : sim.comparison.normalSummary}
      </p>

      <div className="chips">
        {sim.animation.idleType || sim.overlay.flowPaths ? (
          <button className="chip" onClick={() => setSimConfig({ playing: !simConfig.playing })}>
            <Icon name={simConfig.playing ? 'pause' : 'play'} size={14} />
            {simConfig.playing ? 'Pause' : 'Play'}
          </button>
        ) : null}

        <button className="chip" onClick={resetSimulation}>
          <Icon name="rotL" size={14} /> Reset
        </button>

        <button
          className={`chip ${simConfig.showLabels ? 'is-active' : ''}`}
          aria-pressed={simConfig.showLabels}
          onClick={() => setSimConfig({ showLabels: !simConfig.showLabels })}
        >
          {simConfig.showLabels ? 'Hide labels' : 'Show labels'}
        </button>

        <button
          className={`chip ${simConfig.showOverlay ? 'is-active' : ''}`}
          aria-pressed={simConfig.showOverlay}
          onClick={() => setSimConfig({ showOverlay: !simConfig.showOverlay })}
        >
          {simConfig.showOverlay ? 'Hide overlays' : 'Show overlays'}
        </button>
      </div>

      {(sim.animation.idleType || sim.overlay.flowPaths) && (
        <div className="sim-speed-row">
          <span className="group-name">Speed</span>
          <div className="chips">
            {[0.5, 1, 1.5].map((spd) => (
              <button
                key={spd}
                className={`chip ${simConfig.speed === spd ? 'is-active' : ''}`}
                onClick={() => setSimConfig({ speed: spd })}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>
      )}

      {simConfig.showOverlay && (
        <label className="sim-opacity-row">
          <span className="group-name">Overlay visibility ({Math.round(simConfig.overlayOpacity * 100)}%)</span>
          <input
            type="range"
            min="0.15"
            max="1"
            step="0.05"
            value={simConfig.overlayOpacity}
            onChange={(e) => setSimConfig({ overlayOpacity: Number(e.target.value) })}
          />
        </label>
      )}

      {organKey === 'brain' && isAbnormal && (
        <div className="sim-speed-row">
          <span className="group-name">Region focus</span>
          <div className="chips">
            {sim.structures.slice(0, 5).map((id) => (
              <button
                key={id}
                className={`chip ${structureId === id ? 'is-active' : ''}`}
                disabled={!ready}
                onClick={() => selectStructure(id)}
              >
                {id.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      {showReturn && (
        <button className="link-btn" onClick={() => setOrganMode('anatomy')}>
          <Icon name="arrow" size={14} className="flip" /> Return to Anatomy Mode
        </button>
      )}

      <p className="note">{sim.source}</p>
    </div>
  )
}
