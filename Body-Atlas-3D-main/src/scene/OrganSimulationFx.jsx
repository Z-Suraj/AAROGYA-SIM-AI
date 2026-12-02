import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useAtlas } from '../store.js'
import { SIMULATIONS } from '../engine/simulations.js'
import { ORGANS } from '../organs.js'
import { REDUCED } from '../motion.js'

const TMP_BOX = new THREE.Box3()
const TMP_MAT = new THREE.Matrix4()
const TMP_INV = new THREE.Matrix4()
const TMP_TAN = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

/** Compute the local-space center of a structure inside entry.scene. */
function structureCenter(entry, structureId) {
  const list = entry.meshes.get(structureId)
  if (!list || !list.length) return null
  entry.scene.updateMatrixWorld(true)
  TMP_INV.copy(entry.scene.matrixWorld).invert()
  const sum = new THREE.Vector3()
  let count = 0
  for (const mesh of list) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    if (!mesh.geometry.boundingBox) continue
    TMP_BOX.copy(mesh.geometry.boundingBox)
    TMP_MAT.multiplyMatrices(TMP_INV, mesh.matrixWorld)
    TMP_BOX.applyMatrix4(TMP_MAT)
    const c = new THREE.Vector3()
    TMP_BOX.getCenter(c)
    sum.add(c)
    count++
  }
  return count > 0 ? sum.divideScalar(count) : null
}

function FlowParticles({ curves, speed, playing, radius, opacity }) {
  const groupRef = useRef()
  const phaseRef = useRef(0)
  const resetTick = useAtlas((s) => s.simConfig.resetTick)

  useEffect(() => {
    phaseRef.current = 0
  }, [resetTick])

  const sphereGeo = useMemo(() => new THREE.SphereGeometry(radius, 12, 12), [radius])
  const coneGeo = useMemo(() => new THREE.ConeGeometry(radius * 1.15, radius * 2.8, 10), [radius])

  useEffect(() => () => {
    sphereGeo.dispose()
    coneGeo.dispose()
  }, [sphereGeo, coneGeo])

  const particlesPerCurve = 8

  useFrame((_, dt) => {
    if (!groupRef.current) return
    if (playing && !REDUCED) {
      phaseRef.current = (phaseRef.current + dt * 0.28 * speed) % 1
    }
    const children = groupRef.current.children
    let idx = 0
    for (const c of curves) {
      for (let i = 0; i < particlesPerCurve; i++) {
        const mesh = children[idx++]
        if (!mesh) continue
        const t = (phaseRef.current + i / particlesPerCurve) % 1
        c.curve.getPointAt(t, mesh.position)
        c.curve.getTangentAt(t, TMP_TAN)
        mesh.quaternion.setFromUnitVectors(UP, TMP_TAN)
      }
    }
  })

  return (
    <group ref={groupRef}>
      {curves.map((c) =>
        Array.from({ length: particlesPerCurve }).map((_, i) => (
          <mesh
            key={`${c.id}-${i}`}
            geometry={i % 3 === 0 ? coneGeo : sphereGeo}
          >
            <meshStandardMaterial
              color={c.color}
              roughness={0.35}
              metalness={0.05}
              transparent
              opacity={opacity}
            />
          </mesh>
        ))
      )}
    </group>
  )
}

