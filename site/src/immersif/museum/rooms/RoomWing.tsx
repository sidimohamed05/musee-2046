import { RigLight } from '../scene/LightRig'
import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { RoomId } from '../../../contenu/donnees/types'
import { Inscription } from '../architecture/Inscription'
import {
  ALCOVE,
  BAYS,
  GALLERY,
  NAVE,
  PORTAL,
  ROTUNDA,
  hallCentreV,
  hallPoint,
  hallRadiusAt,
  wingAngle,
  wingIndex,
  WING_ORDER,
  worldToWing,
} from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import { Ceiling, hallBand, hallShape } from './Ceilings'
import { Centrepiece } from './Centrepieces'
import { BeforeAfterStation, FloorTimeline, PeriodAlcoves } from './Exhibits'
import { getRoomMaterials } from './roomMaterials'

const R = ROTUNDA.radius
const NAVE_Z0 = R + NAVE.start
const NAVE_Z1 = NAVE_Z0 + NAVE.length
const SEGMENTS = 72

interface RoomWingProps {
  roomId: RoomId
  fontsReady: boolean
  reducedMotion: boolean
}

function angularDistance(a: number, b: number) {
  let d = Math.abs(a - b) % (Math.PI * 2)
  if (d > Math.PI) d = Math.PI * 2 - d
  return d
}

/**
 * One exhibition wing, built from the room's spec: a low approach nave that
 * releases into a tall hall with its own plan, wall, ceiling and central
 * installation; four period alcoves (history left, projections right) hold
 * the exhibits; a light timeline on the floor links 2006 to 2046.
 */
