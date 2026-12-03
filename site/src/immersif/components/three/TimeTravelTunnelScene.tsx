import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface TimeTravelTunnelSceneProps {
  progressRef: MutableRefObject<number>
  direction: 'forward' | 'return'
}

const DEPTH = 90
const RING_COUNT = 36
const ARCS_PER_RING = 3
const FRAME_COUNT = 10
const STREAKS = 520
/** Shared constant: no allocation inside the frame loop. */
const WHITE = new THREE.Color('#ffffff')

/**
 * The temporal corridor between 2026 and 2046.
 * Segmented rings of light, architectural frames and streaks of time rush past
 * as the corridor twists; colour shifts from the warm light of 2026 to the
 * cool luminous palette of 2046, ending in a passage through the Chrono Gate.
 * Driven entirely by `progressRef` (0 → 1) from the GSAP timeline.
 */
export function TimeTravelTunnelScene({ progressRef, direction }: TimeTravelTunnelSceneProps) {
  const arcsRef = useRef<THREE.InstancedMesh>(null)
  const framesRef = useRef<THREE.InstancedMesh>(null)
  const streaksRef = useRef<THREE.LineSegments>(null)
  const gateRef = useRef<THREE.Group>(null)
  const gateMat = useRef<THREE.MeshBasicMaterial>(null)

  const palette = useMemo(() => {
    const warm = [new THREE.Color('#ffb46b'), new THREE.Color('#ff7a59')]
    const mid = [new THREE.Color('#8a6cff'), new THREE.Color('#c86bff')]
    const cool = [new THREE.Color('#5fe1ff'), new THREE.Color('#3d7bff')]
    return direction === 'forward' ? { from: warm, mid, to: cool } : { from: cool, mid, to: warm }
  }, [direction])

  // Per-ring layout: depth, radius, rotation offsets of its arcs
  const rings = useMemo(
    () =>
      Array.from({ length: RING_COUNT }, (_, i) => ({
        z: -(i / RING_COUNT) * DEPTH,
        radius: 3.2 + ((i * 7) % 5) * 0.35,
        spin: ((i * 13) % 7) * 0.9,
        speed: (0.3 + ((i * 3) % 5) * 0.12) * (i % 2 ? 1 : -1),
      })),
    [],
  )
  const frames = useMemo(
    () =>
      Array.from({ length: FRAME_COUNT }, (_, i) => ({
        z: -(i / FRAME_COUNT) * DEPTH - 4,
        size: 5.2 + (i % 3) * 0.6,
        roll: (i * 0.45) % Math.PI,
      })),
    [],
  )

  const streakGeometry = useMemo(() => {
    const pos = new Float32Array(STREAKS * 6)
    const seeds = new Float32Array(STREAKS * 3)
    for (let i = 0; i < STREAKS; i++) {
      const a = (i * 2.39996) % (Math.PI * 2)
      const r = 1.2 + ((i * 17) % 100) * 0.055
      const z = -((i * 37) % DEPTH)
      seeds[i * 3] = Math.cos(a) * r
      seeds[i * 3 + 1] = Math.sin(a) * r
      seeds[i * 3 + 2] = z
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.userData.seeds = seeds
    return g
  }, [])

  const arcGeometry = useMemo(() => new THREE.TorusGeometry(1, 0.012, 6, 48, 1.3), [])
  const arcMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const frameMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, toneMapped: false }),
    [],
  )
  const streakMaterial = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false }),
    [],
  )

  useLayoutEffect(() => {
    if (arcsRef.current) {
      const c = new THREE.Color('#ffffff')
      for (let i = 0; i < RING_COUNT * ARCS_PER_RING; i++) arcsRef.current.setColorAt(i, c)
    }
  }, [])

  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color() }),
    [],
  )

  const travelled = useRef(0)
  const twist = useRef(0)

  useFrame((state, delta) => {
    const p = progressRef.current
    const dt = Math.min(delta, 0.05)
    const warp = Math.sin(p * Math.PI)
    const speed = 8 + warp * 46
    travelled.current += dt * speed
    twist.current += dt * (0.15 + warp * 0.9)

    // Colour of time: 2026 → in-between → 2046
    const colorAt = (k: number, out: THREE.Color) => {
      const set = k % 2
      if (p < 0.5) out.copy(palette.from[set]).lerp(palette.mid[set], p * 2)
      else out.copy(palette.mid[set]).lerp(palette.to[set], (p - 0.5) * 2)
      return out
    }

    const arcs = arcsRef.current
    if (arcs) {
      rings.forEach((ring, i) => {
        let z = ring.z + (travelled.current % DEPTH)
        if (z > 4) z -= DEPTH
        // Rings near the camera spread open, like time parting
        const near = THREE.MathUtils.smoothstep(z, -20, 4)
        const radius = ring.radius * (1 + near * 0.6 * warp)
        colorAt(i, tmp.c).multiplyScalar(1.2 + warp * 1.4)
        for (let k = 0; k < ARCS_PER_RING; k++) {
          const idx = i * ARCS_PER_RING + k
          tmp.e.set(0, 0, ring.spin + k * ((Math.PI * 2) / ARCS_PER_RING) + twist.current * ring.speed)
          tmp.q.setFromEuler(tmp.e)
          tmp.m.compose(tmp.p.set(0, 0, z), tmp.q, tmp.s.set(radius, radius, 1 + warp * 2))
          arcs.setMatrixAt(idx, tmp.m)
          arcs.setColorAt(idx, tmp.c)
        }
      })
      arcs.instanceMatrix.needsUpdate = true
      if (arcs.instanceColor) arcs.instanceColor.needsUpdate = true
    }

    // Architectural frames: square portals that rotate as they rush past
    const fr = framesRef.current
    if (fr) {
      frames.forEach((f, i) => {
        let z = f.z + ((travelled.current * 1.1) % DEPTH)
        if (z > 4) z -= DEPTH
        const roll = f.roll + twist.current * 0.4
        for (let side = 0; side < 4; side++) {
          const a = roll + side * (Math.PI / 2)
          const cx = Math.cos(a) * f.size
          const cy = Math.sin(a) * f.size
          tmp.e.set(0, 0, a)
          tmp.q.setFromEuler(tmp.e)
          tmp.m.compose(tmp.p.set(cx, cy, z), tmp.q, tmp.s.set(0.05, f.size * 2, 0.05))
          fr.setMatrixAt(i * 4 + side, tmp.m)
        }
      })
      fr.instanceMatrix.needsUpdate = true
      frameMaterial.color.copy(colorAt(1, tmp.c)).multiplyScalar(0.9)
      frameMaterial.opacity = 0.25 + warp * 0.45
    }

    // Streaks of time: their length grows with speed
    const streaks = streaksRef.current
    if (streaks) {
      const pos = streaks.geometry.attributes.position as THREE.BufferAttribute
      const arr = pos.array as Float32Array
      const seeds = streaks.geometry.userData.seeds as Float32Array
      const len = 0.4 + warp * 7
      for (let i = 0; i < STREAKS; i++) {
        let z = seeds[i * 3 + 2] + ((travelled.current * 1.4) % DEPTH)
        if (z > 4) z -= DEPTH
        const x = seeds[i * 3]
        const y = seeds[i * 3 + 1]
        arr[i * 6] = x
        arr[i * 6 + 1] = y
        arr[i * 6 + 2] = z
        arr[i * 6 + 3] = x
        arr[i * 6 + 4] = y
        arr[i * 6 + 5] = z - len
      }
      pos.needsUpdate = true
      streakMaterial.color.copy(colorAt(0, tmp.c)).lerp(WHITE, 0.5)
      streaks.rotation.z = twist.current * 0.3
    }

    // The Chrono Gate approaches at the end of the journey
    if (gateRef.current && gateMat.current) {
      const g = THREE.MathUtils.smoothstep(p, 0.62, 1)
      gateRef.current.position.z = THREE.MathUtils.lerp(-80, 2.5, g * g)
      gateRef.current.rotation.z = twist.current * 0.2
      gateRef.current.visible = g > 0.001
      gateMat.current.color.copy(colorAt(0, tmp.c)).lerp(WHITE, g).multiplyScalar(1 + g * 2)
    }

    // Temporal distortion: field of view breathes, horizon rolls
    const cam = state.camera
    if (cam instanceof THREE.PerspectiveCamera) {
      const targetFov = 56 + warp * 34
      if (Math.abs(cam.fov - targetFov) > 0.05) {
        cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 0.12)
        cam.updateProjectionMatrix()
      }
      cam.rotation.z = Math.sin(state.clock.elapsedTime * 1.3) * 0.1 * warp
      cam.position.x = Math.sin(state.clock.elapsedTime * 2.1) * 0.08 * warp
      cam.position.y = Math.cos(state.clock.elapsedTime * 1.7) * 0.08 * warp
    }
  })

  return (
    <>
      <color attach="background" args={['#02030a']} />
      <fog attach="fog" args={['#02030a', 8, 70]} />
      <instancedMesh
        ref={arcsRef}
        args={[arcGeometry, arcMaterial, RING_COUNT * ARCS_PER_RING]}
        frustumCulled={false}
      />
      <instancedMesh ref={framesRef} args={[undefined, frameMaterial, FRAME_COUNT * 4]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <lineSegments ref={streaksRef} geometry={streakGeometry} material={streakMaterial} frustumCulled={false} />
      <group ref={gateRef} visible={false}>
        <mesh>
          <torusGeometry args={[2.6, 0.08, 12, 140]} />
          <meshBasicMaterial ref={gateMat} color="#ffffff" toneMapped={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[2.5, 64]} />
          <meshBasicMaterial color="#eaf6ff" transparent opacity={0.35} toneMapped={false} />
        </mesh>
      </group>
    </>
  )
}
