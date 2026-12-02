import { useEffect } from 'react'
import { useAtlas } from '../store.js'
import { useSimStore } from '../simStore.js'
import { ORGANS } from '../organs.js'
import { SIMULATIONS } from '../engine/simulations.js'
import SimulationControls from './SimulationControls.jsx'

const TAB_TO_ORGAN = {
  cardio: 'heart',
  respiratory: 'lungs',
  neurology: 'brain',
  renal: 'kidneys',
  hepatic: 'liver',
}

export default function DiseaseLab() {
  const ready = useAtlas((s) => s.ready)
  const structureId = useAtlas((s) => s.structureId)
  const openOrgan = useAtlas((s) => s.openOrgan)
  const selectStructure = useAtlas((s) => s.selectStructure)
  const setOrganMode = useAtlas((s) => s.setOrganMode)
  const resetSimulation = useAtlas((s) => s.resetSimulation)
  const tab = useSimStore((s) => s.diseaseTab)
  const logActivity = useSimStore((s) => s.logActivity)

  const organKey = TAB_TO_ORGAN[tab] ?? 'heart'
  const sim = SIMULATIONS[organKey]
  const organData = ORGANS[organKey]
  const modelStruct = organData?.model?.structures?.find((s) => s.id === structureId)

  useEffect(() => {
    if (!ready || !sim) return
    setOrganMode('simulation')
    openOrgan(organKey)
    resetSimulation()
    logActivity('simulation', `Opened ${sim.title}`, sim.subtitle)
  }, [organKey, ready])

  if (!sim || !organData) return null

  return (
    <aside className="panel" aria-live="polite">
      <div className="eyebrow">{organData.latin} · {sim.subtitle}</div>
      <h1 className="title">{sim.title}</h1>
      <div className="tags">
        <span>Simulation mode</span>
        <span>{sim.structures.length} structures</span>
      </div>

      <section className="block">
        <h2>Controls &amp; comparison</h2>
        <SimulationControls organKey={organKey} showReturn={false} />
      </section>

      <section className="block">
        <h2>Anatomical structures</h2>
        <div className="chips">
          {sim.structures.map((id) => {
            const meta = organData.model?.structures?.find((s) => s.id === id)
            return (
              <button
                key={id}
                className={`chip ${structureId === id ? 'is-active' : ''}`}
                onClick={() => selectStructure(id)}
                disabled={!ready}
              >
                {meta?.label ?? id}
              </button>
            )
          })}
        </div>
      </section>

      {modelStruct && (
        <section className="block">
          <h2>{modelStruct.label}</h2>
          <p className="note">{modelStruct.description}</p>
        </section>
      )}
    </aside>
  )
}