export default function OrganSimulationFx({ entry, active }) {
  const organMode = useAtlas((s) => s.organMode)
  const workspace = useAtlas((s) => s.workspace)
  const simConfig = useAtlas((s) => s.simConfig)
  const structureId = useAtlas((s) => s.structureId)

  const sim = entry ? SIMULATIONS[entry.key] : null
  const isSimActive = active && sim && (organMode === 'simulation' || workspace === 'disease')
  const isAbnormal = simConfig.mode === 'abnormal'
  const showOverlay = isSimActive && simConfig.showOverlay
  const showLabels = isSimActive && simConfig.showLabels

  // Compute reference scale & structure centers once per loaded organ entry
  const geomData = useMemo(() => {
    if (!entry || !sim) return null
    const size = ORGANS[entry.key]?.model?.size ?? [1, 1, 1]
    const maxDim = Math.max(...size)
    const unit = maxDim * 0.022

    const centers = new Map()
    for (const id of entry.meshes.keys()) {
      const c = structureCenter(entry, id)
      if (c) centers.set(id, c)
    }

    const curves = []
    if (sim.overlay.flowPaths) {
      for (const fp of sim.overlay.flowPaths) {
        const pts = fp.nodes.map((n) => centers.get(n)).filter(Boolean)
        if (pts.length >= 2) {
          curves.push({
            id: fp.id,
            color: fp.color,
            curve: new THREE.CatmullRomCurve3(pts),
          })
        }
      }
    }

    const labels = sim.structures.slice(0, 4).map((id) => {
      const meta = ORGANS[entry.key]?.model?.structures?.find((s) => s.id === id)
      return { id, label: meta?.label ?? id, pos: centers.get(id) }
    }).filter((l) => l.pos)

    let stonePos = null
    if (entry.key === 'kidneys' && centers.get('right-kidney') && centers.get('right-ureter')) {
      stonePos = new THREE.Vector3().lerpVectors(centers.get('right-kidney'), centers.get('right-ureter'), 0.35)
    }

    return { unit, centers, curves, labels, stonePos }
  }, [entry, sim])

  // Hepatic steatosis surface tint effect (restores cleanly on exit or normal mode)
  useEffect(() => {
    if (!entry || entry.key !== 'liver') return
    const liverMeshes = entry.meshes.get('liver') ?? []
    const origColor = ORGANS.liver.model.structures.find((s) => s.id === 'liver')?.color ?? '#8b453a'
    const baseCol = new THREE.Color(origColor)
    const tintCol = new THREE.Color(SIMULATIONS.liver.overlay.tintColor)

    for (const m of liverMeshes) {
      if (showOverlay && isAbnormal) {
        m.material.color.copy(baseCol).lerp(tintCol, Math.min(Math.max(simConfig.overlayOpacity, 0.2), 0.9))
      } else {
        m.material.color.copy(baseCol)
      }
    }
    return () => {
      for (const m of liverMeshes) m.material.color.copy(baseCol)
    }
  }, [entry, showOverlay, isAbnormal, simConfig.overlayOpacity])

  if (!isSimActive || !geomData) return null

  const { unit, centers, curves, labels, stonePos } = geomData
  const effectiveSpeed = simConfig.speed * (isAbnormal ? sim.animation.abnormalMultiplier : sim.animation.normalMultiplier)

  return (
    <group>
      {/* Cardiovascular & Respiratory directional flow particles */}
      {showOverlay && (sim.overlay.type === 'flow-particles' || sim.overlay.type === 'airway-flow') && curves.length > 0 && (
        <FlowParticles
          curves={curves}
          speed={effectiveSpeed}
          playing={simConfig.playing}
          radius={unit * 0.95}
          opacity={simConfig.overlayOpacity}
        />
      )}

      {/* Cardiovascular valve ring indicator */}
      {showOverlay && sim.overlay.type === 'flow-particles' && centers.get(sim.overlay.valveNode) && (
        <mesh position={centers.get(sim.overlay.valveNode)} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[unit * (isAbnormal ? 1.8 : 2.6), unit * (isAbnormal ? 0.55 : 0.25), 12, 28]} />
          <meshStandardMaterial
            color={isAbnormal ? '#9a3b2e' : '#56653f'}
            transparent
            opacity={simConfig.overlayOpacity * 0.85}
          />
        </mesh>
      )}

      {/* Respiratory airway narrowing rings */}
      {showOverlay && sim.overlay.type === 'airway-flow' && isAbnormal &&
        sim.overlay.narrowNodes.map((nId) => {
          const pos = centers.get(nId)
          if (!pos) return null
          return (
            <mesh key={nId} position={pos} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[unit * 1.9, unit * 0.45, 10, 24]} />
              <meshStandardMaterial color="#9a3b2e" transparent opacity={simConfig.overlayOpacity * 0.85} />
            </mesh>
          )
        })}

      {/* Neurology illustrative focal region overlay */}
      {showOverlay && sim.overlay.type === 'focal-region' && isAbnormal && (() => {
        const targetId = structureId || sim.overlay.defaultFocusStructure
        const pos = centers.get(targetId)
        if (!pos) return null
        return (
          <mesh position={pos}>
            <sphereGeometry args={[unit * 4.5, 20, 20]} />
            <meshStandardMaterial
              color="#9a3b2e"
              transparent
              opacity={simConfig.overlayOpacity * 0.42}
              depthWrite={false}
            />
          </mesh>
        )
      })()}

      {/* Renal illustrative kidney stone (calculus) at renal-ureteral junction */}
      {showOverlay && sim.overlay.type === 'calculus' && isAbnormal && stonePos && (
        <mesh position={stonePos}>
          <dodecahedronGeometry args={[unit * 1.6, 0]} />
          <meshStandardMaterial color="#d9b45f" roughness={0.4} transparent opacity={simConfig.overlayOpacity} />
        </mesh>
      )}

      {/* Contextual anatomical labels */}
      {showLabels && labels.map((l) => (
        <Html key={l.id} position={l.pos} center style={{ pointerEvents: 'none' }}>
          <div className={`sim-3d-label ${structureId === l.id ? 'is-active' : ''}`}>
            {l.label}
          </div>
        </Html>
      ))}
    </group>
  )
}
