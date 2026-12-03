import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DOME_APEX_Y, HELIX } from '../config/layout'
import { PALETTE } from '../config/wings'
import { createYearAtlas } from '../materials/textures'
import type { MuseumMaterials } from '../materials/useMuseumMaterials'
import { Inscription } from '../architecture/Inscription'

interface HelixProps {
  materials: MuseumMaterials
  fontsReady: boolean
  reducedMotion: boolean
  shadows: boolean
}

const YEARS = 41 // 2006 → 2046 inclusive
const NOW_INDEX = 20 // 2026: the threshold between record and projection
const TURN = 0.4 // radians between consecutive years
const PLATE = { length: 2.7, thickness: 0.05, width: 0.92, centre: 1.95 }

function plateTransform(i: number) {
  const angle = i * TURN
  const y = HELIX.baseY + (i / (YEARS - 1)) * (HELIX.topY - HELIX.baseY)
  return { angle, y }
}

/**
 * The Helix of Progress — the rotunda's central installation.
 * Forty-one suspended plates, one per year from 2006 to 2046, rise in a slow
 * spiral toward the oculus. Years of verified history are cast in bronze;
 * projected years are glass. A ring of light marks 2026, the present.
 */
export function HelixOfProgress({ materials, fontsReady, reducedMotion, shadows }: HelixProps) {
  const groupRef = useRef<THREE.Group>(null)
  const bronzeRef = useRef<THREE.InstancedMesh>(null)
  const glassRef = useRef<THREE.InstancedMesh>(null)

  const bronzeCount = NOW_INDEX + 1
  const glassCount = YEARS - bronzeCount

  useLayoutEffect(() => {
    const bronze = bronzeRef.current
    const glass = glassRef.current
    if (!bronze || !glass) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const s = new THREE.Vector3(1, 1, 1)
    const p = new THREE.Vector3()
    for (let i = 0; i < YEARS; i++) {
      const { angle, y } = plateTransform(i)
      p.set(Math.sin(angle) * PLATE.centre, y, Math.cos(angle) * PLATE.centre)
      // Plates point radially and tilt gently, like pages lifting
      e.set(0.06, angle, 0.0, 'YXZ')
      q.setFromEuler(e)
      m.compose(p, q, s)
      if (i <= NOW_INDEX) bronze.setMatrixAt(i, m)
      else glass.setMatrixAt(i - bronzeCount, m)
    }
    bronze.instanceMatrix.needsUpdate = true
    glass.instanceMatrix.needsUpdate = true
    bronze.computeBoundingSphere()
    glass.computeBoundingSphere()
  }, [bronzeCount])

  /* Fine edges give the glass plates definition against the dark dome. */
  const glassEdges = useMemo(() => {
    const box = new THREE.EdgesGeometry(new THREE.BoxGeometry(PLATE.width, PLATE.thickness, PLATE.length))
    const src = box.getAttribute('position') as THREE.BufferAttribute
    const out: number[] = []
    const m = new THREE.Matrix4()
    const v = new THREE.Vector3()
    for (let i = bronzeCount; i < YEARS; i++) {
      const { angle, y } = plateTransform(i)
      m.compose(
        new THREE.Vector3(Math.sin(angle) * PLATE.centre, y, Math.cos(angle) * PLATE.centre),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, angle, 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1),
      )
      for (let k = 0; k < src.count; k++) {
        v.fromBufferAttribute(src, k).applyMatrix4(m)
        out.push(v.x, v.y, v.z)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3))
    return g
  }, [bronzeCount])

  /* Year numerals at the outer tip of each plate, from a single atlas texture. */
  const labels = useMemo(() => {
    const atlas = createYearAtlas()
    const h = 0.3
    const w = h * atlas.aspect
    const positions: number[] = []
    const uvs: number[] = []
    const indices: number[] = []
    const v = new THREE.Vector3()
    for (let i = 0; i < YEARS; i++) {
      const { angle, y } = plateTransform(i)
      const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))
      const tangent = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle))
      const centre = radial.clone().multiplyScalar(PLATE.centre + PLATE.length / 2 + 0.06)
      centre.y = y + 0.02
      const corners: [number, number][] = [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ]
      corners.forEach(([cx, cy]) => {
        v.copy(centre).addScaledVector(tangent, cx)
        v.y += cy
        positions.push(v.x, v.y, v.z)
      })
      const [u0, v0, u1, v1] = atlas.uv[i]
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v1)
      const b = i * 4
      indices.push(b, b + 1, b + 2, b, b + 2, b + 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    g.setIndex(indices)
    const mat = new THREE.MeshBasicMaterial({
      map: atlas.texture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: new THREE.Color(1.15, 1.1, 1.05),
    })
    return { geometry: g, material: mat }
    // Redraw once the serif font is available
  }, [fontsReady])

  const nowY = plateTransform(NOW_INDEX).y
  const edgeMaterial = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#8fe9ff', transparent: true, opacity: 0.65 }),
    [],
  )
  const nowRingMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.warmLight).multiplyScalar(1.3) }),
    [],
  )

  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return
    groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.03
  })

  return (
    <group name="helix-of-progress">
      {/* Plinth of dark stone with a bronze edge and a soft light line */}
      <mesh position-y={0.22} material={materials.stoneDark} receiveShadow>
        <cylinderGeometry args={[HELIX.plinthRadius, HELIX.plinthRadius + 0.08, 0.44, 128]} />
      </mesh>
      <mesh position-y={0.445} rotation-x={Math.PI / 2} material={materials.bronze}>
        <torusGeometry args={[HELIX.plinthRadius - 0.03, 0.03, 8, 160]} />
      </mesh>
      <mesh position-y={0.03} rotation-x={Math.PI / 2} material={materials.warmLight}>
        <torusGeometry args={[HELIX.plinthRadius + 0.14, 0.018, 6, 160]} />
      </mesh>

      {/* Steel spine suspended from the oculus */}
      <mesh position-y={(0.44 + DOME_APEX_Y) / 2}>
        <cylinderGeometry args={[0.035, 0.035, DOME_APEX_Y - 0.44, 10]} />
        <primitive object={materials.bronze} attach="material" />
      </mesh>

      <group ref={groupRef}>
        <instancedMesh
          ref={bronzeRef}
          args={[undefined, undefined, bronzeCount]}
          material={materials.bronze}
          castShadow={shadows}
        >
          <boxGeometry args={[PLATE.width, PLATE.thickness, PLATE.length]} />
        </instancedMesh>
        <instancedMesh
          ref={glassRef}
          args={[undefined, undefined, glassCount]}
          material={materials.glass}
          renderOrder={4}
        >
          <boxGeometry args={[PLATE.width, PLATE.thickness, PLATE.length]} />
        </instancedMesh>
        <lineSegments geometry={glassEdges} material={edgeMaterial} />
        <mesh geometry={labels.geometry} material={labels.material} renderOrder={5} />
      </group>

      {/* The present: a ring of light at 2026 between bronze and glass */}
      <mesh position-y={nowY + 0.2} rotation-x={Math.PI / 2} material={nowRingMaterial}>
        <torusGeometry args={[PLATE.centre + PLATE.length / 2 + 0.45, 0.007, 6, 200]} />
      </mesh>

      {/* Engraved key on the plinth edge */}
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2 + Math.PI / 4
        // Lettering set into the plinth top, readable from the visitor's side
        return (
          <group key={k} rotation-y={a}>
            <Inscription
              text={k % 2 === 0 ? 'Plaques pleines · histoire vérifiée 2006 — 2026' : 'Verre · futurs imaginés 2027 — 2046'}
              height={0.2}
              position={[0, 0.447, HELIX.plinthRadius - 0.45]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontsReady={fontsReady}
              finish="bronze"
              label={{ size: 72, letterSpacing: 0.22 }}
            />
          </group>
        )
      })}
    </group>
  )
}
