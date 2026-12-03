import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { RoomId } from '../../../contenu/donnees/types'
import { ROTUNDA, hallCentreV } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { heartbeat } from './medicine/heartbeat'
import type { RoomMaterials } from './roomMaterials'

const R = ROTUNDA.radius

/** Superellipse outline of a hall as a 2D shape (x = across, y = depth). */
export function hallShape(roomId: RoomId, inset = 0, scale = 1): THREE.Shape {
  const { rx, rz, n } = ROOM_SPECS[roomId]
  const pts: THREE.Vector2[] = []
  for (let i = 0; i < 160; i++) {
    const t = (i / 160) * Math.PI * 2
    const s = Math.abs(Math.sin(t)) / (rx - inset)
    const c = Math.abs(Math.cos(t)) / (rz - inset)
    const r = Math.pow(Math.pow(s, n) + Math.pow(c, n), -1 / n) * scale
    pts.push(new THREE.Vector2(Math.sin(t) * r, Math.cos(t) * r))
  }
  return new THREE.Shape(pts)
}

/** A flat band following the hall outline (lying in XZ, centred on the hall). */
export function hallBand(roomId: RoomId, outerInset: number, width: number, thickness: number, scale = 1) {
  const shape = hallShape(roomId, outerInset, scale)
  const hole = hallShape(roomId, outerInset + width / scale, scale)
  shape.holes.push(new THREE.Path(hole.getPoints().reverse()))
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 1 })
  // Outlines are symmetric front-to-back, so the y → -z mapping needs no flip
  g.rotateX(-Math.PI / 2)
  return g
}

interface CeilingProps {
  roomId: RoomId
  m: RoomMaterials
  reducedMotion: boolean
}

/** Dark enclosing shell above the walls, with an optional skylight. */
function Shell({ roomId, m, height, skylight }: CeilingProps & { height: number; skylight?: string }) {
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const k = spec.n > 2.2 ? 1.12 : 1
  const theta0 = skylight ? 0.27 : 0
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 72, 24, 0, Math.PI * 2, theta0, Math.PI / 2 - theta0)
    g.scale((spec.rx + 0.4) * k, height, (spec.rz + 0.4) * k)
    return g
  }, [spec, height, k, theta0])
  const skyY = spec.wallHeight + height * Math.cos(theta0)
  return (
    <>
      <mesh geometry={geometry} position={[0, spec.wallHeight, cz]} material={m.shell} />
      {skylight && (
        <mesh
          position={[0, skyY - 0.05, cz]}
          rotation-x={Math.PI / 2}
          scale={[(spec.rx + 0.4) * k * Math.sin(theta0) + 0.2, (spec.rz + 0.4) * k * Math.sin(theta0) + 0.2, 1]}
        >
          <circleGeometry args={[1, 64]} />
          <meshBasicMaterial color={new THREE.Color(skylight).multiplyScalar(3)} />
        </mesh>
      )}
    </>
  )
}

/* ------------------------------ I · ribs --------------------------------- */

function RibsCeiling(props: CeilingProps) {
  const { roomId, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const ribs = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => {
        const s = 1 - k * 0.083
        const material = new THREE.MeshStandardMaterial({
          color: '#eef2f4',
          roughness: 0.25,
          metalness: 0.2,
          emissive: new THREE.Color('#9ff0e4'),
          emissiveIntensity: 0.06,
        })
        return { y: spec.wallHeight + 0.55 + k * 1.28, geometry: hallBand(roomId, 0, 0.55, 0.14, s), material }
      }),
    [roomId, spec.wallHeight],
  )
  useFrame(() => {
    const now = performance.now()
    ribs.forEach((rib, k) => {
      rib.material.emissiveIntensity = reducedMotion ? 0.15 : 0.06 + heartbeat(now, k * 0.075) * 0.7
    })
  })
  return (
    <group>
      {ribs.map((rib, k) => (
        <mesh key={k} geometry={rib.geometry} material={rib.material} position={[0, rib.y, cz]} />
      ))}
      <Shell {...props} height={11.5} skylight="#e8fbff" />
    </group>
  )
}

/* --------------------------- II · neural grid ---------------------------- */

const gridVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const gridFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uColor2;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main() {
    vec2 cell = vP / 1.6;
    vec2 f = abs(fract(cell) - 0.5);
    float line = smoothstep(0.47, 0.5, max(f.x, f.y));
    // Signals travelling along the grid lines
    float pulseX = smoothstep(0.92, 1.0, fract(cell.x * 0.25 - uTime * 0.35 + hash(floor(vec2(0.0, cell.y))) ));
    float pulseY = smoothstep(0.92, 1.0, fract(cell.y * 0.25 - uTime * 0.28 + hash(floor(vec2(cell.x, 0.0))) ));
    float onX = step(0.47, f.y);
    float onY = step(0.47, f.x);
    float pulses = pulseX * onX + pulseY * onY;
    // Nodes at intersections fire at random
    float node = smoothstep(0.42, 0.5, min(f.x, f.y) * 0.0 + max(f.x, f.y)) * step(0.46, min(f.x, f.y));
    float fire = step(0.86, hash(floor(cell) + floor(uTime * 1.3)));
    vec3 c = uColor * line * 0.18 + uColor2 * pulses * 1.4 + vec3(1.0) * node * fire * 1.2;
    gl_FragColor = vec4(c, 1.0);
  }