export const RoomWing = memo(function RoomWing({ roomId, fontsReady, reducedMotion }: RoomWingProps) {
  const spec = ROOM_SPECS[roomId]
  const index = wingIndex(roomId)
  const m = useMemo(() => getRoomMaterials(roomId), [roomId])
  const cv = hallCentreV(roomId)
  const CZ = R + cv
  const groupRef = useRef<THREE.Group>(null)
  const panelsRef = useRef<THREE.InstancedMesh>(null)
  const mullionsRef = useRef<THREE.InstancedMesh>(null)
  // Exhibits are always mounted; only drawn when the visitor is close
  const detail = useMemo(() => ({ current: false }), [])

  /* ------------------------------ hall wall ------------------------------ */
  const wall = useMemo(() => {
    const openings = [
      { centre: Math.PI, half: Math.atan((NAVE.width / 2 + 0.8) / hallRadiusAt(roomId, Math.PI)), top: NAVE.height },
      ...BAYS.map((b) => ({
        centre: b.theta,
        half: Math.atan((ALCOVE.width / 2 + 0.9) / hallRadiusAt(roomId, b.theta)),
        top: ALCOVE.height,
      })),
    ]
    const openingAt = (t: number) => openings.find((o) => angularDistance(t, o.centre) < o.half)
    const panels: { x: number; z: number; rot: number; width: number; y0: number; y1: number }[] = []
    const mullions: { x: number; z: number; rot: number }[] = []
    for (let k = 0; k < SEGMENTS; k++) {
      const t0 = (k / SEGMENTS) * Math.PI * 2
      const t1 = ((k + 1) / SEGMENTS) * Math.PI * 2
      const tm = (t0 + t1) / 2
      const [x0, v0] = hallPoint(roomId, t0)
      const [x1, v1] = hallPoint(roomId, t1)
      const xm = (x0 + x1) / 2
      const zm = R + (v0 + v1) / 2
      // Panel normal faces into the hall: the chord's perpendicular pointing at the centre
      let nx = v1 - v0
      let nz = -(x1 - x0)
      if (nx * -xm + nz * (CZ - zm) < 0) {
        nx = -nx
        nz = -nz
      }
      const rot = Math.atan2(nx, nz)
      const width = Math.hypot(x1 - x0, v1 - v0) + 0.03
      const opening = openingAt(tm)
      panels.push({ x: xm, z: zm, rot, width, y0: opening ? opening.top : 0, y1: spec.wallHeight })
      if (!opening || !openingAt(t1)) mullions.push({ x: x1, z: R + v1, rot })
    }
    return { panels, mullions }
  }, [roomId, spec.wallHeight, CZ])

  useLayoutEffect(() => {
    const p = panelsRef.current
    const mu = mullionsRef.current
    if (!p || !mu) return
    const mat = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    wall.panels.forEach((s, i) => {
      q.setFromAxisAngle(up, s.rot)
      mat.compose(new THREE.Vector3(s.x, (s.y0 + s.y1) / 2, s.z), q, new THREE.Vector3(s.width, s.y1 - s.y0, 1))
      p.setMatrixAt(i, mat)
    })
    wall.mullions.forEach((s, i) => {
      q.setFromAxisAngle(up, s.rot)
      mat.compose(new THREE.Vector3(s.x, spec.wallHeight / 2, s.z), q, new THREE.Vector3(1, 1, 1))
      mu.setMatrixAt(i, mat)
    })
    p.instanceMatrix.needsUpdate = true
    mu.instanceMatrix.needsUpdate = true
    p.computeBoundingSphere()
    mu.computeBoundingSphere()
  }, [wall, spec.wallHeight])

  /* ------------------------------ hall floor ----------------------------- */
  const floorGeometry = useMemo(() => {
    const g = new THREE.ShapeGeometry(hallShape(roomId, -0.25), 1)
    g.rotateX(-Math.PI / 2)
    return g
  }, [roomId])
  const cornice = useMemo(() => hallBand(roomId, -0.2, 1.1, 0.35), [roomId])
  const corniceLight = useMemo(() => hallBand(roomId, 0.9, 0.05, 0.02), [roomId])
  const inlay = useMemo(() => hallBand(roomId, 2.2, 0.03, 0.004), [roomId])

  /* --------------------- visibility and detail level --------------------- */
  useFrame((state) => {
    const g = groupRef.current
    if (!g) return
    const cam = state.camera.position
    const inGallery = cam.z > GALLERY.startZ + 3 && Math.abs(cam.x) < GALLERY.width
    const { u, v } = worldToWing(index, cam.x, cam.z)
    const insideThis = v > NAVE.start - 0.5 && Math.abs(u) < spec.rx + 9
    const insideOther = presence_otherWing(index, cam.x, cam.z)
    g.visible = !inGallery && !insideOther
    // Exhibits are drawn as the visitor approaches this wing's portal
    detail.current = insideThis || (v > -8 && Math.abs(u) < PORTAL.width + 2)
  })

  const lightColor = WING_IDENTITY[roomId].light

  return (
    <group ref={groupRef} rotation-y={wingAngle(index)} name={`wing-${roomId}`}>
      {/* ------------------------------ NAVE ------------------------------ */}
      <mesh position={[0, (NAVE.height + PORTAL.height) / 2, NAVE_Z0 + 0.15]} material={m.trim}>
        <boxGeometry args={[PORTAL.width, PORTAL.height - NAVE.height, 0.3]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (NAVE.width / 2 + 0.25), NAVE.height / 2, NAVE_Z0 + 0.15]} material={m.trim}>
          <boxGeometry args={[0.5, NAVE.height, 0.3]} />
        </mesh>
      ))}
      <Inscription
        text={spec.hallName}
        height={0.26}
        position={[0, NAVE.height + 1.3, NAVE_Z0 - 0.02]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="carved"
        label={{ size: 80, letterSpacing: 0.3 }}
      />
      <mesh position={[0, 0.004, (NAVE_Z0 + NAVE_Z1) / 2]} rotation-x={-Math.PI / 2} material={m.floor} receiveShadow>
        <planeGeometry args={[NAVE.width, NAVE.length + 0.6]} />
      </mesh>
      {/* Light line leading the eye from the portal to the hall */}
      <mesh position={[0, 0.008, (NAVE_Z0 + NAVE_Z1) / 2 + 2]} material={m.floorLine}>
        <boxGeometry args={[0.05, 0.01, NAVE.length + 4]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`w${side}`}
          position={[side * (NAVE.width / 2), NAVE.height / 2, (NAVE_Z0 + NAVE_Z1) / 2]}
          rotation-y={-side * (Math.PI / 2)}
          material={m.naveWall}
        >
          <planeGeometry args={[NAVE.length, NAVE.height]} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`l${side}`} position={[side * (NAVE.width / 2 - 0.05), 0.12, (NAVE_Z0 + NAVE_Z1) / 2]} material={m.accentLight}>
          <boxGeometry args={[0.04, 0.04, NAVE.length - 0.4]} />
        </mesh>
      ))}
      <mesh position={[0, NAVE.height, (NAVE_Z0 + NAVE_Z1) / 2]} rotation-x={Math.PI / 2} material={m.naveCeiling}>
        <planeGeometry args={[NAVE.width, NAVE.length]} />
      </mesh>
      {[-1.4, 0, 1.4].map((x) => (
        <mesh key={x} position={[x, NAVE.height - 0.02, (NAVE_Z0 + NAVE_Z1) / 2]} material={m.accentLight}>
          <boxGeometry args={[0.04, 0.02, NAVE.length - 0.8]} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`r${side}`} position={[side * (NAVE.width / 2 + 0.4), spec.wallHeight / 2, NAVE_Z1 + 0.2]} material={m.trim}>
          <boxGeometry args={[0.8, spec.wallHeight, 0.6]} />
        </mesh>
      ))}

      {/* ------------------------------ HALL ------------------------------ */}
      <mesh geometry={floorGeometry} position={[0, 0.002, CZ]} material={m.floor} receiveShadow />
      <mesh geometry={inlay} position={[0, 0.003, CZ]} material={m.floorLine} />

      <instancedMesh ref={panelsRef} args={[undefined, m.wall, wall.panels.length]}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={mullionsRef} args={[undefined, m.trim, wall.mullions.length]}>
        <boxGeometry args={[0.1, spec.wallHeight, 0.22]} />
      </instancedMesh>
      <mesh geometry={cornice} position={[0, spec.wallHeight, CZ]} material={m.trim} />
      <mesh geometry={corniceLight} position={[0, spec.wallHeight - 0.03, CZ]} material={m.accentLight} />

      <Ceiling roomId={roomId} m={m} reducedMotion={reducedMotion} />
      <Centrepiece roomId={roomId} reducedMotion={reducedMotion} />

      {/* Title on the far wall, facing the entrance */}
      <Inscription
        text={WING_IDENTITY[roomId].inscription}
        height={0.46}
        position={[0, Math.min(7.25, spec.wallHeight - 1.6), CZ + spec.rz - 1.05]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="light"
        label={{ size: 96, letterSpacing: 0.26 }}
      />
      <Inscription
        text={`Aile ${WING_IDENTITY[roomId].numeral}`}
        height={0.2}
        position={[0, Math.min(6.62, spec.wallHeight - 2.25), CZ + spec.rz - 1.05]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="light"
        opacity={0.8}
        label={{ size: 72, letterSpacing: 0.5 }}
      />

      {/* Light: a soft key from above the centre, and the wing's colour at the walls */}
      <RigLight position={[0, spec.wallHeight + 2, CZ]} color="#eef5ff" intensity={14} distance={34} decay={1.6} wing={index} />
      <RigLight position={[0, 3, CZ + spec.rz * 0.6]} color={lightColor} intensity={6} distance={20} decay={1.8} wing={index} />

      <PeriodAlcoves roomId={roomId} m={m} fontsReady={fontsReady} reducedMotion={reducedMotion} detail={detail} />
      <FloorTimeline roomId={roomId} fontsReady={fontsReady} />
      <BeforeAfterStation roomId={roomId} fontsReady={fontsReady} />
    </group>
  )
})

/** True when the camera stands deep inside a different wing. */
function presence_otherWing(self: number, x: number, z: number) {
  for (let i = 0; i < WING_ORDER.length; i++) {
    if (i === self) continue
    const { u, v } = worldToWing(i, x, z)
    if (v > NAVE.start + 1 && Math.abs(u) < ROOM_SPECS[WING_ORDER[i]].rx + 9) return true
  }
  return false
}
