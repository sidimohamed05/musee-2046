import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DOME_APEX_Y, ROTUNDA, wallOpenings } from '../config/layout'
import { PALETTE } from '../config/wings'
import { bakeWallWash, scaleUV } from '../materials/geometry'
import type { MuseumMaterials } from '../materials/useMuseumMaterials'
import { DomeLattice, HaloRings, ResponsiveFloor } from './FutureLayers'
import { ReflectiveFloor } from './ReflectiveFloor'

const TAU = Math.PI * 2
const CONCRETE_TILE = 3.6

interface RotundaProps {
  materials: MuseumMaterials
  reflections: boolean
  reducedMotion: boolean
}

/**
 * The Grand Rotunda: a board-formed concrete drum ringed with vertical fins,
 * a floating balcony, and a coffered dome open to the sky through an oculus.
 */
export function Rotunda({ materials, reflections, reducedMotion }: RotundaProps) {
  const { radius: R, wallHeight: H } = ROTUNDA
  const openings = useMemo(() => wallOpenings().sort((a, b) => a.center - b.center), [])

  /* ------------------------- wall segments --------------------------- */
  const wallGeometries = useMemo(() => {
    const geos: THREE.BufferGeometry[] = []
    const n = openings.length
    for (let i = 0; i < n; i++) {
      const a = openings[i]
      const b = openings[(i + 1) % n]
      const start = a.center + a.half
      let end = b.center - b.half
      if (end <= start) end += TAU
      const length = end - start
      const g = new THREE.CylinderGeometry(R, R, H, Math.max(8, Math.ceil(length * 40)), 18, true, start, length)
      g.translate(0, H / 2, 0)
      scaleUV(g, (R * length) / CONCRETE_TILE, H / CONCRETE_TILE)
      bakeWallWash(g, { height: H })
      geos.push(g)
    }
    // Wall above each opening
    for (const o of openings) {
      const h = H - o.height
      const g = new THREE.CylinderGeometry(R, R, h, 12, 6, true, o.center - o.half, o.half * 2)
      g.translate(0, o.height + h / 2, 0)
      scaleUV(g, (R * o.half * 2) / CONCRETE_TILE, h / CONCRETE_TILE)
      bakeWallWash(g, { height: H })
      geos.push(g)
    }
    return geos
  }, [R, H, openings])

  /* ------------------------------ fins -------------------------------- */
  const finRef = useRef<THREE.InstancedMesh>(null)
  const finAngles = useMemo(() => {
    const angles: number[] = []
    for (let i = 0; i < ROTUNDA.finCount; i++) {
      const a = (i / ROTUNDA.finCount) * TAU
      const blocked = openings.some((o) => {
        let d = Math.abs(a - o.center)
        d = Math.min(d, TAU - d)
        return d < o.half + 0.05
      })
      if (!blocked) angles.push(a)
    }
    return angles
  }, [openings])

  useLayoutEffect(() => {
    const mesh = finRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3(1, 1, 1)
    const p = new THREE.Vector3()
    finAngles.forEach((a, i) => {
      p.set(Math.sin(a) * (R - 0.55), H / 2, Math.cos(a) * (R - 0.55))
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)
      m.compose(p, q, s)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [finAngles, R, H])

  /* ----------------------- balcony & cornice ------------------------- */
  const balconyGeometry = useMemo(() => {
    const inner = R - ROTUNDA.balconyDepth
    const pts = [
      new THREE.Vector2(inner, 0),
      new THREE.Vector2(R, 0),
      new THREE.Vector2(R, 0.5),
      new THREE.Vector2(inner + 0.15, 0.5),
      new THREE.Vector2(inner, 0.35),
    ]
    return new THREE.LatheGeometry(pts, 160)
  }, [R])

  const corniceGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(R - 1.3, 0),
      new THREE.Vector2(R, 0),
      new THREE.Vector2(R, 0.9),
      new THREE.Vector2(R - 1.3, 0.9),
    ]
    return new THREE.LatheGeometry(pts, 160)
  }, [R])

  /* ------------------------------ dome -------------------------------- */
  const domeGeometry = useMemo(() => {
    const thetaStart = Math.asin(ROTUNDA.oculusRadius / R)
    const g = new THREE.SphereGeometry(R, 120, 40, 0, TAU, thetaStart, Math.PI / 2 - thetaStart)
    g.scale(1, ROTUNDA.domeScaleY, 1)
    // Brighter near the oculus (sky light) and at the springing line (cornice up-light)
    const pos = g.getAttribute('position') as THREE.BufferAttribute
    const colors = new Float32Array(pos.count * 3)
    const top = R * ROTUNDA.domeScaleY
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      const f = 0.22 + 0.95 * Math.exp(-(top - y) / 2.6) + 0.55 * Math.exp(-y / 1.6)
      colors[i * 3] = f * 0.9
      colors[i * 3 + 1] = f * 0.98
      colors[i * 3 + 2] = f * 1.1
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [R])

  const skyMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.daylight).multiplyScalar(4) }),
    [],
  )

  const oculusRimY = H + Math.cos(Math.asin(ROTUNDA.oculusRadius / R)) * R * ROTUNDA.domeScaleY

  return (
    <group name="rotunda">
      <ReflectiveFloor material={materials.rotundaFloor} reflections={reflections} />

      {/* Floor-level light line tracing the drum, just inside the fins */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <ringGeometry args={[R - 1.22, R - 1.16, 180]} />
        <primitive object={materials.warmLight} attach="material" />
      </mesh>

      {wallGeometries.map((g, i) => (
        <mesh key={i} geometry={g} material={materials.wall} receiveShadow />
      ))}

      <instancedMesh
        ref={finRef}
        args={[undefined, undefined, finAngles.length]}
        material={materials.fin}
        castShadow={false}
        receiveShadow
      >
        <boxGeometry args={[0.5, H, 1.1]} />
      </instancedMesh>

      {/* Floating balcony with a glass balustrade and a light line beneath */}
      <mesh geometry={balconyGeometry} position-y={ROTUNDA.balconyHeight} material={materials.fin} />
      <mesh position-y={ROTUNDA.balconyHeight + 0.5 + 0.55}>
        <cylinderGeometry args={[R - ROTUNDA.balconyDepth + 0.08, R - ROTUNDA.balconyDepth + 0.08, 1.1, 160, 1, true]} />
        <primitive object={materials.balustrade} attach="material" />
      </mesh>
      <mesh position-y={ROTUNDA.balconyHeight - 0.02} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - ROTUNDA.balconyDepth + 0.05, 0.025, 6, 220]} />
        <primitive object={materials.warmLight} attach="material" />
      </mesh>

      {/* Cornice at the springing of the dome with a concealed up-light */}
      <mesh geometry={corniceGeometry} position-y={H - 0.9} material={materials.fin} />
      <mesh position-y={H + 0.02} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 1.25, 0.04, 6, 220]} />
        <primitive object={materials.warmLight} attach="material" />
      </mesh>

      <mesh geometry={domeGeometry} position-y={H} material={materials.dome} />
      <DomeLattice geometry={domeGeometry} reducedMotion={reducedMotion} />
      <HaloRings reducedMotion={reducedMotion} />
      <ResponsiveFloor reducedMotion={reducedMotion} />

      {/* Oculus: bronze rim and the bright sky disc above it */}
      <mesh position-y={oculusRimY} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROTUNDA.oculusRadius, 0.18, 12, 96]} />
        <primitive object={materials.bronze} attach="material" />
      </mesh>
      <mesh position-y={DOME_APEX_Y + 2.5} rotation-x={Math.PI / 2} material={skyMaterial}>
        <circleGeometry args={[ROTUNDA.oculusRadius + 2, 48]} />
      </mesh>
    </group>
  )
}