`

function NeuralGridCeiling(props: CeilingProps) {
  const { roomId, m, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const h = spec.wallHeight + 0.6
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: gridVertex,
        fragmentShader: gridFragment,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(spec.accent) }, uColor2: { value: new THREE.Color('#7fe6ff') } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [spec.accent],
  )
  // Hanging data columns: vertical light rods of varying length
  const rodsRef = useRef<THREE.InstancedMesh>(null)
  const rods = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2
        const r = 6 + ((i * 7) % 5)
        return { x: Math.sin(a) * r * (spec.rx / 14), z: Math.cos(a) * r * (spec.rz / 14), len: 1.5 + ((i * 13) % 7) * 0.5 }
      }),
    [spec.rx, spec.rz],
  )
  useLayoutEffect(() => {
    const mesh = rodsRef.current
    if (!mesh) return
    const mat = new THREE.Matrix4()
    rods.forEach((r, i) => {
      mat.makeScale(1, r.len, 1).setPosition(r.x, h - r.len / 2, cz + r.z)
      mesh.setMatrixAt(i, mat)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [rods, h, cz])
  useFrame((_, d) => {
    if (!reducedMotion) material.uniforms.uTime.value += Math.min(d, 0.05)
  })
  return (
    <group>
      <mesh position={[0, h + 0.02, cz]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[spec.rx * 2.4, spec.rz * 2.4]} />
        <meshStandardMaterial color="#05070c" roughness={0.6} metalness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h, cz]} rotation-x={Math.PI / 2} material={material}>
        <planeGeometry args={[spec.rx * 2.2, spec.rz * 2.2]} />
      </mesh>
      <instancedMesh ref={rodsRef} args={[undefined, m.accentLight, rods.length]}>
        <boxGeometry args={[0.03, 1, 0.03]} />
      </instancedMesh>
    </group>
  )
}

/* ---------------------------- III · geodesic ----------------------------- */

const skyVertex = /* glsl */ `
  varying vec3 vP;
  void main() {
    vP = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  uniform float uTime;
  varying vec3 vP;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    float h = clamp(vP.y, 0.0, 1.0);
    vec3 horizon = vec3(0.62, 0.82, 0.86);
    vec3 zenith = vec3(0.18, 0.42, 0.72);
    vec3 sky = mix(horizon, zenith, pow(h, 0.7));
    float clouds = smoothstep(0.55, 0.85, noise(vP * 4.0 + vec3(uTime * 0.02, 0.0, uTime * 0.01)));
    sky = mix(sky, vec3(0.95), clouds * 0.5);
    gl_FragColor = vec4(sky * 0.85, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function GeodesicCeiling(props: CeilingProps) {
  const { roomId, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const radius = Math.max(spec.rx, spec.rz) + 0.3
  const lines = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(radius, 3)
    const edges = new THREE.EdgesGeometry(ico, 1)
    const src = edges.getAttribute('position') as THREE.BufferAttribute
    const keep: number[] = []
    for (let i = 0; i < src.count; i += 2) {
      const y1 = src.getY(i)
      const y2 = src.getY(i + 1)
      if (y1 >= -0.01 && y2 >= -0.01) keep.push(src.getX(i), y1 * 0.72, src.getZ(i), src.getX(i + 1), y2 * 0.72, src.getZ(i + 1))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3))
    return g
  }, [radius])
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uTime: { value: 0 } },
        side: THREE.BackSide,
      }),
    [],
  )
  const skyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(radius + 0.2, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2)
    g.scale(1, 0.72, 1)
    return g
  }, [radius])
  useFrame((_, d) => {
    if (!reducedMotion) sky.uniforms.uTime.value += Math.min(d, 0.05)
  })
  return (
    <group position={[0, spec.wallHeight, cz]}>
      <mesh geometry={skyGeo} material={sky} />
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={new THREE.Color('#dff7e8')} transparent opacity={0.75} />
      </lineSegments>
    </group>
  )
}

/* ---------------------------- IV · star dome ----------------------------- */

