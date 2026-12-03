import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BEFORE_AFTER } from '../../../contenu/donnees/exhibitions'
import type { RoomId } from '../../../contenu/donnees/types'
import { Inscription } from '../architecture/Inscription'
import {
  ALCOVE,
  BAYS,
  BEFORE_AFTER_SPOT,
  ROTUNDA,
  hallPoint,
  type BaySpec,
} from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { createPlaqueTexture } from '../materials/textures'
import { CERTITUDE_LABEL } from '../../../contenu/donnees/exhibitions/helpers'
import { clickable } from '../state/clickable'
import { interaction, presence } from '../state/interaction'
import type { RoomMaterials } from './roomMaterials'
import { createHologramMaterial } from './roomMaterials'
import { ALL_SLOTS, type ExhibitSlot } from './slots'
import { ExhibitModel } from './visuals'
import { enqueueIdle, pendingParts } from '../preload/warmup'

const R = ROTUNDA.radius

/** Shared, mutable: whether a wing's exhibits are worth drawing this frame. */
export type DetailFlag = { current: boolean }

/* ------------------------------------------------------------------ */
/* Station plaque                                                       */
/* ------------------------------------------------------------------ */

function Plaque({ slot, fontsReady, future }: { slot: ExhibitSlot; fontsReady: boolean; future: boolean }) {
  const ex = slot.exhibition
  const { texture, aspect } = useMemo(() => {
    const lines = [
      {
        text: ex.nuitInfo ? `NUIT DE L’INFO ${ex.nuitInfo}` : future ? (ex.period === '2026-2036' ? 'HORIZON 2036' : 'HORIZON 2046') : ex.yearLabel,
        size: future ? 26 : 34,
        color: ex.nuitInfo ? '#7ff0ff' : future ? '#8fe9ff' : '#f1e4cf',
        wide: true,
        weight: 700,
      },
      { text: ex.title, size: 34, color: '#eef4fb', weight: 600 },
      {
        text: CERTITUDE_LABEL[ex.certitude].toUpperCase(),
        size: 20,
        color: future ? '#b9a8ff' : '#aab6c4',
        wide: true,
        weight: 400,
      },
    ]
    return createPlaqueTexture(lines, 620)
    // fontsReady: redraw once the display fonts are available
  }, [ex, future, fontsReady])
  useEffect(() => () => texture.dispose(), [texture])
  const w = 0.6
  return (
    <mesh position={[0, 0.78, future ? -0.39 : -0.33]} rotation-y={Math.PI}>
      <planeGeometry args={[w, w / aspect]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Exhibit station                                                      */
/* ------------------------------------------------------------------ */

function ExhibitStation({
  slot,
  m,
  fontsReady,
  reducedMotion,
}: {
  slot: ExhibitSlot
  m: RoomMaterials
  fontsReady: boolean
  reducedMotion: boolean
}) {
  const spec = ROOM_SPECS[slot.roomId]
  const future = slot.exhibition.isProjection
  const objectRef = useRef<THREE.Group>(null)
  const lift = useRef(0)
  const hoverId = `exhibit-${slot.id}`

  const { holoBody, holoAccent, glow } = useMemo(
    () => ({
      holoBody: future ? createHologramMaterial(spec.accent2 === '#5fe1ff' ? '#7fe6ff' : spec.accent2) : null,
      holoAccent: future ? createHologramMaterial('#b9a8ff') : null,
      glow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(future ? '#7fe6ff' : '#ffe3bf'),
        transparent: true,
        opacity: 0.35,
      }),
    }),
    [future, spec.accent2],
  )
  useEffect(
    () => () => {
      holoBody?.dispose()
      holoAccent?.dispose()
      glow.dispose()
    },
    [holoBody, holoAccent, glow],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const focused = interaction.getFocus()
    const active =
      presence.exhibit === slot.id || presence.hovered === hoverId || (focused?.kind === 'exhibit' && focused.slotId === slot.id)
    lift.current = THREE.MathUtils.lerp(lift.current, active ? 1 : 0, 1 - Math.exp(-4 * dt))
    glow.opacity = 0.3 + 0.7 * lift.current
    if (holoBody && holoAccent) {
      const t = reducedMotion ? 0 : state.clock.elapsedTime
      holoBody.uniforms.uTime.value = t
      holoAccent.uniforms.uTime.value = t
      holoBody.uniforms.uStrength.value = 0.75 + 0.6 * lift.current
      holoAccent.uniforms.uStrength.value = 0.75 + 0.6 * lift.current
    }
    if (objectRef.current) {
      objectRef.current.position.y = slot.objectY + lift.current * 0.08
      if (!reducedMotion) objectRef.current.rotation.y += dt * (0.18 + lift.current * 0.3)
    }
  })

  // Face the centre of the alcove opening
  const [a, d] = slot.local
  const facing = Math.atan2(a, d - 1.2)

  return (
    <group position={[a, 0, d]} rotation-y={facing} {...clickable({ kind: 'exhibit', slotId: slot.id }, hoverId)}>
      {future ? (
        <>
          <mesh position-y={0.47} material={m.pedestalFuture} renderOrder={11}>
            <cylinderGeometry args={[0.3, 0.34, 0.94, 32]} />
          </mesh>
          <mesh position-y={0.95} rotation-x={Math.PI / 2} material={glow}>
            <torusGeometry args={[0.28, 0.012, 8, 64]} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position-y={0.47} material={m.pedestalHistory} castShadow>
            <boxGeometry args={[0.62, 0.94, 0.62]} />
          </mesh>
          <mesh position-y={0.945} material={glow}>
            <boxGeometry args={[0.58, 0.012, 0.58]} />
          </mesh>
        </>
      )}
      <mesh position-y={0.012} material={glow}>
        <cylinderGeometry args={[0.5, 0.5, 0.012, 48]} />
      </mesh>

      <group ref={objectRef} position-y={slot.objectY}>
        <ExhibitModel
          kind={slot.exhibition.visual ?? 'default'}
          body={future ? holoBody! : m.objectSolid}
          accent={future ? holoAccent! : m.objectSolidAccent}
        />
      </group>

      <Plaque slot={slot} fontsReady={fontsReady} future={future} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Period alcove                                                        */
/* ------------------------------------------------------------------ */

function PeriodAlcove({
  roomId,
  bay,
  bayIndex,
  m,
  fontsReady,
  reducedMotion,
  detail,
}: {
  roomId: RoomId
  bay: BaySpec
  bayIndex: number
  m: RoomMaterials
  fontsReady: boolean
  reducedMotion: boolean
  detail: DetailFlag
}) {
  const spec = ROOM_SPECS[roomId]
  const [u, v] = hallPoint(roomId, bay.theta, 0.3)
  const { width: W, depth: D, height: H } = ALCOVE
  const wall = bay.projection ? m.futureWall : m.historyWall
  const light = bay.projection ? m.futureLight : m.historyLight
  const years = bay.period.replace('-', ' — ')
  const label = bay.projection
    ? bay.period === '2026-2036'
      ? 'Projection scientifique · horizon 2036'
      : 'Scénario imaginé pour 2046'
    : 'Histoire vérifiée · sources citées'
  const slots = useMemo(() => ALL_SLOTS.filter((s) => s.roomId === roomId && s.bayIndex === bayIndex), [roomId, bayIndex])
  const stationsRef = useRef<THREE.Group>(null)
  useFrame(() => {
    if (stationsRef.current) stationsRef.current.visible = detail.current
  })
  // Each alcove's stations (labels, plaques, models) are created in their own
  // idle slot, so mounting a wing never blocks the page for long.
  const [stationsMounted, setStationsMounted] = useState(false)
  useEffect(() => {
    pendingParts.add()
    let finished = false
    const cancel = enqueueIdle(() => {
      finished = true
      setStationsMounted(true)
      pendingParts.done()
    })
    return () => {
      cancel()
      if (!finished) pendingParts.done()
    }
  }, [])

  return (
    <group position={[u, 0, R + v]} rotation-y={bay.theta}>
      <mesh position={[0, 0.006, D / 2 - 0.4]} rotation-x={-Math.PI / 2} material={m.floor} receiveShadow>
        <planeGeometry args={[W, D + 0.8]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2), H / 2, D / 2 - 0.5]} rotation-y={-side * (Math.PI / 2)} material={wall}>
          <planeGeometry args={[D + 1, H]} />
        </mesh>
      ))}
      <mesh position={[0, H / 2, D]} rotation-y={Math.PI} material={wall}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, H, D / 2 - 0.5]} rotation-x={Math.PI / 2} material={m.naveCeiling}>
        <planeGeometry args={[W, D + 1]} />
      </mesh>
      <mesh position={[0, H - 0.03, D / 2 + 0.3]} material={light}>
        <boxGeometry args={[W - 2, 0.04, D - 2.4]} />
      </mesh>
      {/* Frame returns closing the gap to the hall wall */}
      {[-1, 1].map((side) => (
        <mesh key={`f${side}`} position={[side * (W / 2 + 0.45), spec.wallHeight / 2, -0.2]} material={m.trim}>
          <boxGeometry args={[0.9, spec.wallHeight, 0.7]} />
        </mesh>
      ))}
      <mesh position={[0, H + 0.15, -0.2]} material={m.trim}>
        <boxGeometry args={[W + 1.8, 0.3, 0.7]} />
      </mesh>
      {/* Light line marking the threshold: warm for history, cool for projection */}
      <mesh position={[0, 0.01, -0.45]} material={light}>
        <boxGeometry args={[W, 0.01, 0.05]} />
      </mesh>

      {/* The period, on the lintel and on the back wall */}
      <Inscription
        text={years}
        height={0.5}
        position={[0, Math.min(spec.wallHeight - 1.1, H + 1.05), -0.62]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish={bay.projection ? 'light' : 'bronze'}
        label={{ size: 110, letterSpacing: 0.12 }}
      />
      <Inscription
        text={label}
        height={0.15}
        position={[0, Math.min(spec.wallHeight - 1.6, H + 0.55), -0.62]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish={bay.projection ? 'light' : 'bronze'}
        label={{ size: 64, letterSpacing: 0.3 }}
      />
      <Inscription
        text={years}
        height={0.8}
        position={[0, 4.4, D - 0.04]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish={bay.projection ? 'light' : 'ink'}
        opacity={bay.projection ? 0.4 : 0.8}
        label={{ size: 140, letterSpacing: 0.1 }}
      />

      {/* Stations stay mounted (prepared once during the warm-up); showing or
          hiding them never changes the light setup, so nothing recompiles. */}
      <group ref={stationsRef}>
        {stationsMounted && slots.map((slot) => (
          <ExhibitStation key={slot.id} slot={slot} m={m} fontsReady={fontsReady} reducedMotion={reducedMotion} />
        ))}
      </group>
    </group>
  )
}

export function PeriodAlcoves(props: {
  roomId: RoomId
  m: RoomMaterials
  fontsReady: boolean
  reducedMotion: boolean
  detail: DetailFlag
}) {
  return (
    <>
      {BAYS.map((bay, i) => (
        <PeriodAlcove key={bay.period} bay={bay} bayIndex={i} {...props} />
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Floor timeline: 2006 → 2046 traced around the hall                   */
/* ------------------------------------------------------------------ */

export function FloorTimeline({ roomId, fontsReady }: { roomId: RoomId; fontsReady: boolean }) {
  // The path runs past the alcoves in visiting order: 130° → 50° → −50° → −130°
  const segments = useMemo(() => {
    const out: { geometry: THREE.BufferGeometry; future: boolean }[] = []
    const stops = [142, 90, 0, -90, -150].map((d) => (d * Math.PI) / 180)
    for (let i = 0; i < 4; i++) {
      const pts: THREE.Vector3[] = []
      for (let k = 0; k <= 24; k++) {
        const t = stops[i] + ((stops[i + 1] - stops[i]) * k) / 24
        const [u, v] = hallPoint(roomId, t, 3.1)
        pts.push(new THREE.Vector3(u, 0.015, R + v))
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      out.push({ geometry: new THREE.TubeGeometry(curve, 48, 0.025, 4, false), future: i >= 2 })
    }
    return out
  }, [roomId])
  const warm = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe3bf').multiplyScalar(1.4) }), [])
  const cool = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fe6ff').multiplyScalar(1.6) }), [])
  const markers = [142, 90, 0, -90, -150].map((d, i) => {
    const t = (d * Math.PI) / 180
    const [u, v] = hallPoint(roomId, t, 2.4)
    return { u, v, year: String(2006 + i * 10), t, future: i >= 3 }
  })
  return (
    <group>
      {segments.map((s, i) => (
        <mesh key={i} geometry={s.geometry} material={s.future ? cool : warm} />
      ))}
      {markers.map((mk) => (
        <group key={mk.year} position={[mk.u, 0.02, R + mk.v]} rotation-y={mk.t + Math.PI}>
          <Inscription
            text={mk.year}
            height={0.3}
            rotation={[-Math.PI / 2, 0, 0]}
            fontsReady={fontsReady}
            finish="light"
            opacity={0.85}
            label={{ size: 96, letterSpacing: 0.1 }}
          />
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Before & After triptych                                              */
/* ------------------------------------------------------------------ */

export function BeforeAfterStation({ roomId, fontsReady }: { roomId: RoomId; fontsReady: boolean }) {
  const ba = BEFORE_AFTER[roomId]
  const panels = [
    { year: ba.before.year, text: ba.before.text, color: '#f1e4cf', x: 0.75 },
    { year: ba.after.year, text: ba.after.text, color: '#f1e4cf', x: 0 },
    { year: '2046', text: ba.vision.text, color: '#8fe9ff', x: -0.75 },
  ]
  const textures = useMemo(
    () =>
      panels.map((p, i) =>
        createPlaqueTexture(
          [
            { text: p.year, size: 64, color: p.color, wide: true, weight: 700 },
            { text: i === 2 ? 'Scénario' : i === 0 ? 'Avant' : 'Après', size: 22, color: '#aab6c4', wide: true, weight: 400 },
            { text: p.text, size: 30, color: '#eef4fb', weight: 400 },
          ],
          420,
        ),
      ),
    // fontsReady: redraw with display fonts
    [ba, fontsReady],
  )
  useEffect(() => () => textures.forEach((t) => t.texture.dispose()), [textures])
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0e1622',
        emissive: '#3d7bff',
        emissiveIntensity: 0.08,
        roughness: 0.05,
        metalness: 0.4,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  )
  // Faces the visitor entering the hall
  return (
    <group
      position={[BEFORE_AFTER_SPOT.u, 0, R + BEFORE_AFTER_SPOT.v]}
      rotation-y={1.0}
      {...clickable({ kind: 'compare', roomId }, `compare-${roomId}`)}
    >
      <mesh position-y={0.05}>
        <cylinderGeometry args={[0.9, 0.95, 0.1, 48]} />
        <meshStandardMaterial color="#1a1f27" metalness={0.8} roughness={0.3} />
      </mesh>
      {panels.map((p, i) => (
        <group key={p.year} position={[p.x, 1.45, 0]} rotation-y={(i - 1) * 0.18}>
          <mesh material={glass}>
            <boxGeometry args={[0.66, 1.9, 0.03]} />
          </mesh>
          <mesh position-z={-0.02} rotation-y={Math.PI}>
            <planeGeometry args={[0.6, 0.6 / textures[i].aspect]} />
            <meshBasicMaterial map={textures[i].texture} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Inscription
        text="Avant / Après"
        height={0.12}
        position={[0, 2.62, 0]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="light"
        label={{ size: 64, letterSpacing: 0.4 }}
      />
    </group>
  )
}