function StarDomeCeiling(props: CeilingProps) {
  const { roomId, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const radius = Math.max(spec.rx, spec.rz) + 0.3
  const stars = useMemo(() => {
    const n = 3200
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    let s = 3
    const rand = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    }
    for (let i = 0; i < n; i++) {
      // A third of the stars crowd a tilted band: the Milky Way
      let x: number, y: number, z: number
      if (i % 3 === 0) {
        const a = rand() * Math.PI * 2
        const spread = (rand() - 0.5) * 0.25
        x = Math.cos(a)
        y = Math.abs(Math.sin(a) * 0.6 + spread) + 0.05
        z = Math.sin(a) * 0.8 + spread
      } else {
        const u = rand()
        const v = rand()
        const th = u * Math.PI * 2
        const ph = Math.acos(v)
        x = Math.sin(ph) * Math.cos(th)
        y = Math.cos(ph)
        z = Math.sin(ph) * Math.sin(th)
      }
      const l = Math.hypot(x, y, z)
      pos.set([(x / l) * radius, (y / l) * radius * 0.7, (z / l) * radius], i * 3)
      const warm = rand()
      col.set([0.8 + warm * 0.2, 0.85 + rand() * 0.1, 1 - warm * 0.25], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [radius])
  const ref = useRef<THREE.Points>(null)
  useFrame((_, d) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += Math.min(d, 0.05) * 0.005
  })
  return (
    <group position={[0, spec.wallHeight, cz]}>
      <mesh scale={[radius + 0.3, (radius + 0.3) * 0.7, radius + 0.3]}>
        <sphereGeometry args={[1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#02030a" side={THREE.BackSide} />
      </mesh>
      <points ref={ref} geometry={stars}>
        <pointsMaterial size={0.09} vertexColors sizeAttenuation transparent opacity={0.95} depthWrite={false} />
      </points>
    </group>
  )
}

/* -------------------------- V · floating panels -------------------------- */

function FloatingPanelsCeiling(props: CeilingProps) {
  const { roomId, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const ref = useRef<THREE.InstancedMesh>(null)
  const panels = useMemo(
    () =>
      Array.from({ length: 64 }, (_, i) => {
        const ring = 1 + (i % 4)
        const a = (i / 64) * Math.PI * 2 * 4 + ring * 0.3
        const r = ring * (spec.rx / 5)
        return { x: Math.sin(a) * r, z: Math.cos(a) * r * (spec.rz / spec.rx), y: spec.wallHeight + 0.6 + ring * 0.7, rot: a, phase: i * 0.7 }
      }),
    [spec],
  )
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2a221c',
        emissive: new THREE.Color(spec.accent),
        emissiveIntensity: 0.35,
        roughness: 0.6,
        metalness: 0.2,
      }),
    [spec.accent],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    const t = reducedMotion ? 0 : state.clock.elapsedTime
    panels.forEach((p, i) => {
      tmp.position.set(p.x, p.y + Math.sin(t * 0.3 + p.phase) * 0.15, cz + p.z)
      tmp.rotation.set(Math.sin(t * 0.2 + p.phase) * 0.06, p.rot, 0)
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, material, panels.length]} frustumCulled={false}>
        <boxGeometry args={[2.1, 0.05, 0.9]} />
      </instancedMesh>
      <Shell {...props} height={6.5} />
    </group>
  )
}

/* ---------------------------- VI · solar canopy -------------------------- */

function SolarCanopyCeiling(props: CeilingProps) {
  const { roomId, reducedMotion } = props
  const spec = ROOM_SPECS[roomId]
  const cz = R + hallCentreV(roomId)
  const ref = useRef<THREE.InstancedMesh>(null)
  const cells = useMemo(() => {
    const out: { x: number; z: number }[] = []
    const step = 1.9
    for (let i = -10; i <= 10; i++) {
      for (let j = -10; j <= 10; j++) {
        const x = i * step + (j % 2 ? step / 2 : 0)
        const z = j * step * 0.87
        const s = Math.pow(Math.abs(x) / (spec.rx - 1.5), spec.n) + Math.pow(Math.abs(z) / (spec.rz - 1.5), spec.n)
        if (s <= 1 && Math.hypot(x, z) > 2.2) out.push({ x, z })
      }
    }
    return out
  }, [spec])
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: '#13224a', emissive: '#1d3a8a', emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.7 }),
    [],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    const t = reducedMotion ? 0 : state.clock.elapsedTime
    // Panels slowly track an imaginary sun
    const tilt = Math.sin(t * 0.05) * 0.35
    cells.forEach((c, i) => {
      tmp.position.set(c.x, spec.wallHeight + 1.6 + Math.sin(c.x * 0.3 + c.z * 0.2) * 0.25, cz + c.z)
      tmp.rotation.set(0.12, Math.PI / 6, tilt)
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, material, cells.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.9, 0.9, 0.05, 6]} />
      </instancedMesh>
      <Shell {...props} height={8} skylight="#fff6d8" />
    </group>
  )
}

export function Ceiling(props: CeilingProps) {
  switch (ROOM_SPECS[props.roomId].ceiling) {
    case 'ribs':
      return <RibsCeiling {...props} />
    case 'neural-grid':
      return <NeuralGridCeiling {...props} />
    case 'geodesic':
      return <GeodesicCeiling {...props} />
    case 'star-dome':
      return <StarDomeCeiling {...props} />
    case 'floating-panels':
      return <FloatingPanelsCeiling {...props} />
    case 'solar-canopy':
      return <SolarCanopyCeiling {...props} />
  }
}
